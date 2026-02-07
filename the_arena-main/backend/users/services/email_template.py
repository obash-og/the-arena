"""
Email Template Service

This service handles email template rendering following SOLID principles.
Provides methods for rendering HTML and plain text email templates with consistent branding.

Features:
- Renders HTML and plain text versions of emails
- Provides base context with logo URL, footer links, etc.
- Ensures consistent branding across all platform emails
- Follows DRY principle by centralizing template rendering logic
"""

from typing import Tuple, Dict, Any

from django.conf import settings
from django.template.loader import render_to_string
from django.utils.html import strip_tags


class EmailTemplateService:
    """
    Service class for rendering HTML email templates.
    Follows Single Responsibility Principle by focusing solely on email template rendering.
    """

    @staticmethod
    def get_base_context() -> Dict[str, Any]:
        """
        Get base context for all emails.

        Provides common context variables that should be available in all email templates,
        including logo URL, footer links, frontend URL, etc.

        Returns:
            Dictionary containing base context variables for email templates

        Context variables:
            - frontend_url: Base URL of the frontend application
            - logo_url: URL to the platform logo (if available)
            - current_year: Current year for copyright notice
            - platform_name: Name of the platform
            - support_email: Support email address
        """
        return {
            'frontend_url': settings.WEBSITE_URL,
            'platform_name': 'The Arena Hive',
            'support_email': settings.DEFAULT_FROM_EMAIL or 'support@thearenahive.com',
        }

    @staticmethod
    def render_email(
        template_name: str,
        context: Dict[str, Any],
        include_base_context: bool = True
    ) -> Tuple[str, str]:
        """
        Render email template and return both HTML and plain text versions.

        Renders the specified template with the provided context, automatically
        including base context variables. Returns both HTML and plain text versions
        for maximum email client compatibility.

        Args:
            template_name: Name of the template file (without .html extension)
                          e.g., 'verification_email' for 'verification_email.html'
            context: Dictionary of context variables for the template
            include_base_context: Whether to include base context variables (default: True)

        Returns:
            Tuple of (html_content, text_content)
            - html_content: Rendered HTML version of the email
            - text_content: Rendered plain text version of the email

        Example:
            >>> html, text = EmailTemplateService.render_email(
            ...     'verification_email',
            ...     {'user': user, 'verification_url': url}
            ... )

        Note:
            - HTML template should be at: users/templates/emails/{template_name}.html
            - Text template should be at: users/templates/emails/{template_name}.txt
            - HTML template should extend 'emails/base.html' for consistent branding
        """
        # Merge base context with provided context
        if include_base_context:
            full_context = {**EmailTemplateService.get_base_context(), **context}
        else:
            full_context = context

        # Render HTML version
        html_template_path = f'emails/{template_name}.html'
        html_content = render_to_string(html_template_path, full_context)

        # Render plain text version
        text_template_path = f'emails/{template_name}.txt'
        try:
            text_content = render_to_string(text_template_path, full_context)
        except Exception:
            # Fallback: strip HTML tags if plain text template doesn't exist
            text_content = strip_tags(html_content)

        return html_content, text_content
