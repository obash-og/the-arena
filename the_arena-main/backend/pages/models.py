from django.db import models
from django.utils.text import slugify
from ckeditor.fields import RichTextField


class Page(models.Model):
    """
    Model representing a dynamic content page.
    Admin users can create and manage pages through the Django admin interface.
    Published pages are accessible to all users via API endpoints.
    """
    title = models.CharField(
        max_length=200,
        unique=True,
        help_text="Page title (max 200 characters)"
    )
    slug = models.SlugField(
        max_length=250,
        unique=True,
        db_index=True,
        help_text="URL-friendly identifier (auto-generated from title if not provided)"
    )
    content = RichTextField(
        help_text="Rich text HTML content"
    )
    is_published = models.BooleanField(
        default=False,
        db_index=True,
        help_text="Whether the page is visible to regular users"
    )
    meta_description = models.CharField(
        max_length=160,
        blank=True,
        help_text="SEO meta description (max 160 characters)"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'pages_page'
        ordering = ['-updated_at']
        indexes = [
            models.Index(fields=['slug']),
            models.Index(fields=['is_published']),
            models.Index(fields=['-updated_at']),
        ]

    def __str__(self):
        return self.title

    def save(self, *args, **kwargs):
        """
        Override save to auto-generate slug from title if not provided.
        Ensures slug uniqueness by appending a number if needed.
        """
        if not self.slug:
            base_slug = slugify(self.title)
            slug = base_slug
            counter = 2
            
            # Ensure uniqueness by appending a number if slug already exists
            while Page.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug = f"{base_slug}-{counter}"
                counter += 1
            
            self.slug = slug
        
        super().save(*args, **kwargs)
