# The Arena Hive Platform - Backend API

## Overview

The Arena Hive is a football prediction and social platform that combines gamification with community engagement. Users can predict match outcomes, earn badges, join communities, and interact with other football fans.

## Quick Start

### Prerequisites

- Python 3.10+
- PostgreSQL 13+
- Redis (for caching and Celery tasks)
- pip or pipenv

### Installation

1. **Clone the repository:**
```bash
git clone <repository-url>
cd backend
```

2. **Create and activate virtual environment:**
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. **Install dependencies:**
```bash
pip install -r requirements.txt
```

4. **Set up environment variables:**
Create a `.env` file in the backend directory:
```env
DEBUG=True
SECRET_KEY=your-secret-key-here
DATABASE_URL=postgresql://user:password@localhost:5432/thearena
REDIS_URL=redis://localhost:6379/0
ALLOWED_HOSTS=localhost,127.0.0.1
CORS_ALLOWED_ORIGINS=http://localhost:3000
```

5. **Run migrations:**
```bash
python manage.py migrate
```

6. **Create superuser:**
```bash
python manage.py createsuperuser
```

7. **Load initial data (optional):**
```bash
python manage.py populate_initial_data
```

8. **Run development server:**
```bash
python manage.py runserver
```

The API will be available at `http://localhost:8000/api/`

---

## API Documentation

Comprehensive API documentation is available in [API_DOCUMENTATION.md](./API_DOCUMENTATION.md).

### Base URL

```
http://localhost:8000/api/
```

### Authentication

The API uses Token-based authentication. Include the token in the Authorization header:

```
Authorization: Token 9944b09199c62bcf9418ad846dd0e4bbdfc6ee4b
```

### Quick Examples

#### Register a new user:
```bash
curl -X POST http://localhost:8000/api/auth/register/ \
  -H "Content-Type: application/json" \
  -d '{
    "username": "johndoe",
    "email": "john@example.com",
    "password": "SecurePass123!",
    "password_confirm": "SecurePass123!"
  }'
```

#### Login:
```bash
curl -X POST http://localhost:8000/api/auth/login/ \
  -H "Content-Type: application/json" \
  -d '{
    "username": "johndoe",
    "password": "SecurePass123!"
  }'
```

#### Get current user profile:
```bash
curl -X GET http://localhost:8000/api/users/profile/ \
  -H "Authorization: Token your-token-here"
```

#### Create a post:
```bash
curl -X POST http://localhost:8000/api/posts/ \
  -H "Authorization: Token your-token-here" \
  -H "Content-Type: application/json" \
  -d '{
    "post_type": "text",
    "content": "Great match today! #EPL",
    "league_tags": ["EPL"]
  }'
```

#### Submit predictions:
```bash
curl -X POST http://localhost:8000/api/predictions/submit/ \
  -H "Authorization: Token your-token-here" \
  -H "Content-Type: application/json" \
  -d '{
    "game_week": 1,
    "predictions": [
      {"game": 1, "predicted_result": "1"},
      {"game": 2, "predicted_result": "X"},
      ...
    ]
  }'
```

---

## Project Structure

```
backend/
├── config/                 # Django project settings
│   ├── settings.py
│   ├── urls.py
│   └── wsgi.py
├── users/                  # User management app
│   ├── models.py          # User, UserFollow, Badge, UserBadge
│   ├── views.py
│   ├── serializers.py
│   └── admin.py
├── content/                # Content management app
│   ├── models.py          # Post, Comment, Hashtag, PostEngagement, SavedPost
│   ├── views.py
│   ├── serializers.py
│   └── admin.py
├── communities/            # Communities app
│   ├── models.py          # League, Community, CommunityMembership
│   ├── views.py
│   ├── serializers.py
│   └── admin.py
├── gamification/           # Gamification app
│   ├── models.py          # GameWeek, Game, Prediction, GameWeekScore, LeagueScore
│   ├── views.py
│   ├── serializers.py
│   └── admin.py
├── fancam/                 # Fan-cam app
│   ├── models.py          # FanCamContent, FanCamReaction
│   ├── views.py
│   ├── serializers.py
│   └── admin.py
├── feedback/               # Feedback app
│   ├── models.py          # Feedback
│   ├── views.py
│   ├── serializers.py
│   └── admin.py
├── notifications/          # Notifications app
│   ├── models.py          # Notification
│   ├── views.py
│   ├── serializers.py
│   └── admin.py
├── manage.py
├── requirements.txt
└── README.md
```

---

## Email Service

### Brevo Integration

The platform uses [Brevo](https://www.brevo.com) (formerly Sendinblue) as the email service provider via [django-anymail](https://anymail.dev/).

**Email Types:**
- Email verification
- Password reset
- Welcome emails
- Notification emails
- Feedback responses

### Email Metrics and Monitoring

Monitor email sending metrics and Brevo API quota usage:

```bash
# Check current email metrics
docker-compose run backend python manage.py check_email_metrics

# Send test email
docker-compose run backend python manage.py send_test_email your@email.com
```

**Tracked Metrics:**
- Hourly email count (rate limit monitoring)
- Daily email count (quota monitoring)
- Monthly email count (billing/analytics)
- Failed send count
- Rate limit hits

**Quota Limits (Free Tier):**
- 300 emails/day
- ~50 emails/hour (estimated)

**Documentation:**
- [Brevo Metrics Guide](./BREVO_METRICS_GUIDE.md) - Comprehensive monitoring guide
- [Email Debugging Guide](./EMAIL_DEBUGGING_GUIDE.md) - Troubleshooting email issues
- [Brevo Dashboard](https://app.brevo.com/statistics/email) - View detailed metrics

### Configuration

Set up Brevo in your `.env` file:

```env
# Brevo Configuration
BREVO_API_KEY=your-brevo-api-key-here
EMAIL_BACKEND=anymail.backends.brevo.EmailBackend
DEFAULT_FROM_EMAIL=noreply@thearenahive.com
```

See [Brevo Metrics Guide](./BREVO_METRICS_GUIDE.md) for detailed setup and monitoring instructions.

---

## Management Commands

### Populate Initial Data

Create initial leagues and badges:

```bash
python manage.py populate_initial_data
```

This command creates:
- 5 European football leagues (EPL, La Liga, Serie A, Bundesliga, Ligue 1)
- 4 badge tiers (Bronze, Silver, Gold, Platinum)

### Create Test Data

Generate test users, posts, and predictions:

```bash
python manage.py create_test_data
```

Options:
- `--users N`: Create N test users (default: 10)
- `--posts N`: Create N test posts (default: 50)
- `--communities N`: Create N test communities (default: 20)

### Calculate Scores

Manually calculate scores for completed game weeks:

```bash
python manage.py calculate_scores
```

Options:
- `--gameweek ID`: Calculate scores for specific game week
- `--all`: Recalculate all scores

---

## Admin Interface

Access the Django admin interface at `http://localhost:8000/admin/`

### Admin Features

- **User Management:** View and manage users, followers, badges
- **Content Moderation:** Review and moderate posts, comments
- **Community Management:** Create and manage communities
- **Game Week Management:** Create game weeks, add games, publish
- **Prediction Management:** View predictions, check correctness
- **Feedback Management:** Review and respond to user feedback
- **Notification Management:** View and manage notifications

### Admin Actions

- **Feedback:** Mark as in review, resolved, or closed
- **Communities:** Recalculate member counts
- **Game Weeks:** Publish game weeks, mark as completed
- **Games:** Calculate results from scores, mark as completed
- **Predictions:** Check correctness and award points
- **Hashtags:** Recalculate usage counts

---

## Testing

### Run Tests

```bash
# Run all tests
python manage.py test

# Run tests for specific app
python manage.py test users
python manage.py test gamification

# Run with coverage
coverage run --source='.' manage.py test
coverage report
coverage html
```

### Test Data

Use the `create_test_data` management command to generate test data for development and testing.

---

## Database Schema

### Key Models

**Users App:**
- `User`: Extended Django user with profile and gamification fields
- `UserFollow`: Follower/following relationships
- `Badge`: Achievement badges
- `UserBadge`: User badge achievements

**Content App:**
- `Post`: User-generated posts (text, image, video)
- `Comment`: Comments on posts
- `Hashtag`: Hashtags for content discovery
- `PostEngagement`: Upvotes, downvotes, likes
- `SavedPost`: Saved posts

**Communities App:**
- `League`: Football leagues (EPL, La Liga, etc.)
- `Community`: Team/league-specific communities
- `CommunityMembership`: User memberships

**Gamification App:**
- `GameWeek`: Weekly prediction challenges
- `Game`: Individual matches
- `Prediction`: User predictions
- `GameWeekScore`: Weekly scores
- `LeagueScore`: League-specific scores

**Fan-Cam App:**
- `FanCamContent`: User-uploaded match content
- `FanCamReaction`: Reactions to fan-cam content

**Feedback App:**
- `Feedback`: User feedback submissions

**Notifications App:**
- `Notification`: In-app notifications

---

## API Features

### Authentication & Authorization
- Token-based authentication
- User registration and login
- Password reset functionality
- Profile management

### Social Features
- Follow/unfollow users
- Create and share posts (text, image, video)
- Comment on posts
- Upvote, downvote, and like posts
- Save posts for later
- Hashtag-based content discovery

### Community Features
- Join and leave communities
- Community-specific feeds
- League-based filtering
- Trending hashtags by league

### Gamification
- Weekly prediction challenges (15 games)
- Submit and update predictions
- Automatic score calculation
- Global and league-specific leaderboards
- Badge progression system
- User statistics and analytics

### Fan-Cam
- Upload match photos and videos
- React to fan-cam content
- Live fan-cam feed during matches

### Feedback & Support
- Submit feedback (bug reports, feature requests)
- Track feedback status
- Admin responses

### Notifications
- Real-time in-app notifications
- Badge achievements
- New game weeks
- Comments and engagements
- New followers

---

## Performance Optimization

### Caching

Redis is used for caching frequently accessed data:
- User profiles
- Leaderboards
- Trending hashtags
- Community lists

### Database Optimization

- Indexed fields for fast queries
- Select/prefetch related for N+1 query prevention
- Database connection pooling

### File Storage

- Media files stored in `/media/` directory
- Consider using cloud storage (S3, CloudFront) for production

---

## Security

### Best Practices

- Token-based authentication
- CORS configuration for frontend
- CSRF protection enabled
- SQL injection prevention (Django ORM)
- XSS protection
- Rate limiting on API endpoints
- File upload validation and size limits

### Environment Variables

Never commit sensitive data. Use environment variables for:
- `SECRET_KEY`
- `DATABASE_URL`
- `REDIS_URL`
- API keys for external services

---

## Deployment

### Production Checklist

- [ ] Set `DEBUG=False`
- [ ] Configure `ALLOWED_HOSTS`
- [ ] Set up proper database (PostgreSQL)
- [ ] Configure Redis for caching
- [ ] Set up Celery for background tasks
- [ ] Configure static file serving (WhiteNoise or CDN)
- [ ] Set up media file storage (S3 or similar)
- [ ] Configure email backend
- [ ] Set up logging and monitoring
- [ ] Enable HTTPS
- [ ] Configure rate limiting
- [ ] Set up backup strategy

### Recommended Stack

- **Web Server:** Gunicorn + Nginx
- **Database:** PostgreSQL
- **Cache:** Redis
- **Task Queue:** Celery + Redis
- **File Storage:** AWS S3 + CloudFront
- **Monitoring:** Sentry, DataDog, or similar

---

## Troubleshooting

### Common Issues

**Database connection errors:**
```bash
# Check PostgreSQL is running
sudo systemctl status postgresql

# Verify database credentials in .env
```

**Migration errors:**
```bash
# Reset migrations (development only!)
python manage.py migrate --fake-initial

# Or drop database and recreate
dropdb thearena
createdb thearena
python manage.py migrate
```

**Token authentication not working:**
```bash
# Ensure token is included in header
Authorization: Token <your-token>

# Not: Bearer <your-token>
```

**File upload errors:**
```bash
# Check media directory permissions
chmod 755 media/

# Verify MEDIA_ROOT and MEDIA_URL in settings
```

---

## Contributing

1. Create a feature branch
2. Make your changes
3. Write/update tests
4. Run tests and ensure they pass
5. Submit a pull request

---

## License

[Your License Here]

---

## Support

For questions and support:
- Email: support@thearena.com
- Documentation: https://docs.thearena.com
- Issues: GitHub Issues

---

**Version:** 1.0.0  
**Last Updated:** March 10, 2025
