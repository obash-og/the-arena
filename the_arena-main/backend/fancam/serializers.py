from rest_framework import serializers
from django.db.models import Count
from .models import FanCamContent, FanCamReaction
from users.serializers import PublicUserSerializer
from gamification.serializers import GameSerializer
from core.serializers import OptimizedImageSerializer


class FanCamContentSerializer(serializers.ModelSerializer):
    """
    Serializer for fan-cam content with user and game data.
    
    For photo uploads, clients should:
    1. First upload image via /api/images/upload/ endpoint with image_type='fancam'
    2. Then create FanCam content with optimized_image_id
    
    Legacy media_file field is still supported for backward compatibility and videos.
    """
    user = PublicUserSerializer(read_only=True)
    game = GameSerializer(read_only=True)
    optimized_image = OptimizedImageSerializer(read_only=True)
    optimized_image_id = serializers.IntegerField(write_only=True, required=False, allow_null=True)
    reaction_counts = serializers.SerializerMethodField()

    class Meta:
        model = FanCamContent
        fields = [
            'id', 'user', 'game', 'content_type', 'optimized_image', 
            'optimized_image_id', 'media_file', 'caption', 'created_at', 'reaction_counts'
        ]
        read_only_fields = ['id', 'user', 'created_at']

    def get_reaction_counts(self, obj):
        """Get count of each reaction type"""
        reactions = obj.reactions.values('reaction_type').annotate(
            count=Count('id')
        )
        return {r['reaction_type']: r['count'] for r in reactions}

    def validate(self, data):
        """Validate FanCam content based on content type."""
        content_type = data.get('content_type')
        optimized_image_id = data.get('optimized_image_id')
        media_file = data.get('media_file')
        
        if content_type == 'photo':
            # Check for either optimized_image_id or legacy media_file
            if not optimized_image_id and not media_file:
                raise serializers.ValidationError({
                    'media_file': 'Photo is required for photo content. Please upload via /api/images/upload/ first and provide optimized_image_id, or use the legacy media_file field.'
                })
            
            # If using optimized_image_id, validate it exists
            if optimized_image_id:
                from core.models import OptimizedImage
                if not OptimizedImage.objects.filter(id=optimized_image_id, image_type='fancam').exists():
                    raise serializers.ValidationError({
                        'optimized_image_id': 'Invalid optimized image ID or image type mismatch.'
                    })
            
            # If using legacy media_file, validate it
            if media_file:
                # Validate photo: max 5MB
                max_size = 5 * 1024 * 1024  # 5MB
                allowed_types = ['image/jpeg', 'image/png', 'image/gif']
                
                if media_file.size > max_size:
                    raise serializers.ValidationError({
                        'media_file': 'Photo file size cannot exceed 5MB.'
                    })
                
                if media_file.content_type not in allowed_types:
                    raise serializers.ValidationError({
                        'media_file': 'Only JPEG, PNG, and GIF images are allowed.'
                    })
        
        elif content_type == 'video':
            if not media_file:
                raise serializers.ValidationError({
                    'media_file': 'Video file is required for video content.'
                })
            
            # Validate video: max 20MB
            max_size = 20 * 1024 * 1024  # 20MB
            # Include WebM format for browser-based recording
            allowed_types = ['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/webm']
            
            if media_file.size > max_size:
                raise serializers.ValidationError({
                    'media_file': 'Video file size cannot exceed 20MB.'
                })
            
            if media_file.content_type not in allowed_types:
                raise serializers.ValidationError({
                    'media_file': 'Only MP4, MOV, AVI, and WebM videos are allowed.'
                })
        
        return data
    
    def create(self, validated_data):
        """Create FanCam content and link optimized image if provided."""
        optimized_image_id = validated_data.pop('optimized_image_id', None)
        
        # Create the FanCam content
        fancam_content = FanCamContent.objects.create(**validated_data)
        
        # Link optimized image if provided
        if optimized_image_id:
            from core.models import OptimizedImage
            try:
                optimized_image = OptimizedImage.objects.get(id=optimized_image_id)
                fancam_content.optimized_image = optimized_image
                fancam_content.save(update_fields=['optimized_image'])
            except OptimizedImage.DoesNotExist:
                pass  # Already validated, shouldn't happen
        
        return fancam_content


class FanCamReactionSerializer(serializers.ModelSerializer):
    """Serializer for fan-cam reactions"""
    user = PublicUserSerializer(read_only=True)

    class Meta:
        model = FanCamReaction
        fields = ['id', 'user', 'content', 'reaction_type', 'created_at']
        read_only_fields = ['id', 'user', 'created_at']

    def validate(self, data):
        """Validate that user hasn't already reacted with this type"""
        user = self.context['request'].user
        content = data.get('content')
        reaction_type = data.get('reaction_type')

        if FanCamReaction.objects.filter(
            user=user,
            content=content,
            reaction_type=reaction_type
        ).exists():
            raise serializers.ValidationError(
                "You have already reacted with this reaction type."
            )

        return data
