# The Arena

A sports prediction and community platform built with Django and React.

## Table of Contents

- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Analytics](#analytics)
- [Email Configuration](#email-configuration)
- [Development](#development)
- [Deployment](#deployment)

## Prerequisites

- Docker and Docker Compose
- Git

## Quick Start

1. Clone the repository:
```bash
git clone <repository-url>
cd the_arena
```

2. Copy the environment file:
```bash
cp .env.example .env
```

3. Start the application:
```bash
docker-compose up
```

4. Access the application:
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:8000/api
   - Admin Panel: http://localhost:8000/admin

## Analytics

The Arena uses PostHog for product analytics and user tracking. PostHog provides insights into user behavior, feature usage, and application performance.

### Quick Setup

1. Sign up for a free PostHog account at [https://posthog.com](https://posthog.com)
2. Create a new project and copy your Project API Key
3. Add the API key to your `.env` file:

```bash
# PostHog Analytics
POSTHOG_API_KEY=phc_your_api_key_here
POSTHOG_HOST=https://us.i.posthog.com

# Frontend PostHog
VITE_POSTHOG_API_KEY=phc_your_api_key_here
VITE_POSTHOG_HOST=https://us.i.posthog.com
```

4. Restart the application:
```bash
docker-compose down
docker-compose up -d
```

### What's Tracked

PostHog automatically tracks:
- ✅ User registration and login events
- ✅ Page views and navigation
- ✅ API requests (authenticated users)
- ✅ User properties and identification

### Documentation

- **Quick Start**: See [docs/POSTHOG_QUICK_START.md](docs/POSTHOG_QUICK_START.md)
- **Detailed Guide**: See [docs/POSTHOG_SETUP.md](docs/POSTHOG_SETUP.md)
- **Usage Examples**: See `frontend/src/components/shared/AnalyticsExample.jsx`

### Viewing Analytics

Visit [https://app.posthog.com](https://app.posthog.com) to view:
- Real-time events and user activity
- User profiles and properties
- Custom dashboards and insights
- Funnels and retention analysis
- Feature flags and A/B testing

## Email Configuration

The Arena uses email for user verification, notifications, and password resets. Configure email settings based on your environment:

### Development Environment

For local development, emails are printed to the console by default:

```bash
# .env
EMAIL_BACKEND=django.core.mail.backends.console.EmailBackend
```

This allows you to see email content in the Docker logs without setting up an SMTP server.

### Production Environment

For production, configure a real SMTP server. The platform supports various email providers:

#### Gmail Configuration

1. Enable 2-Factor Authentication on your Google account
2. Generate an App Password: https://myaccount.google.com/apppasswords
3. Update your `.env` file:

```bash
EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=your-email@gmail.com
EMAIL_HOST_PASSWORD=your-app-password
DEFAULT_FROM_EMAIL=noreply@yourdomain.com
```

#### SendGrid Configuration

1. Create a SendGrid account: https://sendgrid.com
2. Generate an API key
3. Update your `.env` file:

```bash
EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend
EMAIL_HOST=smtp.sendgrid.net
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=apikey
EMAIL_HOST_PASSWORD=your-sendgrid-api-key
DEFAULT_FROM_EMAIL=noreply@yourdomain.com
```

#### Brevo (formerly Sendinblue) Configuration

1. Create a Brevo account: https://www.brevo.com
2. Generate an SMTP key from Settings > SMTP & API
3. Update your `.env` file:

```bash
EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend
EMAIL_HOST=smtp-relay.brevo.com
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=your-brevo-email
EMAIL_HOST_PASSWORD=your-smtp-key
DEFAULT_FROM_EMAIL=noreply@yourdomain.com
```

#### AWS SES Configuration

1. Set up AWS SES and verify your domain
2. Create SMTP credentials in the SES console
3. Update your `.env` file:

```bash
EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend
EMAIL_HOST=email-smtp.us-east-1.amazonaws.com
EMAIL_PORT=587
EMAIL_USE_TLS=True
EMAIL_HOST_USER=your-ses-smtp-username
EMAIL_HOST_PASSWORD=your-ses-smtp-password
DEFAULT_FROM_EMAIL=noreply@yourdomain.com
```

### Email Configuration Variables

| Variable | Description | Required | Example |
|----------|-------------|----------|---------|
| `EMAIL_BACKEND` | Django email backend class | Yes | `django.core.mail.backends.smtp.EmailBackend` |
| `EMAIL_HOST` | SMTP server hostname | Yes | `smtp.gmail.com` |
| `EMAIL_PORT` | SMTP server port | Yes | `587` |
| `EMAIL_USE_TLS` | Enable TLS encryption | Yes | `True` |
| `EMAIL_HOST_USER` | SMTP username/email | Yes | `your-email@example.com` |
| `EMAIL_HOST_PASSWORD` | SMTP password/API key | Yes | `your-password` |
| `DEFAULT_FROM_EMAIL` | Default sender email address | Yes | `noreply@yourdomain.com` |

### Testing Email Configuration

After configuring email settings, test the configuration:

1. Start the application:
```bash
docker-compose up
```

2. Register a new user account through the frontend

3. Check for the verification email:
   - **Development**: Check Docker logs for console output
   - **Production**: Check your email inbox

4. If emails aren't being sent, check the logs:
```bash
docker-compose logs backend | grep -i email
```

### Email Features

The platform sends emails for:

- **Email Verification**: Magic link sent after registration (expires in 24 hours)
- **Password Reset**: Secure password reset links
- **Notifications**: Gameweek reminders, community updates, achievements
- **Feedback Responses**: Admin responses to user feedback

### Troubleshooting

#### Emails not sending

1. Verify SMTP credentials are correct
2. Check if your email provider requires app-specific passwords
3. Ensure firewall allows outbound connections on port 587
4. Check Docker logs: `docker-compose logs backend`

#### Emails going to spam

1. Configure SPF, DKIM, and DMARC records for your domain
2. Use a verified sender email address
3. Consider using a dedicated email service (SendGrid, AWS SES)

#### Rate limiting issues

The platform implements rate limiting for verification emails (3 per hour per email address) to prevent abuse. If you hit the limit during testing:

1. Wait 1 hour for the limit to reset
2. Or manually clear rate limits in Redis:
```bash
docker-compose exec redis redis-cli FLUSHDB
```

## Development

### Running Tests

```bash
# Backend tests
docker-compose run backend pytest

# Frontend tests
docker-compose run frontend npm test
```

### Database Migrations

```bash
# Create migrations
docker-compose run backend python manage.py makemigrations

# Apply migrations
docker-compose run backend python manage.py migrate
```

### Creating a Superuser

```bash
docker-compose run backend python manage.py createsuperuser
```

## Deployment

For production deployment using Ansible, see the [Ansible README](ansible/README.md).

### Email Configuration in Ansible

Email settings are configured in `ansible/group_vars/all.yml`:

```yaml
# Email configuration
email_backend: django.core.mail.backends.smtp.EmailBackend
email_host: smtp-relay.brevo.com
email_port: 587
email_use_tls: true
email_host_user: "{{ vault_email_user }}"
email_host_password: "{{ vault_email_password }}"
default_from_email: "{{ vault_from_email }}"
```

Store sensitive email credentials in `ansible/group_vars/vault.yml`:

```yaml
vault_email_user: your-email@example.com
vault_email_password: your-smtp-password
vault_from_email: noreply@yourdomain.com
```

Encrypt the vault file:

```bash
ansible-vault encrypt ansible/group_vars/vault.yml
```

## License

[Your License Here]
