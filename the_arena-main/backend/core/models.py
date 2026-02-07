"""
Core models for shared functionality across the platform.
"""
from django.db import models


class OptimizedImage(models.Model):
    """
    Model storing optimized image variants in multiple sizes and formats.
    
    This model stores references to processed images that have been compressed,
    resized to multiple dimensions, and converted to modern formats like WebP.
    """
    
    IMAGE_TYPE_CHOICES = [
        ('profile', 'Profile Picture'),
        ('post', 'Post Image'),
        ('fancam', 'FanCam'),
        ('community', 'Community Logo'),
    ]
    
    # Original and metadata
    original_file = models.ImageField(upload_to='images/original/')
    image_type = models.CharField(max_length=20, choices=IMAGE_TYPE_CHOICES)
    
    # Different sizes (JPEG/PNG)
    thumbnail = models.ImageField(upload_to='images/thumbnail/', null=True, blank=True)
    small = models.ImageField(upload_to='images/small/', null=True, blank=True)
    medium = models.ImageField(upload_to='images/medium/', null=True, blank=True)
    large = models.ImageField(upload_to='images/large/', null=True, blank=True)
    
    # WebP versions
    thumbnail_webp = models.ImageField(upload_to='images/webp/thumbnail/', null=True, blank=True)
    small_webp = models.ImageField(upload_to='images/webp/small/', null=True, blank=True)
    medium_webp = models.ImageField(upload_to='images/webp/medium/', null=True, blank=True)
    large_webp = models.ImageField(upload_to='images/webp/large/', null=True, blank=True)
    original_webp = models.ImageField(upload_to='images/webp/original/', null=True, blank=True)
    
    # Metadata
    width = models.IntegerField(help_text='Original image width in pixels')
    height = models.IntegerField(help_text='Original image height in pixels')
    file_size = models.IntegerField(help_text='Original file size in bytes')
    optimized_size = models.IntegerField(help_text='Optimized file size in bytes')
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'core_optimizedimage'
        indexes = [
            models.Index(fields=['image_type', '-created_at']),
            models.Index(fields=['-created_at']),
        ]
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.image_type} image {self.id} ({self.width}x{self.height})"
    
    def get_responsive_urls(self):
        """
        Get URLs for responsive image serving.
        
        Returns a dictionary with URLs for each size in both JPEG and WebP formats.
        This is used by the frontend to generate appropriate srcset attributes.
        
        Returns:
            dict: Nested dictionary with size -> format -> URL mapping
        """
        return {
            'original': {
                'jpeg': self.original_file.url if self.original_file else None,
                'webp': self.original_webp.url if self.original_webp else None,
            },
            'thumbnail': {
                'jpeg': self.thumbnail.url if self.thumbnail else None,
                'webp': self.thumbnail_webp.url if self.thumbnail_webp else None,
            },
            'small': {
                'jpeg': self.small.url if self.small else None,
                'webp': self.small_webp.url if self.small_webp else None,
            },
            'medium': {
                'jpeg': self.medium.url if self.medium else None,
                'webp': self.medium_webp.url if self.medium_webp else None,
            },
            'large': {
                'jpeg': self.large.url if self.large else None,
                'webp': self.large_webp.url if self.large_webp else None,
            },
        }
    
    @property
    def compression_ratio(self):
        """Calculate compression ratio as a percentage."""
        if self.file_size == 0:
            return 0
        return round((1 - self.optimized_size / self.file_size) * 100, 2)
    
    @property
    def aspect_ratio(self):
        """Calculate aspect ratio."""
        if self.width == 0:
            return 0
        return round(self.height / self.width, 3)
