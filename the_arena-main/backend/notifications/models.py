from django.db import models
from django.conf import settings
from django.template import Template, Context


class NotificationTemplate(models.Model):
    """
    Model for storing notification templates with variable substitution support.
    Supports in-app notifications and email notifications.
    """
    TEMPLATE_TYPES = [
        ('badge_earned', 'Badge Earned'),
        ('gameweek_winner', 'Game Week Winner'),
        ('monthly_top10', 'Monthly Top 10'),
        ('gameweek_published', 'Game Week Published'),
        ('deadline_24h', '24 Hour Deadline Reminder'),
        ('deadline_2h', '2 Hour Deadline Reminder'),
    ]

    template_type = models.CharField(
        max_length=50,
        choices=TEMPLATE_TYPES,
        unique=True,
        help_text='Type of notification template'
    )
    title_template = models.CharField(
        max_length=255,
        help_text='Template for notification title (supports Django template variables)'
    )
    message_template = models.TextField(
        help_text='Template for notification message (supports Django template variables)'
    )
    email_subject_template = models.CharField(
        max_length=255,
        blank=True,
        help_text='Template for email subject line'
    )
    email_body_template = models.TextField(
        blank=True,
        help_text='Template for email body content'
    )
    is_active = models.BooleanField(
        default=True,
        help_text='Whether this template is currently active'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'notifications_notificationtemplate'
        ordering = ['template_type']
        indexes = [
            models.Index(fields=['template_type']),
            models.Index(fields=['is_active']),
        ]

    def __str__(self):
        return f"{self.get_template_type_display()} Template"

    def render_title(self, context_dict):
        """
        Render the title template with provided context variables.
        
        Args:
            context_dict: Dictionary of variables to substitute in template
            
        Returns:
            Rendered title string
        """
        template = Template(self.title_template)
        context = Context(context_dict)
        return template.render(context)

    def render_message(self, context_dict):
        """
        Render the message template with provided context variables.
        
        Args:
            context_dict: Dictionary of variables to substitute in template
            
        Returns:
            Rendered message string
        """
        template = Template(self.message_template)
        context = Context(context_dict)
        return template.render(context)

    def render_email_subject(self, context_dict):
        """
        Render the email subject template with provided context variables.
        
        Args:
            context_dict: Dictionary of variables to substitute in template
            
        Returns:
            Rendered email subject string
        """
        if not self.email_subject_template:
            return self.render_title(context_dict)
        
        template = Template(self.email_subject_template)
        context = Context(context_dict)
        return template.render(context)

    def render_email_body(self, context_dict):
        """
        Render the email body template with provided context variables.
        
        Args:
            context_dict: Dictionary of variables to substitute in template
            
        Returns:
            Rendered email body string
        """
        if not self.email_body_template:
            return self.render_message(context_dict)
        
        template = Template(self.email_body_template)
        context = Context(context_dict)
        return template.render(context)

    def render_all(self, context_dict):
        """
        Render all template fields with provided context.
        
        Args:
            context_dict: Dictionary of variables to substitute in templates
            
        Returns:
            Dictionary with rendered title, message, email_subject, email_body
        """
        return {
            'title': self.render_title(context_dict),
            'message': self.render_message(context_dict),
            'email_subject': self.render_email_subject(context_dict),
            'email_body': self.render_email_body(context_dict),
        }


class Notification(models.Model):
    """
    Model representing in-app notifications for users.
    Tracks various types of notifications like badge awards, new game weeks, comments, etc.
    """
    NOTIFICATION_TYPES = [
        ('badge', 'Badge Earned'),
        ('gameweek', 'New Game Week'),
        ('comment', 'New Comment'),
        ('follow', 'New Follower'),
        ('engagement', 'Post Engagement'),
        ('mini_league', 'Mini-League'),
        ('community', 'Community'),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='notifications'
    )
    notification_type = models.CharField(
        max_length=20,
        choices=NOTIFICATION_TYPES
    )
    title = models.CharField(max_length=200)
    message = models.TextField()
    is_read = models.BooleanField(default=False)
    link = models.CharField(max_length=500, blank=True)
    celebration_viewed = models.BooleanField(
        default=False,
        help_text='Whether the celebration modal has been viewed (for badge notifications)'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'notifications_notification'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', 'created_at']),
            models.Index(fields=['user', 'is_read']),
            models.Index(fields=['created_at']),
        ]

    def __str__(self):
        return f"{self.notification_type} notification for {self.user.username}"
