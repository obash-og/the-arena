# Production Server Email Debugging Guide

## SSH into Your Server

First, connect to your production server:

```bash
ssh user@your-server-ip
# or
ssh user@your-domain.com
```

## Check Docker Logs on Production

### 1. View Real-Time Backend Logs

```bash
cd /path/to/your/project
docker-compose -f docker-compose.yml logs -f backend
```

### 2. View Recent Backend Logs (Last 500 lines)

```bash
docker-compose logs backend --tail=500
```

### 3. Search for Email-Related Logs

```bash
docker-compose logs backend | grep -i "email\|smtp\|verification\|content-type"
```

### 4. Check for Errors

```bash
docker-compose logs backend | grep -i "error\|exception\|failed"
```

## Check System Logs (If Not Using Docker)

### For systemd services:

```bash
# Check Django/Gunicorn logs
sudo journalctl -u gunicorn -n 200 --no-pager

# Follow logs in real-time
sudo journalctl -u gunicorn -f

# Check Celery worker logs
sudo journalctl -u celery -n 200 --no-pager
```

### For traditional log files:

```bash
# Check application logs
sudo tail -f /var/log/arena/backend.log
sudo tail -f /var/log/arena/celery.log

# Check nginx logs (for web server errors)
sudo tail -f /var/log/nginx/error.log
sudo tail -f /var/log/nginx/access.log
```

## Check Email Configuration on Server

### 1. Verify Environment Variables

```bash
# If using docker-compose
docker-compose exec backend env | grep -E "EMAIL|BREVO"

# If using systemd
sudo systemctl show gunicorn --property=Environment | grep -E "EMAIL|BREVO"
```

### 2. Check Django Settings

```bash
docker-compose exec backend python manage.py shell -c "
from django.conf import settings
print('EMAIL_BACKEND:', settings.EMAIL_BACKEND)
print('DEFAULT_FROM_EMAIL:', settings.DEFAULT_FROM_EMAIL)

# Check if using Brevo
if 'brevo' in settings.EMAIL_BACKEND.lower():
    print('\n=== Brevo Configuration ===')
    if hasattr(settings, 'ANYMAIL'):
        print('ANYMAIL configured:', 'BREVO_API_KEY' in settings.ANYMAIL)
        if 'BREVO_API_KEY' in settings.ANYMAIL:
            key = settings.ANYMAIL['BREVO_API_KEY']
            print('API Key set:', 'Yes' if key else 'No')
            if key:
                print('API Key preview:', key[:8] + '...')
    else:
        print('WARNING: ANYMAIL not configured!')
else:
    # SMTP configuration
    print('\n=== SMTP Configuration ===')
    print('EMAIL_HOST:', settings.EMAIL_HOST)
    print('EMAIL_PORT:', settings.EMAIL_PORT)
    print('EMAIL_USE_TLS:', settings.EMAIL_USE_TLS)
    print('EMAIL_HOST_USER:', settings.EMAIL_HOST_USER)
"
```

## Check Database for Email Attempts

### 1. Connect to Database

```bash
# Using Docker
docker-compose exec backend python manage.py dbshell

# Or directly
docker-compose exec db psql -U your_db_user -d your_db_name
```

### 2. Query Email Verification Attempts

```sql
-- Check recent email attempts
SELECT 
    email, 
    attempt_type, 
    success, 
    error_message, 
    created_at 
FROM users_emailverificationattempt 
ORDER BY created_at DESC 
LIMIT 20;

-- Count successful vs failed
SELECT 
    success, 
    COUNT(*) as count 
FROM users_emailverificationattempt 
GROUP BY success;

-- Check for specific email
SELECT * FROM users_emailverificationattempt 
WHERE email = 'user@example.com' 
ORDER BY created_at DESC;
```

### 3. Check Verification Tokens

```sql
-- Check recent tokens
SELECT 
    u.email,
    t.created_at,
    t.expires_at,
    t.is_used,
    t.used_at
FROM users_emailverificationtoken t
JOIN users_user u ON t.user_id = u.id
ORDER BY t.created_at DESC
LIMIT 10;

-- Check expired tokens
SELECT COUNT(*) as expired_tokens
FROM users_emailverificationtoken
WHERE expires_at < NOW() AND is_used = false;
```

## Check SMTP Connection

### Test Email Sending from Server

```bash
docker-compose exec backend python manage.py shell
```

```python
from django.core.mail import send_mail
from django.conf import settings

# Test email sending
try:
    result = send_mail(
        'Test Email from Production',
        'This is a test email from The Arena Hive production server.',
        settings.DEFAULT_FROM_EMAIL,
        ['your-email@example.com'],
        fail_silently=False,
    )
    print(f"✓ Email sent successfully! Result: {result}")
except Exception as e:
    print(f"✗ Error sending email: {e}")
    print(f"Error type: {type(e).__name__}")
    
    # Check if it's a Brevo error
    if 'Anymail' in type(e).__name__:
        print(f"Brevo API Error Details:")
        if hasattr(e, 'status_code'):
            print(f"  Status Code: {e.status_code}")
        if hasattr(e, 'message'):
            print(f"  Message: {e.message}")
        if hasattr(e, 'response'):
            print(f"  Response: {e.response}")
```

### Test Brevo API Connection

For Brevo-based email:

```bash
docker-compose exec backend python manage.py shell
```

```python
from anymail.message import AnymailMessage
from django.conf import settings

# Create test message
msg = AnymailMessage(
    subject="Brevo API Test",
    body="Testing Brevo API connection from production",
    from_email=settings.DEFAULT_FROM_EMAIL,
    to=["your-email@example.com"]
)

try:
    result = msg.send()
    print(f"✓ Brevo API test successful!")
    print(f"Message ID: {msg.anymail_status.message_id}")
    print(f"Status: {msg.anymail_status.status}")
    print(f"Recipients: {msg.anymail_status.recipients}")
except Exception as e:
    print(f"✗ Brevo API test failed: {e}")
    print(f"Error type: {type(e).__name__}")
```

### Test SMTP with telnet (Legacy SMTP only)

```bash
# Install telnet if needed
apt-get install telnet

# Test SMTP connection
telnet smtp.gmail.com 587
# or
telnet smtp.sendgrid.net 587
```

**Note**: This is only for SMTP-based email. Brevo uses REST API, not SMTP.

## Check Celery Workers (If Using Async Email)

### 1. Check Celery Status

```bash
# View Celery logs
docker-compose logs celery --tail=200

# Check if Celery is running
docker-compose ps | grep celery

# Check Celery worker status
docker-compose exec backend celery -A config inspect active
```

### 2. Check Celery Queue

```bash
docker-compose exec backend python manage.py shell
```

```python
from celery import current_app

# Check active tasks
inspect = current_app.control.inspect()
print("Active tasks:", inspect.active())
print("Scheduled tasks:", inspect.scheduled())
print("Reserved tasks:", inspect.reserved())
```

### 3. Check Redis (Celery Broker)

```bash
# Connect to Redis
docker-compose exec redis redis-cli

# Check queue length
LLEN celery

# Check for failed tasks
KEYS celery-task-meta-*
```

## Check Server Mail Logs

### For Postfix (if using local mail server):

```bash
sudo tail -f /var/log/mail.log
sudo tail -f /var/log/mail.err
```

### For Exim:

```bash
sudo tail -f /var/log/exim4/mainlog
```

## Common Production Issues

### Brevo-Specific Issues

#### Issue 1: "AnymailAPIError: Brevo API response 401"

**Cause**: Invalid or missing Brevo API key

**Diagnosis**:
```bash
# Check if API key is set
docker-compose exec backend env | grep BREVO_API_KEY

# Verify in Django settings
docker-compose exec backend python manage.py shell -c "
from django.conf import settings
print('API Key set:', bool(settings.ANYMAIL.get('BREVO_API_KEY')))
"
```

**Solution**:
1. Verify `BREVO_API_KEY` in `.env` file or environment variables
2. Check API key is valid in Brevo dashboard (SMTP & API → API Keys)
3. Ensure API key has "Send emails" permission
4. Regenerate API key if necessary
5. Restart backend after updating: `docker-compose restart backend`

#### Issue 2: "AnymailAPIError: Brevo API response 429"

**Cause**: Brevo API rate limit exceeded

**Diagnosis**:
```bash
# Check recent email volume
docker-compose exec backend python manage.py check_email_metrics

# Check for email loops
docker-compose logs backend | grep -i "send.*email" | wc -l
```

**Solution**:
1. Check your Brevo plan limits:
   - Free tier: 300 emails/day
   - Lite: 20,000 emails/month
   - Premium: 40,000+ emails/month
2. Upgrade your Brevo plan if needed
3. Check for email sending loops in application
4. Implement rate limiting in application
5. Wait for rate limit to reset (usually 24 hours)

#### Issue 3: "AnymailAPIError: Brevo API response 403"

**Cause**: Sender email or domain not verified

**Diagnosis**:
```bash
# Check sender email configuration
docker-compose exec backend env | grep DEFAULT_FROM_EMAIL
```

**Solution**:
1. Log into Brevo dashboard: https://app.brevo.com
2. Navigate to Senders & IP → Senders
3. Verify sender email is listed and verified
4. Navigate to Senders & IP → Domains
5. Verify domain is listed and verified
6. Add required DNS records (SPF, DKIM) if not done
7. Wait for verification (can take up to 48 hours)

#### Issue 4: "AnymailAPIError: Brevo API response 500"

**Cause**: Brevo server error

**Diagnosis**:
```bash
# Check Brevo status
curl -s https://status.brevo.com | grep -i "operational\|incident"

# Check if error is persistent
docker-compose logs backend --tail=100 | grep -i "brevo.*500"
```

**Solution**:
1. Check Brevo status page: https://status.brevo.com
2. Wait and retry (automatic retry is configured with exponential backoff)
3. Check logs for retry attempts
4. Contact Brevo support if issue persists > 1 hour

#### Issue 5: Emails not being delivered (no error)

**Cause**: Email might be bouncing or blocked

**Diagnosis**:
```bash
# Check EmailVerificationAttempt for failures
docker-compose exec backend python manage.py shell -c "
from users.models import EmailVerificationAttempt
recent = EmailVerificationAttempt.objects.order_by('-created_at')[:10]
for a in recent:
    print(f'{a.email}: success={a.success}, error={a.error_message}')
"
```

**Solution**:
1. Log into Brevo dashboard: https://app.brevo.com
2. Navigate to Statistics → Email
3. Check delivery status for recent emails
4. Check bounce reports
5. Verify recipient email is valid
6. Check if recipient has blocked your domain
7. Review email content for spam triggers

### SMTP-Specific Issues (Legacy)

#### Issue 1: Firewall Blocking SMTP

```bash
# Check if port 587 is open
sudo netstat -tuln | grep 587

# Test outbound connection
telnet smtp.gmail.com 587

# Check firewall rules
sudo ufw status
sudo iptables -L -n
```

**Solution**: Open SMTP ports

```bash
sudo ufw allow 587/tcp
sudo ufw allow 465/tcp
```

#### Issue 2: SELinux Blocking Email

```bash
# Check SELinux status
sestatus

# Check for denials
sudo ausearch -m avc -ts recent
```

**Solution**: Configure SELinux

```bash
sudo setsebool -P httpd_can_sendmail 1
```

#### Issue 3: Email Credentials Not Set

```bash
# Check if .env file exists
ls -la /path/to/project/.env

# Check if variables are loaded
docker-compose config | grep EMAIL
```

**Solution**: Update `.env` file on server

For Brevo:
```bash
nano /path/to/project/.env
```

Add:
```env
EMAIL_BACKEND=anymail.backends.brevo.EmailBackend
BREVO_API_KEY=your-brevo-api-key-here
DEFAULT_FROM_EMAIL=noreply@thearenahive.com
SERVER_EMAIL=noreply@thearenahive.com
```

Then restart:
```bash
docker-compose restart backend
```

## Monitor Email Delivery

### Check Email Metrics (Brevo)

```bash
# Use the management command
docker-compose exec backend python manage.py check_email_metrics
```

This will show:
- Emails sent in the last 24 hours
- Success/failure rates
- Recent errors
- Brevo API usage

### Check Brevo Dashboard

1. Log into Brevo: https://app.brevo.com
2. Navigate to **Statistics → Email**
3. View:
   - Delivery rates
   - Open rates
   - Click rates
   - Bounce rates
   - Spam complaints

### Create a monitoring script:

```bash
# Save as /opt/arena/check_emails.sh
#!/bin/bash

echo "=== Email Verification Status ==="
docker-compose exec -T backend python manage.py shell << EOF
from users.models import EmailVerificationAttempt
from django.utils import timezone
from datetime import timedelta

recent = EmailVerificationAttempt.objects.filter(
    created_at__gte=timezone.now() - timedelta(hours=24)
)
total = recent.count()
success = recent.filter(success=True).count()
failed = recent.filter(success=False).count()

print(f"Last 24 hours:")
print(f"  Total attempts: {total}")
print(f"  Successful: {success}")
print(f"  Failed: {failed}")
print(f"  Success rate: {(success/total*100) if total > 0 else 0:.1f}%")

if failed > 0:
    print("\nRecent failures:")
    for attempt in recent.filter(success=False)[:5]:
        print(f"  {attempt.email}: {attempt.error_message}")

# Check for Brevo-specific errors
brevo_errors = recent.filter(success=False, error_message__icontains='Brevo')
if brevo_errors.exists():
    print(f"\nBrevo API errors: {brevo_errors.count()}")
    for attempt in brevo_errors[:3]:
        print(f"  {attempt.error_message}")
EOF
```

Make it executable and run:
```bash
chmod +x /opt/arena/check_emails.sh
/opt/arena/check_emails.sh
```

### Set up a cron job to monitor:

```bash
crontab -e
```

Add:
```cron
# Check email status every hour
0 * * * * /opt/arena/check_emails.sh >> /var/log/arena/email_monitor.log 2>&1

# Alert on high failure rate (optional)
0 */6 * * * /opt/arena/check_email_failures.sh
```

## Check Application Logs via Ansible

If you're using the Ansible setup:

```bash
cd ansible

# Check backend logs
ansible production -i inventory/production.ini -m shell -a "docker-compose -f /opt/arena/docker-compose.yml logs backend --tail=100"

# Check for email errors
ansible production -i inventory/production.ini -m shell -a "docker-compose -f /opt/arena/docker-compose.yml logs backend | grep -i 'email\|smtp'"

# Check environment variables
ansible production -i inventory/production.ini -m shell -a "docker-compose -f /opt/arena/docker-compose.yml exec -T backend env | grep EMAIL"
```

## Quick Diagnostic Commands

Run these on your production server:

```bash
# 1. Check if backend is running
docker-compose ps backend

# 2. Check recent logs
docker-compose logs backend --tail=50 --timestamps

# 3. Check email configuration
docker-compose exec backend python -c "
from django.conf import settings
print(f'Backend: {settings.EMAIL_BACKEND}')
if 'brevo' in settings.EMAIL_BACKEND.lower():
    print('Using Brevo')
    if hasattr(settings, 'ANYMAIL'):
        print(f'API Key configured: {bool(settings.ANYMAIL.get(\"BREVO_API_KEY\"))}')
"

# 4. Check database for recent attempts
docker-compose exec backend python manage.py shell -c "
from users.models import EmailVerificationAttempt
print(f'Total attempts: {EmailVerificationAttempt.objects.count()}')
print(f'Recent failures:')
for a in EmailVerificationAttempt.objects.filter(success=False).order_by('-created_at')[:5]:
    print(f'  {a.email}: {a.error_message}')
"

# 5. Test email sending
docker-compose exec backend python manage.py send_test_email your-email@example.com

# 6. Check email metrics (Brevo)
docker-compose exec backend python manage.py check_email_metrics

# 7. Check for Brevo API errors in logs
docker-compose logs backend --tail=200 | grep -i "brevo\|anymail"

# 8. Check Brevo API connectivity
docker-compose exec backend python -c "
import requests
try:
    response = requests.get('https://api.brevo.com/v3/account', timeout=5)
    print(f'Brevo API reachable: {response.status_code}')
except Exception as e:
    print(f'Cannot reach Brevo API: {e}')
"
```

## Brevo-Specific Debugging

### Check Brevo API Status

```bash
# Check Brevo service status
curl -s https://status.brevo.com/api/v2/status.json | python -m json.tool

# Or visit in browser
# https://status.brevo.com
```

### Verify Brevo API Key

```bash
docker-compose exec backend python manage.py shell
```

```python
from django.conf import settings
import requests

api_key = settings.ANYMAIL.get('BREVO_API_KEY')
if not api_key:
    print("❌ BREVO_API_KEY not configured!")
else:
    # Test API key
    headers = {'api-key': api_key}
    try:
        response = requests.get(
            'https://api.brevo.com/v3/account',
            headers=headers,
            timeout=10
        )
        if response.status_code == 200:
            data = response.json()
            print("✓ Brevo API key is valid!")
            print(f"Account email: {data.get('email')}")
            print(f"Plan: {data.get('plan', [{}])[0].get('type')}")
        elif response.status_code == 401:
            print("❌ Brevo API key is invalid!")
        else:
            print(f"⚠ Unexpected response: {response.status_code}")
            print(response.text)
    except Exception as e:
        print(f"❌ Error testing API key: {e}")
```

### Check Sender Verification Status

```bash
docker-compose exec backend python manage.py shell
```

```python
from django.conf import settings
import requests

api_key = settings.ANYMAIL.get('BREVO_API_KEY')
headers = {'api-key': api_key}

# Check senders
response = requests.get(
    'https://api.brevo.com/v3/senders',
    headers=headers
)

if response.status_code == 200:
    senders = response.json().get('senders', [])
    print(f"Verified senders: {len(senders)}")
    for sender in senders:
        print(f"  - {sender['email']}: active={sender['active']}")
else:
    print(f"Error: {response.status_code}")
```

### Check Recent Email Activity in Brevo

```bash
docker-compose exec backend python manage.py shell
```

```python
from django.conf import settings
import requests
from datetime import datetime, timedelta

api_key = settings.ANYMAIL.get('BREVO_API_KEY')
headers = {'api-key': api_key}

# Get email events from last 24 hours
params = {
    'limit': 50,
    'offset': 0,
    'startDate': (datetime.now() - timedelta(days=1)).strftime('%Y-%m-%d'),
    'endDate': datetime.now().strftime('%Y-%m-%d'),
}

response = requests.get(
    'https://api.brevo.com/v3/smtp/statistics/events',
    headers=headers,
    params=params
)

if response.status_code == 200:
    data = response.json()
    print(f"Email events in last 24h: {data.get('count', 0)}")
    for event in data.get('events', [])[:10]:
        print(f"  {event['date']}: {event['event']} - {event.get('email')}")
else:
    print(f"Error: {response.status_code}")
```

## Access Admin Panel

The easiest way to check email attempts:

1. Go to: `https://your-domain.com/admin/`
2. Login with admin credentials
3. Navigate to: **Users > Email verification attempts**
4. Filter by date, success status, or email

## Real-Time Monitoring Dashboard

Set up a simple monitoring endpoint:

```python
# Add to users/admin_views.py
from django.http import JsonResponse
from users.models import EmailVerificationAttempt
from django.utils import timezone
from datetime import timedelta

def email_health_check(request):
    recent = EmailVerificationAttempt.objects.filter(
        created_at__gte=timezone.now() - timedelta(hours=1)
    )
    return JsonResponse({
        'status': 'ok',
        'last_hour': {
            'total': recent.count(),
            'successful': recent.filter(success=True).count(),
            'failed': recent.filter(success=False).count(),
        }
    })
```

Then check: `curl https://your-domain.com/api/admin/email-health/`

## Need Immediate Help?

### For Brevo Issues

1. **Check if Brevo is operational**:
   ```bash
   curl -s https://status.brevo.com/api/v2/status.json
   ```
   Or visit: https://status.brevo.com

2. **Verify API key is configured**:
   ```bash
   docker-compose exec backend env | grep BREVO_API_KEY
   ```

3. **Check for Brevo errors in logs**:
   ```bash
   docker-compose logs backend --tail=200 | grep -i "brevo\|anymail"
   ```

4. **Test Brevo API connection**:
   ```bash
   docker-compose exec backend python manage.py send_test_email your-email@example.com
   ```

5. **Check Brevo dashboard**:
   - Login: https://app.brevo.com
   - Check Statistics → Email for delivery status
   - Check Senders & IP for verification status

### For General Email Issues

1. **Check if emails are being attempted**: 
   ```bash
   docker-compose logs backend | grep -i "send_verification_email\|send_mail"
   ```

2. **Check for API errors**:
   ```bash
   docker-compose logs backend | grep -i "error\|exception\|failed"
   ```

3. **Verify email configuration**:
   ```bash
   docker-compose exec backend python manage.py check_email_metrics
   ```

4. **Check database**:
   ```bash
   docker-compose exec backend python manage.py shell -c "
from users.models import EmailVerificationAttempt
latest = EmailVerificationAttempt.objects.latest('created_at')
print(f'Latest: {latest.email} - Success: {latest.success}')
if not latest.success:
    print(f'Error: {latest.error_message}')
"
   ```

### Common Quick Fixes

**Problem**: Emails not sending
```bash
# 1. Check backend is running
docker-compose ps backend

# 2. Restart backend
docker-compose restart backend

# 3. Check logs after restart
docker-compose logs backend --tail=50
```

**Problem**: Brevo API errors
```bash
# 1. Verify API key
docker-compose exec backend env | grep BREVO_API_KEY

# 2. Check Brevo status
curl https://status.brevo.com

# 3. Test with management command
docker-compose exec backend python manage.py send_test_email test@example.com
```

**Problem**: High failure rate
```bash
# 1. Check recent failures
docker-compose exec backend python manage.py check_email_metrics

# 2. Check Brevo dashboard for bounces
# Visit: https://app.brevo.com → Statistics → Email

# 3. Review error patterns
docker-compose logs backend | grep -i "brevo.*error" | tail -20
```

## Brevo API Error Reference

| Status Code | Error | Meaning | Quick Fix |
|-------------|-------|---------|-----------|
| 400 | Bad Request | Invalid email format or parameters | Check email addresses |
| 401 | Unauthorized | Invalid API key | Verify BREVO_API_KEY |
| 403 | Forbidden | Sender not verified | Verify sender in Brevo dashboard |
| 429 | Rate Limit | Too many requests | Wait or upgrade plan |
| 500 | Server Error | Brevo issue | Check status.brevo.com |

## Resources

- **Brevo Dashboard**: https://app.brevo.com
- **Brevo Status**: https://status.brevo.com
- **Brevo API Docs**: https://developers.brevo.com/docs
- **Brevo Support**: https://help.brevo.com
- **django-anymail Docs**: https://anymail.dev/en/stable/

## Contact Support

If issues persist:

1. **Gather diagnostic information**:
   ```bash
   # Save logs
   docker-compose logs backend --tail=500 > email_debug.log
   
   # Save configuration
   docker-compose exec backend env | grep -E "EMAIL|BREVO" > email_config.txt
   
   # Save recent attempts
   docker-compose exec backend python manage.py shell -c "
from users.models import EmailVerificationAttempt
for a in EmailVerificationAttempt.objects.order_by('-created_at')[:20]:
    print(f'{a.created_at}|{a.email}|{a.success}|{a.error_message}')
" > email_attempts.txt
   ```

2. **Check Brevo support**: https://help.brevo.com
3. **Review django-anymail issues**: https://github.com/anymail/django-anymail/issues
