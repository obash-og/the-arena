"""
Serializers for the pages application.
"""
import re
from html.parser import HTMLParser
from rest_framework import serializers
from .models import Page


class HTMLTextExtractor(HTMLParser):
    """Helper class to extract plain text from HTML content."""

    def __init__(self):
        super().__init__()
        self.text = []

    def handle_data(self, data):
        self.text.append(data)

    def get_text(self):
        return ''.join(self.text)


class PageSerializer(serializers.ModelSerializer):
    """
    Serializer for retrieving full page details.
    Used for GET requests to retrieve complete page information.
    """

    class Meta:
        model = Page
        fields = [
            'id', 'title', 'slug', 'content', 'meta_description',
            'is_published', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']


class PageListSerializer(serializers.ModelSerializer):
    """
    Serializer for listing pages with minimal data.
    Includes an excerpt extracted from HTML content.
    """
    excerpt = serializers.SerializerMethodField()

    class Meta:
        model = Page
        fields = ['id', 'title', 'slug', 'excerpt', 'updated_at']
        read_only_fields = ['id', 'updated_at']

    def get_excerpt(self, obj):
        """
        Extract plain text from HTML content and return first 200 characters.
        Strips HTML tags and returns a clean text excerpt.
        """
        if not obj.content:
            return ''

        # Extract plain text from HTML
        parser = HTMLTextExtractor()
        try:
            parser.feed(obj.content)
            plain_text = parser.get_text()
        except Exception:
            # Fallback: simple regex-based tag removal if parser fails
            plain_text = re.sub(r'<[^>]+>', '', obj.content)

        # Clean up whitespace
        plain_text = ' '.join(plain_text.split())

        # Return first 200 characters
        if len(plain_text) > 200:
            return plain_text[:200] + '...'
        return plain_text


class PageAdminSerializer(serializers.ModelSerializer):
    """
    Serializer for creating and updating pages.
    Used by admin users with comprehensive validation.
    """
    # Make slug optional - will be auto-generated from title if not provided
    slug = serializers.SlugField(max_length=250, required=False, allow_blank=True)

    class Meta:
        model = Page
        fields = ['title', 'slug', 'content',
                  'meta_description', 'is_published']

    def validate_slug(self, value):
        """
        Validate that slug is URL-safe (lowercase letters, numbers, hyphens only)
        and unique across all pages.
        """
        if not value:
            # Empty slug is allowed - will be auto-generated from title
            return value

        # Check URL-safe format: only lowercase letters, numbers, and hyphens
        if not re.match(r'^[a-z0-9-]+$', value):
            raise serializers.ValidationError(
                'Slug must contain only lowercase letters, numbers, and hyphens.'
            )

        # Check uniqueness
        instance = self.instance
        if instance:
            # Updating existing page - exclude current instance from uniqueness check
            if Page.objects.filter(slug=value).exclude(pk=instance.pk).exists():
                raise serializers.ValidationError(
                    'A page with this slug already exists.'
                )
        else:
            # Creating new page
            if Page.objects.filter(slug=value).exists():
                raise serializers.ValidationError(
                    'A page with this slug already exists.'
                )

        return value

    def validate_title(self, value):
        """
        Validate that title is not empty and does not exceed 200 characters.
        """
        if not value or not value.strip():
            raise serializers.ValidationError(
                'Title cannot be empty.'
            )

        if len(value) > 200:
            raise serializers.ValidationError(
                'Title cannot exceed 200 characters.'
            )

        return value.strip()

    def validate_content(self, value):
        """
        Validate that content is not empty.
        Strips HTML tags to check if there's actual text content.
        """
        if not value or not value.strip():
            raise serializers.ValidationError(
                'Content cannot be empty.'
            )

        # Extract plain text to ensure there's actual content, not just HTML tags
        plain_text = re.sub(r'<[^>]+>', '', value).strip()
        if not plain_text:
            raise serializers.ValidationError(
                'Content must contain text, not just HTML tags.'
            )

        return value
