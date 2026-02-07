"""
Serializers for core models.
"""
from rest_framework import serializers
from .models import OptimizedImage


class OptimizedImageSerializer(serializers.ModelSerializer):
    """
    Serializer for OptimizedImage model.
    
    Provides a complete representation of an optimized image including
    all size variants and their URLs.
    """
    sizes = serializers.SerializerMethodField()
    metadata = serializers.SerializerMethodField()
    
    class Meta:
        model = OptimizedImage
        fields = [
            'id',
            'image_type',
            'original_file',
            'sizes',
            'metadata',
            'created_at',
        ]
        read_only_fields = ['id', 'created_at']
    
    def get_sizes(self, obj):
        """Get all image sizes with their URLs in both JPEG and WebP formats."""
        return obj.get_responsive_urls()
    
    def get_metadata(self, obj):
        """Get image metadata including dimensions and compression info."""
        return {
            'width': obj.width,
            'height': obj.height,
            'original_size': obj.file_size,
            'optimized_size': obj.optimized_size,
            'compression_ratio': obj.compression_ratio,
            'aspect_ratio': obj.aspect_ratio,
        }


class ImageUploadSerializer(serializers.Serializer):
    """
    Serializer for image upload requests.
    
    Validates uploaded images for type, size, and format before processing.
    """
    image = serializers.ImageField(required=True)
    image_type = serializers.ChoiceField(
        choices=['profile', 'post', 'fancam', 'community'],
        required=True
    )
    
    def validate_image(self, value):
        """
        Validate uploaded image file.
        
        Checks:
        - File type (JPEG, PNG, GIF only)
        - File size (max 10MB)
        """
        # Validate file type
        allowed_types = ['image/jpeg', 'image/png', 'image/gif']
        content_type = value.content_type
        
        if content_type not in allowed_types:
            raise serializers.ValidationError(
                'Invalid file type. Only JPEG, PNG, and GIF images are allowed.'
            )
        
        # Validate file size (10MB max)
        max_size = 10 * 1024 * 1024  # 10MB in bytes
        if value.size > max_size:
            raise serializers.ValidationError(
                f'File size exceeds maximum allowed size of 10MB. '
                f'Your file is {round(value.size / (1024 * 1024), 2)}MB.'
            )
        
        return value
