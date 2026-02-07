"""
Admin configuration for core models.
"""
from django.contrib import admin
from .models import OptimizedImage


@admin.register(OptimizedImage)
class OptimizedImageAdmin(admin.ModelAdmin):
    """Admin interface for OptimizedImage model."""
    
    list_display = [
        'id',
        'image_type',
        'width',
        'height',
        'file_size_display',
        'optimized_size_display',
        'compression_ratio',
        'created_at',
    ]
    list_filter = ['image_type', 'created_at']
    search_fields = ['id', 'image_type']
    readonly_fields = [
        'width',
        'height',
        'file_size',
        'optimized_size',
        'compression_ratio',
        'aspect_ratio',
        'created_at',
        'updated_at',
    ]
    
    fieldsets = (
        ('Image Information', {
            'fields': ('image_type', 'original_file')
        }),
        ('JPEG/PNG Sizes', {
            'fields': ('thumbnail', 'small', 'medium', 'large')
        }),
        ('WebP Sizes', {
            'fields': ('original_webp', 'thumbnail_webp', 'small_webp', 'medium_webp', 'large_webp')
        }),
        ('Metadata', {
            'fields': (
                'width',
                'height',
                'aspect_ratio',
                'file_size',
                'optimized_size',
                'compression_ratio',
                'created_at',
                'updated_at',
            )
        }),
    )
    
    def file_size_display(self, obj):
        """Display file size in human-readable format."""
        return self._format_bytes(obj.file_size)
    file_size_display.short_description = 'Original Size'
    
    def optimized_size_display(self, obj):
        """Display optimized size in human-readable format."""
        return self._format_bytes(obj.optimized_size)
    optimized_size_display.short_description = 'Optimized Size'
    
    @staticmethod
    def _format_bytes(bytes_value):
        """Format bytes to human-readable string."""
        for unit in ['B', 'KB', 'MB', 'GB']:
            if bytes_value < 1024.0:
                return f"{bytes_value:.2f} {unit}"
            bytes_value /= 1024.0
        return f"{bytes_value:.2f} TB"
