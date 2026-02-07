"""
Management command to create test users and content.
Usage: python manage.py create_test_data --users 10 --posts 50 --communities 20
"""
from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.utils import timezone
from datetime import timedelta
import random

from communities.models import League, Community, CommunityMembership
from content.models import Post, Comment, Hashtag, PostEngagement
from gamification.models import GameWeek, Game, Prediction

User = get_user_model()


class Command(BaseCommand):
    help = 'Create test users, posts, and content for development'

    def add_arguments(self, parser):
        parser.add_argument(
            '--users',
            type=int,
            default=10,
            help='Number of test users to create (default: 10)'
        )
        parser.add_argument(
            '--posts',
            type=int,
            default=50,
            help='Number of test posts to create (default: 50)'
        )
        parser.add_argument(
            '--communities',
            type=int,
            default=20,
            help='Number of test communities to create (default: 20)'
        )

    def handle(self, *args, **options):
        num_users = options['users']
        num_posts = options['posts']
        num_communities = options['communities']

        self.stdout.write(self.style.SUCCESS('Starting test data creation...'))

        # Ensure leagues exist
        if not League.objects.exists():
            self.stdout.write(
                self.style.WARNING(
                    'No leagues found. Run "python manage.py populate_initial_data" first.'
                )
            )
            return

        # Create test users
        users = self.create_test_users(num_users)

        # Create test communities
        communities = self.create_test_communities(num_communities)

        # Create test posts
        posts = self.create_test_posts(num_posts, users, communities)

        # Create test comments
        comments = self.create_test_comments(posts, users)

        # Create test engagements
        engagements = self.create_test_engagements(posts, users)

        # Create test follows
        follows = self.create_test_follows(users)

        self.stdout.write(
            self.style.SUCCESS(
                f'\nTest data creation complete!\n'
                f'Users created: {len(users)}\n'
                f'Communities created: {len(communities)}\n'
                f'Posts created: {len(posts)}\n'
                f'Comments created: {len(comments)}\n'
                f'Engagements created: {len(engagements)}\n'
                f'Follows created: {len(follows)}'
            )
        )

    def create_test_users(self, count):
        """Create test users"""
        self.stdout.write(f'Creating {count} test users...')
        users = []

        for i in range(1, count + 1):
            username = f'testuser{i}'
            email = f'testuser{i}@example.com'

            user, created = User.objects.get_or_create(
                username=username,
                defaults={
                    'email': email,
                    'bio': f'Test user {i} - Football enthusiast',
                    'total_cumulative_score': random.randint(0, 1000),
                    'theme_preference': random.choice(['light', 'dark']),
                }
            )

            if created:
                user.set_password('testpass123')
                user.save()
                users.append(user)
                self.stdout.write(self.style.SUCCESS(f'  ✓ Created user: {username}'))
            else:
                users.append(user)
                self.stdout.write(self.style.WARNING(f'  - User already exists: {username}'))

        return users

    def create_test_communities(self, count):
        """Create test communities"""
        self.stdout.write(f'\nCreating {count} test communities...')
        communities = []
        leagues = list(League.objects.all())

        team_names = [
            'Manchester United', 'Liverpool', 'Chelsea', 'Arsenal', 'Manchester City',
            'Real Madrid', 'Barcelona', 'Atletico Madrid', 'Valencia', 'Sevilla',
            'Juventus', 'AC Milan', 'Inter Milan', 'Roma', 'Napoli',
            'Bayern Munich', 'Borussia Dortmund', 'RB Leipzig', 'Bayer Leverkusen',
            'Paris Saint-Germain', 'Marseille', 'Lyon', 'Monaco', 'Lille',
            'Tottenham', 'Newcastle', 'West Ham', 'Everton', 'Leicester City',
            'Athletic Bilbao', 'Real Sociedad', 'Villarreal', 'Atalanta', 'Lazio',
            'Wolfsburg', 'Eintracht Frankfurt', 'Nice', 'Rennes', 'Lens'
        ]

        for i in range(min(count, len(team_names))):
            team_name = team_names[i]
            league = random.choice(leagues)
            name = f'{team_name} Fans'
            slug = name.lower().replace(' ', '-')

            community, created = Community.objects.get_or_create(
                slug=slug,
                defaults={
                    'name': name,
                    'description': f'Official community for {team_name} supporters',
                    'league': league,
                    'member_count': random.randint(10, 1000),
                }
            )

            if created:
                communities.append(community)
                self.stdout.write(
                    self.style.SUCCESS(f'  ✓ Created community: {name}')
                )
            else:
                communities.append(community)
                self.stdout.write(
                    self.style.WARNING(f'  - Community already exists: {name}')
                )

        return communities

    def create_test_posts(self, count, users, communities):
        """Create test posts"""
        self.stdout.write(f'\nCreating {count} test posts...')
        posts = []
        leagues = list(League.objects.all())

        post_contents = [
            'What a match! Incredible performance today! #Football',
            'Can\'t believe that goal! Pure magic! #Amazing',
            'Great team effort, proud of the boys! #TeamWork',
            'That was a tough loss, but we\'ll come back stronger! #NeverGiveUp',
            'Best game of the season so far! #Epic',
            'The atmosphere at the stadium was electric! #MatchDay',
            'Brilliant tactics from the manager today! #Strategy',
            'Player of the match performance! #MOTM',
            'What a comeback! Never stopped believing! #Comeback',
            'Disappointing result but we move forward! #OnToTheNext',
        ]

        for i in range(count):
            author = random.choice(users)
            community = random.choice(communities) if random.random() > 0.3 else None
            content = random.choice(post_contents)

            post = Post.objects.create(
                author=author,
                community=community,
                post_type='text',
                content=content,
                created_at=timezone.now() - timedelta(days=random.randint(0, 30))
            )

            # Add league tags
            num_tags = random.randint(1, 2)
            post.league_tags.set(random.sample(leagues, num_tags))

            posts.append(post)

        self.stdout.write(self.style.SUCCESS(f'  ✓ Created {len(posts)} posts'))
        return posts

    def create_test_comments(self, posts, users):
        """Create test comments on posts"""
        self.stdout.write('\nCreating test comments...')
        comments = []

        comment_texts = [
            'Great post!',
            'I totally agree!',
            'Couldn\'t have said it better myself',
            'Interesting perspective',
            'Thanks for sharing!',
            'This is exactly what I was thinking',
            'Well said!',
            'Love this!',
            'So true!',
            'Absolutely!',
        ]

        # Create 1-5 comments per post
        for post in posts:
            num_comments = random.randint(1, 5)
            for _ in range(num_comments):
                comment = Comment.objects.create(
                    post=post,
                    author=random.choice(users),
                    content=random.choice(comment_texts),
                    created_at=post.created_at + timedelta(hours=random.randint(1, 24))
                )
                comments.append(comment)

        self.stdout.write(self.style.SUCCESS(f'  ✓ Created {len(comments)} comments'))
        return comments

    def create_test_engagements(self, posts, users):
        """Create test post engagements"""
        self.stdout.write('\nCreating test engagements...')
        engagements = []

        for post in posts:
            # Each post gets random engagements from different users
            num_engagements = random.randint(5, 20)
            engaged_users = random.sample(users, min(num_engagements, len(users)))

            for user in engaged_users:
                engagement_type = random.choice(['upvote', 'downvote', 'like'])
                engagement, created = PostEngagement.objects.get_or_create(
                    user=user,
                    post=post,
                    engagement_type=engagement_type
                )
                if created:
                    engagements.append(engagement)

        self.stdout.write(self.style.SUCCESS(f'  ✓ Created {len(engagements)} engagements'))
        return engagements

    def create_test_follows(self, users):
        """Create test follow relationships"""
        self.stdout.write('\nCreating test follows...')
        follows = []

        for user in users:
            # Each user follows 2-5 other users
            num_follows = random.randint(2, min(5, len(users) - 1))
            potential_follows = [u for u in users if u != user]
            users_to_follow = random.sample(potential_follows, num_follows)

            for followed_user in users_to_follow:
                from users.models import UserFollow
                follow, created = UserFollow.objects.get_or_create(
                    follower=user,
                    followed=followed_user
                )
                if created:
                    follows.append(follow)

        self.stdout.write(self.style.SUCCESS(f'  ✓ Created {len(follows)} follow relationships'))
        return follows
