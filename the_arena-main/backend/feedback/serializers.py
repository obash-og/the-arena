from rest_framework import serializers
from .models import Feedback
from users.serializers import PublicUserSerializer


class FeedbackSerializer(serializers.ModelSerializer):
    """Serializer for feedback with user data (email excluded for privacy)"""
    user = PublicUserSerializer(read_only=True, allow_null=True)

    class Meta:
        model = Feedback
        fields = [
            'id', 'user', 'feedback_type', 'subject', 'message',
            'email', 'phone_number', 'status', 'admin_response', 
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'user', 'status', 'admin_response', 'created_at', 'updated_at']


class FeedbackCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating feedback with validation"""

    class Meta:
        model = Feedback
        fields = ['feedback_type', 'subject', 'message', 'email', 'phone_number']

    def validate_subject(self, value):
        """Validate subject is not empty and has reasonable length"""
        if not value or not value.strip():
            raise serializers.ValidationError("Subject cannot be empty.")
        
        if len(value.strip()) < 5:
            raise serializers.ValidationError(
                "Subject must be at least 5 characters long."
            )
        
        return value.strip()

    def validate_message(self, value):
        """Validate message is not empty and has reasonable length"""
        if not value or not value.strip():
            raise serializers.ValidationError("Message cannot be empty.")
        
        if len(value.strip()) < 10:
            raise serializers.ValidationError(
                "Message must be at least 10 characters long."
            )
        
        return value.strip()

    def validate_feedback_type(self, value):
        """Validate feedback type is one of the allowed choices"""
        allowed_types = ['bug', 'feature', 'general', 'complaint', 'contact']
        if value not in allowed_types:
            raise serializers.ValidationError(
                f"Feedback type must be one of: {', '.join(allowed_types)}"
            )
        return value

    def validate_email(self, value):
        """Validate email format if provided"""
        if value and not value.strip():
            return None
        return value.strip() if value else None

    def validate_phone_number(self, value):
        """Validate phone number if provided"""
        if value and not value.strip():
            return None
        return value.strip() if value else None

    def validate(self, data):
        """Validate that unauthenticated users provide either email or phone"""
        request = self.context.get('request')
        
        # If user is not authenticated, require either email or phone
        if request and not request.user.is_authenticated:
            email = data.get('email')
            phone = data.get('phone_number')
            
            if not email and not phone:
                raise serializers.ValidationError(
                    "Please provide either an email address or phone number so we can contact you."
                )
        
        return data


class FeedbackUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating feedback status (admin only)"""

    class Meta:
        model = Feedback
        fields = ['status', 'admin_response']

    def validate_status(self, value):
        """Validate status is one of the allowed choices"""
        allowed_statuses = ['new', 'in_review', 'resolved', 'closed']
        if value not in allowed_statuses:
            raise serializers.ValidationError(
                f"Status must be one of: {', '.join(allowed_statuses)}"
            )
        return value
