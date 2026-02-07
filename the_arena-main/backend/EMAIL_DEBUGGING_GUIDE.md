# Email Debugging Guide for The Arena Hive

## Current Setup

Your application is configured to use `console.EmailBackend`, which prints emails to the console instead of sending them. This is perfect for development!

## How to Check Email Logs

### 1. Real-Time Console Logs (Recommended for Development)

Watch the backend logs in real-time:

```bash
docker-compose logs -f backend
```

When an email is sent, you should see output like:

```
Content-Type: text/plain; charset="utf-8"
MIME-Version: 1.0
Content-Transfer-Encoding: 7bit
Subject: Verify your email address - The Arena Hive
From: noreply@thearenahive.com
To: user@example.com
Date: Mon, 29 Dec 2025 20:00:00 -0000
Message-ID: <...>

[Email content here]
```

### 2. Check Recent Logs

View the last 200 lines of logs:

```bash
docker-compose logs backend --tail=200
```

### 3. Search for Email-Related Logs

```bash
docker-compose logs backend | grep -i "content-type\|subject:\|from:\|to:"
```

### 4. Check Email Verification Attempts in Database

```bash
docker-compose run backend python manage.py shell
```

Then run:

```python
from users.models import EmailVerificationAttempt
attempts = EmailVerificationAttempt.objects.all().order_by('-created_at')[:10]
for attempt in attempts:
    print(f"{attempt.created_at} | {attempt.email} | {attempt.attempt_type} | Success: {attempt.success}")
    if attempt.error_message:
        print(f"  Error: {attempt.error_message}")
```

### 5. Check Verification Tokens

```bash
docker-compose run backend python manage.py shell
```

Then run:

```python
from users.models import EmailVerificationToken
tokens = EmailVerificationToken.objects.all().order_by('-created_at')[:5]
for token in tokens:
    print(f"User: {token.user.email}")
    print(f"Created: {token.created_at}")
    print(f"Expires: {token.expires_at}")
    print(f"Used: {token.is_used}")
    print(f"---")
```

## Why You Might Not See Emails

### Issue 1: Console Backend Not Printing

If you're using `console.EmailBackend` but not seeing output, it might be because:

1. **Emails are being sent asynchronously via Celery**
   - Check Celery worker logs: `docker-compose logs celery`
   - Celery might be using a different output stream

2. **Docker logging configuration**
   - The console output might not be captured by docker logs

### Issue 2: Email Sending Failures

Check for errors in the logs:

```bash
docker-compose logs backend | grep -i "error\|exception\|traceback"
```

## Solutions

### Solution 1: Use File-Based Email Backend (Recommended for Development)

Update your `.env` file:

```env
EMAIL_BACKEND=django.core.mail.backends.filebased.EmailBackend
EMAIL_FILE_PATH=/app/sent_emails
```

Then create the directory:

```bash
docker-compose run backend mkdir -p /app/sent_emails
```

Restart the backend:

```bash
docker-compose restart backend
```

Now emails will be saved as files in `backend/sent_emails/`. You can read them:

```bash
docker-compose exec backend ls -la /app/sent_emails/
docker-compose exec backend cat /app/sent_emails/[filename]
```

### Solution 2: Check Celery Logs

If emails are sent via Celery tasks:

```bash
# Check if Celery is running
docker-compose ps

# View Celery logs
docker-compose logs celery -f

# Or check Celery worker logs
docker-compose logs -f | grep celery
```

### Solution 3: Temporarily Disable Async Email Sending

For debugging, you can temporarily send emails synchronously by modifying the registration view to call the service directly instead of using Celery.

## Testing Email Sending Manually

Create a test script:

```bash
docker-compose run backend python manage.py shell
```

```python
from users.models import User
from users.services.email_verification import EmailVerificationService

# Get or create a test user
user = User.objects.filter(email='test@example.com').first()
if not user:
    user = User.objects.create_user(email='test@example.com', password='test123')

# Generate token and send email
token = EmailVerificationService.generate_verification_token(user)
success = EmailVerificationService.send_verification_email(user, token)

print(f"Email sent: {success}")
print(f"Token: {token}")
print(f"Check your console or email files!")
```

## Production Email Setup

### Brevo (Recommended)

The Arena Hive uses Brevo (formerly Sendinblue) for production email delivery via django-anymail.

Configure Brevo in your `.env`:

```env
EMAIL_BACKEND=anymail.backends.brevo.EmailBackend
BREVO_API_KEY=your-brevo-api-key-here
DEFAULT_FROM_EMAIL=noreply@thearenahive.com
SERVER_EMAIL=noreply@thearenahive.com
```

#### Brevo Setup Steps

1. **Create Brevo Account**: Sign up at https://www.brevo.com
2. **Generate API Key**: 
   - Navigate to SMTP & API → API Keys
   - Create new API key with "Send emails" permission
   - Copy the API key to your `.env` file
3. **Verify Sender Domain**:
   - Navigate to Senders & IP → Domains
   - Add your domain (e.g., thearenahive.com)
   - Add DNS records (SPF, DKIM) provided by Brevo
   - Verify domain
4. **Verify Sender Email**:
   - Navigate to Senders & IP → Senders
   - Add sender email (e.g., noreply@thearenahive.com)
   - Verify sender email

#### Brevo Dashboard

Access your Brevo dashboard at: https://app.brevo.com

From the dashboard you can:
- View email delivery statistics
- Check email delivery status
- Monitor bounces and complaints
- Track opens and clicks
- View API usage and quota

### Alternative SMTP Setup (Legacy)

For SMTP-based email delivery:

```env
EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=your-email@gmail.com
EMAIL_HOST_PASSWORD=your-app-password
DEFAULT_FROM_EMAIL=noreply@thearenahive.com
```

#### Gmail Setup

1. Enable 2-Factor Authentication on your Gmail account
2. Generate an App Password: https://myaccount.google.com/apppasswords
3. Use the app password in `EMAIL_HOST_PASSWORD`

#### Other SMTP Providers

- **SendGrid**: `EMAIL_HOST=smtp.sendgrid.net`, `EMAIL_PORT=587`
- **Mailgun**: `EMAIL_HOST=smtp.mailgun.org`, `EMAIL_PORT=587`
- **AWS SES**: `EMAIL_HOST=email-smtp.us-east-1.amazonaws.com`, `EMAIL_PORT=587`

## Monitoring Email Delivery

### Check Email Verification Attempts

```bash
docker-compose run backend python manage.py shell -c "
from users.models import EmailVerificationAttempt
from django.utils import timezone
from datetime.timedelta import hours

recent = EmailVerificationAttempt.objects.filter(
    created_at__gte=timezone.now() - timedelta(hours=24)
)
print(f'Total attempts (24h): {recent.count()}')
print(f'Successful: {recent.filter(success=True).count()}')
print(f'Failed: {recent.filter(success=False).count()}')
"
```

### Admin Panel

Visit `/admin/users/emailverificationattempt/` to see all email attempts with a nice UI.

## Common Issues

### Brevo-Specific Issues

#### Issue: "AnymailAPIError: Brevo API response 401"

**Cause**: Invalid or missing Brevo API key

**Solution**: 
- Verify `BREVO_API_KEY` is set in your `.env` file
- Check that the API key is valid in Brevo dashboard (SMTP & API → API Keys)
- Ensure the API key has "Send emails" permission
- Regenerate API key if necessary

#### Issue: "AnymailAPIError: Brevo API response 429"

**Cause**: Brevo API rate limit exceeded

**Solution**:
- Check your Brevo plan limits (free tier: 300 emails/day)
- Upgrade your Brevo plan if needed
- Implement rate limiting in your application
- Check for email sending loops or spam

#### Issue: "AnymailAPIError: Brevo API response 400 - Invalid email address"

**Cause**: Invalid recipient email address

**Solution**:
- Validate email addresses before sending
- Check for typos in recipient email
- Ensure email format is correct (user@domain.com)

#### Issue: "AnymailAPIError: Brevo API response 403 - Sender not verified"

**Cause**: Sender email or domain not verified in Brevo

**Solution**:
- Verify sender email in Brevo dashboard (Senders & IP → Senders)
- Verify sender domain in Brevo dashboard (Senders & IP → Domains)
- Add required DNS records (SPF, DKIM)
- Wait for domain verification to complete (can take up to 48 hours)

#### Issue: "AnymailAPIError: Brevo API response 500"

**Cause**: Brevo server error

**Solution**:
- Check Brevo status page: https://status.brevo.com
- Wait and retry (automatic retry is configured)
- Contact Brevo support if issue persists

#### Issue: Emails not being delivered (no error)

**Cause**: Email might be bouncing or blocked

**Solution**:
- Check Brevo dashboard for delivery status
- Check bounce reports in Brevo (Statistics → Email)
- Verify recipient email is valid
- Check if recipient has blocked your domain
- Review email content for spam triggers

### SMTP-Specific Issues (Legacy)

#### Issue: "Connection refused" error

**Solution**: Check your SMTP credentials and firewall settings

#### Issue: "Authentication failed" error

**Solution**: 
- Verify EMAIL_HOST_USER and EMAIL_HOST_PASSWORD
- For Gmail, use an App Password, not your regular password
- Check if 2FA is enabled

### General Issues

#### Issue: Emails go to spam

**Solution**:
- Set up SPF, DKIM, and DMARC records for your domain
- Use a reputable email provider (like Brevo)
- Include unsubscribe links
- Avoid spam trigger words
- Verify sender domain

#### Issue: Emails not appearing in console

**Solution**:
- Switch to file-based backend (see Solution 1 above)
- Check Celery logs if using async tasks
- Verify EMAIL_BACKEND setting

## Quick Diagnostic Script

Run this to check your email configuration:

```bash
docker-compose run backend python -c "
from django.conf import settings
print('Email Backend:', settings.EMAIL_BACKEND)
print('Default From Email:', settings.DEFAULT_FROM_EMAIL)

# Check if using Brevo
if 'brevo' in settings.EMAIL_BACKEND.lower():
    print('Using Brevo backend')
    if hasattr(settings, 'ANYMAIL'):
        print('ANYMAIL configured:', 'BREVO_API_KEY' in settings.ANYMAIL)
        if 'BREVO_API_KEY' in settings.ANYMAIL:
            key = settings.ANYMAIL['BREVO_API_KEY']
            print('API Key set:', 'Yes' if key else 'No')
            if key:
                print('API Key preview:', key[:8] + '...' if len(key) > 8 else 'too short')
else:
    # SMTP configuration
    print('Email Host:', settings.EMAIL_HOST)
    print('Email Port:', settings.EMAIL_PORT)
    print('Email Use TLS:', settings.EMAIL_USE_TLS)
"
```

## Brevo API Error Reference

Common Brevo API error codes and their meanings:

| Status Code | Error | Meaning | Solution |
|-------------|-------|---------|----------|
| 400 | Bad Request | Invalid request parameters (e.g., invalid email format) | Check email addresses and request format |
| 401 | Unauthorized | Invalid or missing API key | Verify BREVO_API_KEY in settings |
| 403 | Forbidden | Sender not verified or insufficient permissions | Verify sender email/domain in Brevo dashboard |
| 404 | Not Found | Resource not found | Check API endpoint and resource ID |
| 429 | Too Many Requests | Rate limit exceeded | Reduce sending rate or upgrade plan |
| 500 | Internal Server Error | Brevo server error | Wait and retry, check Brevo status page |
| 503 | Service Unavailable | Brevo service temporarily unavailable | Wait and retry |

### Checking Brevo API Status

- **Status Page**: https://status.brevo.com
- **API Documentation**: https://developers.brevo.com/docs
- **Support**: https://help.brevo.com

### Monitoring Brevo Usage

Check your Brevo usage and limits:

```bash
docker-compose run backend python manage.py check_email_metrics
```

This command will show:
- Emails sent in the last 24 hours
- Current plan limits
- API quota usage
- Recent failures

## Testing Brevo Integration

### Send a test email via Brevo:

```bash
docker-compose run backend python manage.py send_test_email your-email@example.com
```

This will:
- Send a test email via Brevo
- Display the Brevo API response
- Show any errors that occur

### Manual test in Django shell:

```bash
docker-compose run backend python manage.py shell
```

```python
from django.core.mail import send_mail
from django.conf import settings

try:
    result = send_mail(
        subject='Test Email from The Arena Hive',
        message='This is a test email sent via Brevo.',
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=['your-email@example.com'],
        fail_silently=False,
    )
    print(f"✓ Email sent successfully! Result: {result}")
except Exception as e:
    print(f"✗ Error sending email: {e}")
    print(f"Error type: {type(e).__name__}")
```

## Need Help?

1. **For Brevo issues**:
   - Check Brevo dashboard: https://app.brevo.com
   - Check Brevo status: https://status.brevo.com
   - Review Brevo documentation: https://developers.brevo.com/docs

2. **For application issues**:
   - Check the logs first: `docker-compose logs backend --tail=500`
   - Look for error messages or tracebacks
   - Verify your `.env` configuration
   - Test with the manual script above
   - Check the EmailVerificationAttempt table in the database

3. **For debugging**:
   - Use `send_test_email` management command
   - Check `check_email_metrics` for usage statistics
   - Review EMAIL_DEBUGGING_GUIDE.md for common issues
   - Check PRODUCTION_EMAIL_DEBUGGING.md for production-specific debugging
