"""
Management command to send a test email via Brevo.
Usage: python manage.py send_test_email recipient@example.com
"""
from django.core.management.base import BaseCommand, CommandError
from django.core.mail import EmailMultiAlternatives
from django.conf import settings
from django.utils import timezone


class Command(BaseCommand):
    help = 'Send a test email via Brevo to verify email configuration'

    def add_arguments(self, parser):
        parser.add_argument(
            'recipient',
            type=str,
            help='Email address to send the test email to'
        )
        parser.add_argument(
            '--subject',
            type=str,
            default='Test Email from The Arena Hive',
            help='Subject line for the test email (default: "Test Email from The Arena Hive")'
        )

    def handle(self, *args, **options):
        recipient = options['recipient']
        subject = options['subject']

        self.stdout.write(self.style.MIGRATE_HEADING(
            '\n=== Brevo Email Test ===\n'))
        self.stdout.write(f'Recipient: {recipient}')
        self.stdout.write(f'Subject: {subject}')
        self.stdout.write(f'From: {settings.DEFAULT_FROM_EMAIL}')
        self.stdout.write(f'Email Backend: {settings.EMAIL_BACKEND}\n')

        # Validate email backend configuration
        if 'brevo' not in settings.EMAIL_BACKEND.lower():
            self.stdout.write(
                self.style.WARNING(
                    f'⚠️  Warning: Email backend is not configured for Brevo.\n'
                    f'   Current backend: {settings.EMAIL_BACKEND}\n'
                    f'   Expected: anymail.backends.brevo.EmailBackend\n'
                )
            )

        # Check if Brevo API key is configured
        if hasattr(settings, 'ANYMAIL'):
            brevo_api_key = settings.ANYMAIL.get('BREVO_API_KEY', '')
            if brevo_api_key:
                # Mask the API key for security
                masked_key = brevo_api_key[:8] + '...' + \
                    brevo_api_key[-4:] if len(brevo_api_key) > 12 else '***'
                self.stdout.write(f'Brevo API Key: {masked_key} (configured)')
            else:
                self.stdout.write(
                    self.style.WARNING(
                        '⚠️  Warning: BREVO_API_KEY is not configured in ANYMAIL settings'
                    )
                )
        else:
            self.stdout.write(
                self.style.WARNING(
                    '⚠️  Warning: ANYMAIL settings not found'
                )
            )

        # Create test email content
        timestamp = timezone.now().strftime('%Y-%m-%d %H:%M:%S %Z')

        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <style>
                body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
                .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
                .header {{ background-color: #4CAF50; color: white; padding: 20px; text-align: center; }}
                .content {{ padding: 20px; background-color: #f9f9f9; }}
                .info {{ background-color: #e8f5e9; padding: 15px; margin: 15px 0; border-left: 4px solid #4CAF50; }}
                .footer {{ text-align: center; padding: 20px; color: #666; font-size: 12px; }}
                .success {{ color: #4CAF50; font-weight: bold; }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>✅ Test Email Successful</h1>
                </div>
                <div class="content">
                    <h2>The Arena Hive - Email Test</h2>
                    <p>This is a test email sent via Brevo to verify your email configuration.</p>

                    <div class="info">
                        <h3>Email Details:</h3>
                        <ul>
                            <li><strong>Sent at:</strong> {timestamp}</li>
                            <li><strong>Backend:</strong> {settings.EMAIL_BACKEND}</li>
                            <li><strong>From:</strong> {settings.DEFAULT_FROM_EMAIL}</li>
                            <li><strong>To:</strong> {recipient}</li>
                        </ul>
                    </div>

                    <p class="success">✓ If you're reading this, your Brevo email configuration is working correctly!</p>

                    <p>You can now send transactional emails through Brevo for:</p>
                    <ul>
                        <li>Email verification</li>
                        <li>Password reset</li>
                        <li>Notifications</li>
                        <li>Welcome emails</li>
                        <li>Feedback responses</li>
                    </ul>
                </div>
                <div class="footer">
                    <p>This is an automated test email from The Arena Hive</p>
                    <p>Powered by Brevo</p>
                </div>
            </div>
        </body>
        </html>
        """

        text_content = f"""
        THE ARENA HIVE - EMAIL TEST
        ============================

        This is a test email sent via Brevo to verify your email configuration.

        Email Details:
        - Sent at: {timestamp}
        - Backend: {settings.EMAIL_BACKEND}
        - From: {settings.DEFAULT_FROM_EMAIL}
        - To: {recipient}

        ✓ If you're reading this, your Brevo email configuration is working correctly!

        You can now send transactional emails through Brevo for:
        - Email verification
        - Password reset
        - Notifications
        - Welcome emails
        - Feedback responses

        ---
        This is an automated test email from The Arena Hive
        Powered by Brevo
        """

        try:
            self.stdout.write('\nSending test email...')

            # Create email message
            email = EmailMultiAlternatives(
                subject=subject,
                body=text_content,
                from_email=settings.DEFAULT_FROM_EMAIL,
                to=[recipient]
            )

            # Attach HTML version
            email.attach_alternative(html_content, "text/html")

            # Send email
            email.send(fail_silently=False)

            # Success message
            self.stdout.write(
                self.style.SUCCESS(
                    f'\n✅ Success! Test email sent to {recipient}\n'
                )
            )

            # Display Brevo API response details if available
            if hasattr(email, 'anymail_status'):
                self.stdout.write(
                    self.style.MIGRATE_HEADING('Brevo API Response:'))
                status = email.anymail_status

                if hasattr(status, 'message_id'):
                    self.stdout.write(f'  Message ID: {status.message_id}')

                if hasattr(status, 'status'):
                    status_dict = status.status
                    if isinstance(status_dict, dict):
                        for recipient_email, recipient_status in status_dict.items():
                            self.stdout.write(
                                f'  Status for {recipient_email}: {recipient_status}')
                    else:
                        self.stdout.write(f'  Status: {status_dict}')

                if hasattr(status, 'esp_response'):
                    self.stdout.write(f'  ESP Response: {status.esp_response}')

                self.stdout.write('')
            else:
                self.stdout.write(
                    self.style.WARNING(
                        '\nNote: Brevo API response details not available.\n'
                        'This may indicate the email was sent via a different backend.\n'
                    )
                )

            # Instructions for next steps
            self.stdout.write(self.style.MIGRATE_HEADING('Next Steps:'))
            self.stdout.write(
                '1. Check the recipient inbox for the test email')
            self.stdout.write(
                '2. Verify the email arrived and displays correctly')
            self.stdout.write(
                '3. Check the Brevo dashboard at https://app.brevo.com for delivery metrics')
            self.stdout.write(
                '4. Monitor Django logs for any email-related errors\n')

        except Exception as e:
            # Enhanced error handling for Brevo API errors
            error_details = self._extract_error_details(e)

            self.stdout.write(
                self.style.ERROR(
                    f'\n❌ Failed to send test email\n'
                )
            )

            self.stdout.write(self.style.ERROR(
                f'Error Type: {error_details["type"]}'))
            self.stdout.write(self.style.ERROR(
                f'Error Message: {error_details["message"]}\n'))

            if error_details['status_code']:
                self.stdout.write(
                    self.style.ERROR(
                        f'HTTP Status Code: {error_details["status_code"]}')
                )

            if error_details['response']:
                self.stdout.write(
                    self.style.ERROR(
                        f'API Response: {error_details["response"]}\n')
                )

            # Provide troubleshooting guidance
            self.stdout.write(self.style.MIGRATE_HEADING('Troubleshooting:'))

            if error_details['is_brevo_error']:
                if error_details['status_code'] == 401:
                    self.stdout.write(
                        '  • Authentication failed - check your BREVO_API_KEY\n'
                        '  • Verify the API key is correct in your environment variables\n'
                        '  • Ensure the API key has "Send emails" permission\n'
                    )
                elif error_details['status_code'] == 429:
                    self.stdout.write(
                        '  • Rate limit exceeded - too many emails sent\n'
                        '  • Check your Brevo plan limits\n'
                        '  • Wait a few minutes and try again\n'
                    )
                elif error_details['status_code'] == 400:
                    self.stdout.write(
                        '  • Invalid request - check recipient email format\n'
                        '  • Verify sender email is verified in Brevo\n'
                        '  • Check email content for issues\n'
                    )
                elif error_details['status_code'] and error_details['status_code'] >= 500:
                    self.stdout.write(
                        '  • Brevo server error - temporary issue\n'
                        '  • Try again in a few minutes\n'
                        '  • Check Brevo status page: https://status.brevo.com\n'
                    )
                else:
                    self.stdout.write(
                        '  • Check Brevo dashboard for more details\n'
                        '  • Review Brevo API documentation\n'
                    )
            else:
                self.stdout.write(
                    '  • Check EMAIL_BACKEND setting in settings.py\n'
                    '  • Verify BREVO_API_KEY is set in environment variables\n'
                    '  • Check DEFAULT_FROM_EMAIL is configured\n'
                    '  • Review Django logs for more details\n'
                )

            raise CommandError(
                f'Email send failed: {error_details["message"]}')

    def _extract_error_details(self, error):
        """
        Extract detailed error information from exception.

        Args:
            error: Exception object

        Returns:
            Dictionary with error details
        """
        error_details = {
            'type': type(error).__name__,
            'message': str(error),
            'status_code': None,
            'response': None,
            'is_brevo_error': False
        }

        try:
            from anymail.exceptions import AnymailAPIError

            if isinstance(error, AnymailAPIError):
                error_details['is_brevo_error'] = True
                error_details['status_code'] = getattr(
                    error, 'status_code', None)
                error_details['response'] = getattr(error, 'response', None)

                # Safely extract error message
                try:
                    error_details['message'] = error.args[0] if error.args else str(
                        error)
                except:
                    error_details['message'] = 'Unknown Brevo API error'
        except ImportError:
            # anymail not installed
            pass

        return error_details
