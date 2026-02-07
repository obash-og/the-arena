import pytest
from django.utils import timezone
from datetime import timedelta
from rest_framework.test import APIClient
from rest_framework import status
from users.models import User, Badge
from communities.models import League
from .models import GameWeek, Game, Prediction, GameWeekScore, LeagueScore
from .utils import check_and_award_user_badges


@pytest.fixture
def api_client():
    """Fixture for API client"""
    return APIClient()


@pytest.fixture
def user(db):
    """Fixture for regular user"""
    return User.objects.create_user(
        username='testuser',
        email='test@example.com',
        password='testpass123'
    )


@pytest.fixture
def admin_user(db):
    """Fixture for admin user"""
    return User.objects.create_superuser(
        username='admin',
        email='admin@example.com',
        password='adminpass123'
    )


@pytest.fixture
def leagues(db):
    """Fixture for creating all 5 leagues"""
    leagues_data = [
        ('EPL', 'English Premier League'),
        ('LAL', 'La Liga'),
        ('SA', 'Serie A'),
        ('BL', 'Bundesliga'),
        ('L1', 'Ligue 1'),
    ]
    return [
        League.objects.create(code=code, name=name)
        for code, name in leagues_data
    ]


@pytest.fixture
def badges(db):
    """Fixture for creating all badges"""
    badges_data = [
        ('Bronze Expert', 'bronze', 100),
        ('Silver Expert', 'silver', 500),
        ('Gold Master', 'gold', 1000),
        ('Platinum Oracle', 'platinum', 2500),
    ]
    return [
        Badge.objects.create(
            name=name,
            tier=tier,
            points_required=points,
            description=f'{name} badge'
        )
        for name, tier, points in badges_data
    ]


@pytest.fixture
def game_week(db, leagues):
    """Fixture for creating a game week"""
    now = timezone.now()
    return GameWeek.objects.create(
        week_number=1,
        season='2024-2025',
        start_date=now.date(),
        end_date=(now + timedelta(days=7)).date(),
        prediction_deadline=now + timedelta(hours=72)
    )


@pytest.fixture
def games(db, game_week, leagues):
    """Fixture for creating 15 games (3 per league)"""
    games_list = []
    now = timezone.now()
    
    for i, league in enumerate(leagues):
        for j in range(3):
            game = Game.objects.create(
                game_week=game_week,
                league=league,
                home_team=f'Team {i*3 + j + 1}',
                away_team=f'Team {i*3 + j + 16}',
                kickoff_time=now + timedelta(hours=72 + i*24 + j*2),
                venue=f'Stadium {i*3 + j + 1}'
            )
            games_list.append(game)
    
    return games_list


@pytest.mark.django_db
class TestGameWeekCreation:
    """Tests for game week creation and publication"""

    def test_create_game_week_as_admin(self, api_client, admin_user):
        """Test that admin can create a game week"""
        api_client.force_authenticate(user=admin_user)
        
        now = timezone.now()
        data = {
            'week_number': 1,
            'season': '2024-2025',
            'start_date': now.date().isoformat(),
            'end_date': (now + timedelta(days=7)).date().isoformat(),
            'prediction_deadline': (now + timedelta(hours=72)).isoformat()
        }
        
        response = api_client.post('/api/gameweeks/', data)
        assert response.status_code == status.HTTP_201_CREATED
        assert GameWeek.objects.count() == 1

    def test_create_game_week_as_regular_user_fails(self, api_client, user):
        """Test that regular user cannot create a game week"""
        api_client.force_authenticate(user=user)
        
        now = timezone.now()
        data = {
            'week_number': 1,
            'season': '2024-2025',
            'start_date': now.date().isoformat(),
            'end_date': (now + timedelta(days=7)).date().isoformat(),
            'prediction_deadline': (now + timedelta(hours=72)).isoformat()
        }
        
        response = api_client.post('/api/gameweeks/', data)
        assert response.status_code == status.HTTP_403_FORBIDDEN

    def test_publish_game_week_with_15_games(self, api_client, admin_user, game_week, games):
        """Test publishing a game week with exactly 15 games"""
        api_client.force_authenticate(user=admin_user)
        
        response = api_client.post(f'/api/gameweeks/{game_week.id}/publish/')
        assert response.status_code == status.HTTP_200_OK
        
        game_week.refresh_from_db()
        assert game_week.is_published is True
        assert game_week.published_at is not None

    def test_publish_game_week_without_15_games_fails(self, api_client, admin_user, game_week):
        """Test that publishing fails if game week doesn't have 15 games"""
        api_client.force_authenticate(user=admin_user)
        
        response = api_client.post(f'/api/gameweeks/{game_week.id}/publish/')
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert 'must have exactly 15 games' in response.data['error']

    def test_publish_game_week_validates_48_hour_rule(self, api_client, admin_user, leagues):
        """Test that 48-hour publication rule is enforced"""
        api_client.force_authenticate(user=admin_user)
        
        # Create game week with first match in less than 48 hours
        now = timezone.now()
        game_week = GameWeek.objects.create(
            week_number=1,
            season='2024-2025',
            start_date=now.date(),
            end_date=(now + timedelta(days=7)).date(),
            prediction_deadline=now + timedelta(hours=24)
        )
        
        # Create 15 games with first match in 24 hours
        for i, league in enumerate(leagues):
            for j in range(3):
                Game.objects.create(
                    game_week=game_week,
                    league=league,
                    home_team=f'Team {i*3 + j + 1}',
                    away_team=f'Team {i*3 + j + 16}',
                    kickoff_time=now + timedelta(hours=24 + i*2 + j),
                    venue=f'Stadium {i*3 + j + 1}'
                )
        
        response = api_client.post(f'/api/gameweeks/{game_week.id}/publish/')
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert '48 hours' in response.data['error']


@pytest.mark.django_db
class TestPredictionSubmission:
    """Tests for prediction submission and validation"""

    def test_submit_predictions_successfully(self, api_client, user, game_week, games):
        """Test successful prediction submission"""
        api_client.force_authenticate(user=user)
        
        # Publish game week
        game_week.is_published = True
        game_week.save()
        
        # Prepare predictions data
        predictions_data = [
            {'game_id': str(game.id), 'predicted_result': '1'}
            for game in games
        ]
        
        data = {
            'game_week_id': game_week.id,
            'predictions': predictions_data
        }
        
        response = api_client.post('/api/predictions/submit/', data, format='json')
        assert response.status_code == status.HTTP_201_CREATED
        assert Prediction.objects.filter(user=user).count() == 15

    def test_submit_predictions_requires_all_15(self, api_client, user, game_week, games):
        """Test that all 15 predictions are required"""
        api_client.force_authenticate(user=user)
        
        game_week.is_published = True
        game_week.save()
        
        # Only submit 10 predictions
        predictions_data = [
            {'game_id': str(game.id), 'predicted_result': '1'}
            for game in games[:10]
        ]
        
        data = {
            'game_week_id': game_week.id,
            'predictions': predictions_data
        }
        
        response = api_client.post('/api/predictions/submit/', data, format='json')
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    def test_submit_predictions_after_deadline_fails(self, api_client, user, game_week, games):
        """Test that predictions cannot be submitted after deadline"""
        api_client.force_authenticate(user=user)
        
        # Set deadline in the past
        game_week.is_published = True
        game_week.prediction_deadline = timezone.now() - timedelta(hours=1)
        game_week.save()
        
        predictions_data = [
            {'game_id': str(game.id), 'predicted_result': '1'}
            for game in games
        ]
        
        data = {
            'game_week_id': game_week.id,
            'predictions': predictions_data
        }
        
        response = api_client.post('/api/predictions/submit/', data, format='json')
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert 'deadline' in str(response.data).lower()

    def test_update_prediction_before_deadline(self, api_client, user, game_week, games):
        """Test updating a prediction before deadline"""
        api_client.force_authenticate(user=user)
        
        game_week.is_published = True
        game_week.save()
        
        # Create a prediction
        prediction = Prediction.objects.create(
            user=user,
            game=games[0],
            predicted_result='1'
        )
        
        # Update prediction
        data = {'predicted_result': 'X'}
        response = api_client.put(f'/api/predictions/{prediction.id}/', data)
        
        assert response.status_code == status.HTTP_200_OK
        prediction.refresh_from_db()
        assert prediction.predicted_result == 'X'

    def test_update_prediction_after_deadline_fails(self, api_client, user, game_week, games):
        """Test that predictions cannot be updated after deadline"""
        api_client.force_authenticate(user=user)
        
        game_week.is_published = True
        game_week.prediction_deadline = timezone.now() - timedelta(hours=1)
        game_week.save()
        
        prediction = Prediction.objects.create(
            user=user,
            game=games[0],
            predicted_result='1'
        )
        
        data = {'predicted_result': 'X'}
        response = api_client.put(f'/api/predictions/{prediction.id}/', data)
        
        assert response.status_code == status.HTTP_400_BAD_REQUEST


@pytest.mark.django_db
class TestScoreCalculation:
    """Tests for score calculation logic"""

    def test_correct_prediction_awards_3_points(self, user, game_week, games):
        """Test that correct predictions award 3 points"""
        game = games[0]
        game.home_score = 2
        game.away_score = 1
        game.calculate_result()
        game.save()
        
        prediction = Prediction.objects.create(
            user=user,
            game=game,
            predicted_result='1'
        )
        
        prediction.check_correctness()
        prediction.save()
        
        assert prediction.is_correct is True
        assert prediction.points_earned == 3

    def test_incorrect_prediction_awards_0_points(self, user, game_week, games):
        """Test that incorrect predictions award 0 points"""
        game = games[0]
        game.home_score = 1
        game.away_score = 2
        game.calculate_result()
        game.save()
        
        prediction = Prediction.objects.create(
            user=user,
            game=game,
            predicted_result='1'
        )
        
        prediction.check_correctness()
        prediction.save()
        
        assert prediction.is_correct is False
        assert prediction.points_earned == 0

    def test_game_week_score_calculation(self, user, game_week, games):
        """Test game week score calculation"""
        # Set results for all games
        for i, game in enumerate(games):
            game.home_score = 2
            game.away_score = 1
            game.calculate_result()
            game.save()
            
            # Create predictions (10 correct, 5 incorrect)
            predicted_result = '1' if i < 10 else 'X'
            Prediction.objects.create(
                user=user,
                game=game,
                predicted_result=predicted_result
            )
        
        # Calculate scores
        for prediction in Prediction.objects.filter(user=user):
            prediction.check_correctness()
            prediction.save()
        
        # Create game week score
        total_points = sum(p.points_earned for p in Prediction.objects.filter(user=user))
        correct_count = Prediction.objects.filter(user=user, is_correct=True).count()
        
        GameWeekScore.objects.create(
            user=user,
            game_week=game_week,
            total_points=total_points,
            correct_predictions=correct_count,
            calculated_at=timezone.now()
        )
        
        gw_score = GameWeekScore.objects.get(user=user, game_week=game_week)
        assert gw_score.total_points == 30  # 10 correct * 3 points
        assert gw_score.correct_predictions == 10


@pytest.mark.django_db
class TestBadgeAwarding:
    """Tests for badge awarding logic"""

    def test_award_bronze_badge_at_100_points(self, user, badges):
        """Test that Bronze Expert badge is awarded at 100 points"""
        user.total_cumulative_score = 100
        user.save()
        
        result = check_and_award_user_badges(user)
        
        assert len(result['newly_awarded_badges']) == 1
        assert result['newly_awarded_badges'][0]['tier'] == 'bronze'
        assert result['current_badge'] == 'bronze'

    def test_award_silver_badge_at_500_points(self, user, badges):
        """Test that Silver Expert badge is awarded at 500 points"""
        user.total_cumulative_score = 500
        user.save()
        
        result = check_and_award_user_badges(user)
        
        # Should award both bronze and silver
        assert len(result['newly_awarded_badges']) == 2
        assert result['current_badge'] == 'silver'

    def test_award_gold_badge_at_1000_points(self, user, badges):
        """Test that Gold Master badge is awarded at 1000 points"""
        user.total_cumulative_score = 1000
        user.save()
        
        result = check_and_award_user_badges(user)
        
        # Should award bronze, silver, and gold
        assert len(result['newly_awarded_badges']) == 3
        assert result['current_badge'] == 'gold'

    def test_award_platinum_badge_at_2500_points(self, user, badges):
        """Test that Platinum Oracle badge is awarded at 2500 points"""
        user.total_cumulative_score = 2500
        user.save()
        
        result = check_and_award_user_badges(user)
        
        # Should award all badges
        assert len(result['newly_awarded_badges']) == 4
        assert result['current_badge'] == 'platinum'


@pytest.mark.django_db
class TestLeaderboard:
    """Tests for leaderboard ranking"""

    def test_global_leaderboard_ranking(self, api_client, user, admin_user):
        """Test global leaderboard ranking by total cumulative score"""
        api_client.force_authenticate(user=user)
        
        # Set scores
        user.total_cumulative_score = 100
        user.save()
        
        admin_user.total_cumulative_score = 200
        admin_user.save()
        
        response = api_client.get('/api/leaderboards/global_leaderboard/')
        assert response.status_code == status.HTTP_200_OK
        
        leaderboard = response.data['leaderboard']
        assert len(leaderboard) == 2
        assert leaderboard[0]['user_id'] == admin_user.id
        assert leaderboard[0]['rank'] == 1
        assert leaderboard[1]['user_id'] == user.id
        assert leaderboard[1]['rank'] == 2

    def test_leaderboard_tie_breaking(self, api_client, user, admin_user, game_week):
        """Test leaderboard tie-breaking by recent game week score"""
        api_client.force_authenticate(user=user)
        
        # Set same total score
        user.total_cumulative_score = 100
        user.save()
        
        admin_user.total_cumulative_score = 100
        admin_user.save()
        
        # User has higher recent game week score
        GameWeekScore.objects.create(
            user=user,
            game_week=game_week,
            total_points=30,
            correct_predictions=10
        )
        
        GameWeekScore.objects.create(
            user=admin_user,
            game_week=game_week,
            total_points=20,
            correct_predictions=7
        )
        
        response = api_client.get('/api/leaderboards/global_leaderboard/')
        assert response.status_code == status.HTTP_200_OK
        
        leaderboard = response.data['leaderboard']
        # User should rank higher due to better recent game week score
        assert leaderboard[0]['user_id'] == user.id
