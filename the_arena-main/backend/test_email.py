"""
Quick script to test email sending to the last registered user.
"""
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.conf import settings
from django.core.mail import get_connection
from users.models import User
from notifications.tasks import send_welcome_email

print("=" * 80)
print("EMAIL CONFIGURATION")
print("=" * 80)
print(f"EMAIL_BACKEND: {settings.EMAIL_BACKEND}")
print(f"EMAIL_HOST: {settings.EMAIL_HOST}")
print(f"EMAIL_PORT: {settings.EMAIL_PORT}")
print(f"EMAIL_USE_TLS: {settings.EMAIL_USE_TLS}")
print(f"EMAIL_HOST_USER: {settings.EMAIL_HOST_USER}")
print(f"EMAIL_HOST_PASSWORD: {'*' * len(settings.EMAIL_HOST_PASSWORD) if settings.EMAIL_HOST_PASSWORD else '(not set)'}")
print(f"DEFAULT_FROM_EMAIL: {getattr(settings, 'DEFAULT_FROM_EMAIL', 'Not configured')}")
print()

# Determine backend type
backend_type = settings.EMAIL_BACKEND.split('.')[-1]
if 'console' in backend_type.lower():
    print("⚠️  WARNING: Using CONSOLE backend - emails will be printed, not sent!")
elif 'smtp' in backend_type.lower():
    print("✅ Using SMTP backend - emails will be sent via SMTP server")
elif 'file' in backend_type.lower():
    print("⚠️  WARNING: Using FILE backend - emails will be saved to files, not sent!")
else:
    print(f"ℹ️  Using backend: {backend_type}")

print("=" * 80)
print()

email = input("Enter the email address to test (leave blank to use the last registered user): ").strip()

# Get the last registered user
try:
    last_user = User.objects.filter(email=email).order_by('-date_joined').first()

    if not last_user:
        print("❌ No users found in the database")
    else:
        print(f"📧 Testing email to last registered user:")
        print(f"   Username: {last_user.username}")
        print(f"   Email: {last_user.email}")
        print(f"   Joined: {last_user.date_joined}")
        print(f"\n🔄 Sending welcome email...")
        print()

        # Test SMTP connection first if using SMTP backend
        if 'smtp' in settings.EMAIL_BACKEND.lower():
            try:
                print("🔌 Testing SMTP connection...")
                connection = get_connection()
                connection.open()
                print("✅ SMTP connection successful!")
                connection.close()
            except Exception as conn_error:
                print(f"❌ SMTP connection failed: {conn_error}")
                print("   Check your EMAIL_HOST, EMAIL_PORT, EMAIL_HOST_USER, and EMAIL_HOST_PASSWORD")
                print()

        # Send the email synchronously (not via Celery) for immediate feedback
        result = send_welcome_email(last_user.email, last_user.username)

        print()
        print("=" * 80)
        print("RESULT")
        print("=" * 80)
        print(f"Status: {result.get('status', 'unknown').upper()}")
        print(f"Message: {result.get('message', 'No message')}")
        print()

        if result.get('status') == 'success':
            if 'smtp' in settings.EMAIL_BACKEND.lower():
                print("✅ Email sent successfully via SMTP!")
                print(f"   Check inbox at: {last_user.email}")
                print("   (Also check spam/junk folder)")
            elif 'console' in settings.EMAIL_BACKEND.lower():
                print("✅ Email printed to console (not actually sent)")
                print("   To send real emails, set EMAIL_BACKEND to smtp.EmailBackend")
            else:
                print("✅ Email processed successfully!")
        else:
            print(f"❌ Email failed: {result.get('message')}")
            print()
            print("Troubleshooting tips:")
            print("1. Verify EMAIL_HOST and EMAIL_PORT are correct")
            print("2. Check EMAIL_HOST_USER and EMAIL_HOST_PASSWORD are valid")
            print("3. Ensure EMAIL_USE_TLS matches your SMTP server requirements")
            print("4. Check if your SMTP provider requires sender verification")
            print("5. Review Celery worker logs: docker logs arena_celery_worker")

        print("=" * 80)

except Exception as e:
    print(f"❌ Error: {e}")
    import traceback
    traceback.print_exc()
