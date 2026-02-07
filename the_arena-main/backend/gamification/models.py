from django.db import models
from django.core.validators import MinValueValidator, URLValidator
from django.core.exceptions import ValidationError
from django.utils import timezone
from users.models import User
from communities.models import League


class Team(models.Model):
    """
    Model representing a football team.
    Teams belong to a specific league and have a home venue.
    """
    name = models.CharField(max_length=100, unique=True)
    league = models.ForeignKey(
        League,
        on_delete=models.CASCADE,
        related_name='teams'
    )
    home_venue = models.ForeignKey(
        'Venue',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='home_team'
    )
    logo = models.ImageField(
        upload_to='team_logos/',
        null=True,
        blank=True
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'gamification_team'
        ordering = ['name']
        indexes = [
            models.Index(fields=['league', 'name']),
        ]

    def __str__(self):
        return f"{self.name} ({self.league.code})"


class Venue(models.Model):
    """
    Model representing a stadium or venue where matches are played.
    Venues are associated with leagues through their teams.
    """
    name = models.CharField(max_length=200)
    city = models.CharField(max_length=100)
    country = models.CharField(max_length=100)
    capacity = models.IntegerField(
        null=True,
        blank=True,
        validators=[MinValueValidator(0)]
    )
    league = models.ForeignKey(
        League,
        on_delete=models.CASCADE,
        related_name='venues'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'gamification_venue'
        unique_together = ('name', 'league')
        ordering = ['name']
        indexes = [
            models.Index(fields=['league', 'name']),
        ]

    def __str__(self):
        return f"{self.name} ({self.city})"


class GameWeek(models.Model):
    """
    Model representing a game week with games from multiple leagues.
    Can contain any number of games, but only 15 games (3 from each league) 
    can be selected for user predictions. Tracks publication status and completion.
    """
    week_number = models.IntegerField(validators=[MinValueValidator(1)])
    season = models.CharField(max_length=9)  # e.g., "2024-2025"
    start_date = models.DateField()
    end_date = models.DateField()
    prediction_deadline = models.DateTimeField()
    is_published = models.BooleanField(default=False)
    published_at = models.DateTimeField(null=True, blank=True)
    is_completed = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'gamification_gameweek'
        unique_together = ('week_number', 'season')
        ordering = ['-season', '-week_number']
        indexes = [
            models.Index(fields=['season', 'week_number']),
            models.Index(fields=['prediction_deadline']),
            models.Index(fields=['is_published', 'is_completed']),
        ]

    def __str__(self):
        return f"Week {self.week_number} - {self.season}"

    def save(self, *args, **kwargs):
        """Set published_at timestamp when is_published changes to True"""
        if self.is_published and not self.published_at:
            self.published_at = timezone.now()
        super().save(*args, **kwargs)


class Game(models.Model):
    """
    Model representing an individual football match within a game week.
    Stores match details, scores, and results.
    """
    RESULT_CHOICES = [
        ('1', 'Home Win'),
        ('X', 'Draw'),
        ('2', 'Away Win'),
    ]

    game_week = models.ForeignKey(
        GameWeek,
        on_delete=models.CASCADE,
        related_name='games'
    )
    league = models.ForeignKey(
        League,
        on_delete=models.CASCADE,
        related_name='games'
    )
    # ForeignKey fields for team and venue references
    home_team = models.ForeignKey(
        Team,
        on_delete=models.PROTECT,
        related_name='home_games',
        help_text='Home team for this game'
    )
    away_team = models.ForeignKey(
        Team,
        on_delete=models.PROTECT,
        related_name='away_games',
        help_text='Away team for this game'
    )
    venue = models.ForeignKey(
        Venue,
        on_delete=models.PROTECT,
        related_name='games',
        help_text='Venue where this game is played'
    )
    
    kickoff_time = models.DateTimeField()
    home_score = models.IntegerField(
        null=True,
        blank=True,
        validators=[MinValueValidator(0)]
    )
    away_score = models.IntegerField(
        null=True,
        blank=True,
        validators=[MinValueValidator(0)]
    )
    result = models.CharField(
        max_length=1,
        choices=RESULT_CHOICES,
        null=True,
        blank=True
    )
    is_completed = models.BooleanField(default=False)
    is_selected_for_prediction = models.BooleanField(
        default=False,
        help_text='Whether this game is selected for user predictions (max 15 games, 3 per league)'
    )
    external_api_id = models.CharField(max_length=100, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'gamification_game'
        ordering = ['kickoff_time']
        indexes = [
            models.Index(fields=['game_week', 'league']),
            models.Index(fields=['kickoff_time']),
            models.Index(fields=['is_completed']),
        ]

    def __str__(self):
        return f"{self.home_team.name} vs {self.away_team.name} - {self.league.code}"

    def calculate_result(self):
        """Calculate result based on scores (90 minutes + injury time only)"""
        if self.home_score is not None and self.away_score is not None:
            if self.home_score > self.away_score:
                self.result = '1'
            elif self.home_score < self.away_score:
                self.result = '2'
            else:
                self.result = 'X'
            self.is_completed = True


class Prediction(models.Model):
    """
    Model representing a user's prediction for a specific game.
    Tracks predicted result, points earned, and correctness.
    """
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='predictions'
    )
    game = models.ForeignKey(
        Game,
        on_delete=models.CASCADE,
        related_name='predictions'
    )
    predicted_result = models.CharField(
        max_length=1,
        choices=Game.RESULT_CHOICES
    )
    points_earned = models.IntegerField(
        default=0,
        validators=[MinValueValidator(0)]
    )
    is_correct = models.BooleanField(null=True, blank=True)
    submitted_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'gamification_prediction'
        unique_together = ('user', 'game')
        ordering = ['-submitted_at']
        indexes = [
            models.Index(fields=['user', 'game']),
            models.Index(fields=['game', 'is_correct']),
        ]

    def __str__(self):
        return f"{self.user.username} predicts {self.predicted_result} for {self.game}"

    def check_correctness(self):
        """Check if prediction matches actual result and award points"""
        if self.game.result:
            self.is_correct = (self.predicted_result == self.game.result)
            self.points_earned = 3 if self.is_correct else 0
            return self.is_correct
        return None


class GameWeekScore(models.Model):
    """
    Model tracking a user's total score for a specific game week.
    Aggregates points from all 15 predictions in the game week.
    """
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='gameweek_scores'
    )
    game_week = models.ForeignKey(
        GameWeek,
        on_delete=models.CASCADE,
        related_name='user_scores'
    )
    total_points = models.IntegerField(
        default=0,
        validators=[MinValueValidator(0)]
    )
    correct_predictions = models.IntegerField(
        default=0,
        validators=[MinValueValidator(0)]
    )
    calculated_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'gamification_gameweekscore'
        unique_together = ('user', 'game_week')
        ordering = ['-total_points', '-correct_predictions']
        indexes = [
            models.Index(fields=['user', 'game_week']),
            models.Index(fields=['game_week', '-total_points']),
            models.Index(fields=['-total_points']),
        ]

    def __str__(self):
        return f"{self.user.username} - Week {self.game_week.week_number}: {self.total_points} points"


class LeagueScore(models.Model):
    """
    Model tracking a user's cumulative score for a specific league.
    Used for league-specific leaderboards.
    """
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='league_scores'
    )
    league = models.ForeignKey(
        League,
        on_delete=models.CASCADE,
        related_name='user_scores'
    )
    total_points = models.IntegerField(
        default=0,
        validators=[MinValueValidator(0)]
    )
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'gamification_leaguescore'
        unique_together = ('user', 'league')
        ordering = ['-total_points']
        indexes = [
            models.Index(fields=['league', '-total_points']),
            models.Index(fields=['user', 'league']),
        ]

    def __str__(self):
        return f"{self.user.username} - {self.league.code}: {self.total_points} points"


class SeasonalAchievement(models.Model):
    """
    Model representing seasonal achievements for users.
    Tracks game week winners and monthly top 10 rankings.
    """
    ACHIEVEMENT_TYPES = [
        ('gameweek_winner', 'Game Week Winner'),
        ('monthly_top10', 'Monthly Top 10'),
    ]

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='seasonal_achievements'
    )
    achievement_type = models.CharField(
        max_length=20,
        choices=ACHIEVEMENT_TYPES
    )
    game_week = models.ForeignKey(
        GameWeek,
        on_delete=models.CASCADE,
        related_name='achievements',
        null=True,
        blank=True,
        help_text='Associated game week for game week winner achievements'
    )
    month = models.DateField(
        null=True,
        blank=True,
        help_text='Month for monthly top 10 achievements (stored as first day of month)'
    )
    rank = models.IntegerField(
        null=True,
        blank=True,
        validators=[MinValueValidator(1)],
        help_text='Rank for monthly top 10 achievements (1-10)'
    )
    points_earned = models.IntegerField(
        validators=[MinValueValidator(0)],
        help_text='Points earned in the game week or month'
    )
    awarded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'gamification_seasonalachievement'
        ordering = ['-awarded_at']
        indexes = [
            models.Index(fields=['user', 'achievement_type']),
            models.Index(fields=['achievement_type', '-awarded_at']),
            models.Index(fields=['game_week']),
            models.Index(fields=['month']),
            models.Index(fields=['user', '-awarded_at']),
        ]

    def __str__(self):
        if self.achievement_type == 'gameweek_winner':
            return f"{self.user.username} - Game Week {self.game_week.week_number} Winner ({self.points_earned} pts)"
        elif self.achievement_type == 'monthly_top10':
            month_str = self.month.strftime('%B %Y') if self.month else 'Unknown'
            return f"{self.user.username} - Monthly Top 10 #{self.rank} ({month_str})"
        return f"{self.user.username} - {self.get_achievement_type_display()}"

    def get_display_title(self):
        """Returns a formatted title for display purposes"""
        if self.achievement_type == 'gameweek_winner':
            return f"Game Week {self.game_week.week_number} Winner"
        elif self.achievement_type == 'monthly_top10':
            month_str = self.month.strftime('%B %Y') if self.month else 'Unknown'
            return f"Monthly Top 10 - Rank #{self.rank} ({month_str})"
        return self.get_achievement_type_display()

    def get_display_description(self):
        """Returns a formatted description for display purposes"""
        if self.achievement_type == 'gameweek_winner':
            return f"Won game week {self.game_week.week_number} with {self.points_earned} points"
        elif self.achievement_type == 'monthly_top10':
            month_str = self.month.strftime('%B %Y') if self.month else 'Unknown'
            return f"Ranked #{self.rank} in {month_str} with {self.points_earned} points"
        return f"Earned {self.points_earned} points"


class APIConfiguration(models.Model):
    """
    Model for storing external API provider configuration.
    Supports multiple football data API providers with secure credential storage.
    """
    API_PROVIDERS = [
        ('api_football', 'API-Football'),
        ('football_data', 'Football-Data.org'),
    ]

    provider = models.CharField(
        max_length=50,
        choices=API_PROVIDERS,
        unique=True,
        help_text='External API provider name'
    )
    api_key = models.CharField(
        max_length=255,
        help_text='API key for authentication (stored securely)'
    )
    base_url = models.URLField(
        max_length=500,
        validators=[URLValidator()],
        help_text='Base URL for the API endpoint'
    )
    is_active = models.BooleanField(
        default=True,
        help_text='Whether this API provider is currently active'
    )
    rate_limit_per_minute = models.IntegerField(
        default=10,
        validators=[MinValueValidator(1)],
        help_text='Maximum number of API calls allowed per minute'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'gamification_apiconfiguration'
        ordering = ['provider']
        indexes = [
            models.Index(fields=['provider']),
            models.Index(fields=['is_active']),
        ]

    def __str__(self):
        status = "Active" if self.is_active else "Inactive"
        return f"{self.get_provider_display()} - {status}"

    def clean(self):
        """Validate API configuration"""
        super().clean()
        
        # Validate that API key is not empty
        if not self.api_key or not self.api_key.strip():
            raise ValidationError({'api_key': 'API key cannot be empty'})
        
        # Validate that base URL is properly formatted
        if not self.base_url.startswith(('http://', 'https://')):
            raise ValidationError({'base_url': 'Base URL must start with http:// or https://'})
        
        # Validate rate limit is reasonable
        if self.rate_limit_per_minute > 100:
            raise ValidationError({'rate_limit_per_minute': 'Rate limit cannot exceed 100 requests per minute'})

    def save(self, *args, **kwargs):
        """Override save to run validation"""
        self.full_clean()
        super().save(*args, **kwargs)


class MatchResultFetch(models.Model):
    """
    Model for tracking automatic match result fetching from external APIs.
    Records fetch attempts, status, and error information.
    """
    FETCH_STATUS = [
        ('pending', 'Pending'),
        ('fetching', 'Fetching'),
        ('success', 'Success'),
        ('failed', 'Failed'),
        ('manual', 'Manual Entry'),
    ]

    game = models.OneToOneField(
        Game,
        on_delete=models.CASCADE,
        related_name='result_fetch',
        help_text='Associated game for result fetching'
    )
    status = models.CharField(
        max_length=20,
        choices=FETCH_STATUS,
        default='pending',
        help_text='Current status of the fetch operation'
    )
    attempts = models.IntegerField(
        default=0,
        validators=[MinValueValidator(0)],
        help_text='Number of fetch attempts made'
    )
    last_attempt_at = models.DateTimeField(
        null=True,
        blank=True,
        help_text='Timestamp of the last fetch attempt'
    )
    error_message = models.TextField(
        null=True,
        blank=True,
        help_text='Error message from the last failed attempt'
    )
    fetched_at = models.DateTimeField(
        null=True,
        blank=True,
        help_text='Timestamp when result was successfully fetched'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'gamification_matchresultfetch'
        ordering = ['-updated_at']
        indexes = [
            models.Index(fields=['status']),
            models.Index(fields=['game']),
            models.Index(fields=['status', 'attempts']),
            models.Index(fields=['-last_attempt_at']),
        ]

    def __str__(self):
        return f"{self.game} - {self.get_status_display()} ({self.attempts} attempts)"

    def mark_fetching(self):
        """Mark the fetch as in progress"""
        self.status = 'fetching'
        self.last_attempt_at = timezone.now()
        self.attempts += 1
        self.save()

    def mark_success(self):
        """Mark the fetch as successful"""
        self.status = 'success'
        self.fetched_at = timezone.now()
        self.error_message = None
        self.save()

    def mark_failed(self, error_message):
        """Mark the fetch as failed with error message"""
        self.status = 'failed'
        self.error_message = error_message
        self.save()

    def mark_manual(self):
        """Mark the result as manually entered"""
        self.status = 'manual'
        self.fetched_at = timezone.now()
        self.error_message = None
        self.save()

    def can_retry(self, max_attempts=3):
        """Check if fetch can be retried based on attempt count"""
        return self.attempts < max_attempts and self.status in ['pending', 'failed']

    def should_fetch(self):
        """Check if the game is ready for result fetching (2 hours after kickoff)"""
        if self.status in ['success', 'manual']:
            return False
        
        if self.game.is_completed:
            return False
        
        # Check if 2 hours have passed since kickoff
        time_since_kickoff = timezone.now() - self.game.kickoff_time
        return time_since_kickoff.total_seconds() >= 7200  # 2 hours in seconds

    def get_status_display_color(self):
        """Returns a color code for UI display based on status"""
        status_colors = {
            'pending': 'gray',
            'fetching': 'blue',
            'success': 'green',
            'failed': 'red',
            'manual': 'yellow',
        }
        return status_colors.get(self.status, 'gray')


class PredictionAnalytics(models.Model):
    """
    Model for storing calculated prediction analytics for users.
    Tracks accuracy, streaks, records, and performance metrics.
    """
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name='prediction_analytics',
        help_text='User associated with these analytics'
    )
    
    # Overall statistics
    total_predictions = models.IntegerField(
        default=0,
        validators=[MinValueValidator(0)],
        help_text='Total number of predictions made'
    )
    correct_predictions = models.IntegerField(
        default=0,
        validators=[MinValueValidator(0)],
        help_text='Total number of correct predictions'
    )
    accuracy_percentage = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=0.00,
        validators=[MinValueValidator(0)],
        help_text='Overall prediction accuracy percentage'
    )
    
    # League-specific accuracy
    epl_accuracy = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=0.00,
        validators=[MinValueValidator(0)],
        help_text='Accuracy for English Premier League predictions'
    )
    laliga_accuracy = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=0.00,
        validators=[MinValueValidator(0)],
        help_text='Accuracy for La Liga predictions'
    )
    seriea_accuracy = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=0.00,
        validators=[MinValueValidator(0)],
        help_text='Accuracy for Serie A predictions'
    )
    bundesliga_accuracy = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=0.00,
        validators=[MinValueValidator(0)],
        help_text='Accuracy for Bundesliga predictions'
    )
    ligue1_accuracy = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=0.00,
        validators=[MinValueValidator(0)],
        help_text='Accuracy for Ligue 1 predictions'
    )
    
    # Prediction type accuracy
    home_win_accuracy = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=0.00,
        validators=[MinValueValidator(0)],
        help_text='Accuracy for home win (1) predictions'
    )
    draw_accuracy = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=0.00,
        validators=[MinValueValidator(0)],
        help_text='Accuracy for draw (X) predictions'
    )
    away_win_accuracy = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=0.00,
        validators=[MinValueValidator(0)],
        help_text='Accuracy for away win (2) predictions'
    )
    
    # Streaks and records
    longest_correct_streak = models.IntegerField(
        default=0,
        validators=[MinValueValidator(0)],
        help_text='Longest streak of consecutive correct predictions'
    )
    current_streak = models.IntegerField(
        default=0,
        help_text='Current streak of consecutive correct predictions (can be negative for incorrect)'
    )
    highest_gameweek_score = models.IntegerField(
        default=0,
        validators=[MinValueValidator(0)],
        help_text='Highest score achieved in a single game week'
    )
    highest_gameweek = models.ForeignKey(
        GameWeek,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='analytics_records',
        help_text='Game week where highest score was achieved'
    )
    
    # Metadata
    last_calculated = models.DateTimeField(
        auto_now=True,
        help_text='Timestamp of last analytics calculation'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'gamification_predictionanalytics'
        verbose_name = 'Prediction Analytics'
        verbose_name_plural = 'Prediction Analytics'
        indexes = [
            models.Index(fields=['user']),
            models.Index(fields=['-accuracy_percentage']),
            models.Index(fields=['-longest_correct_streak']),
            models.Index(fields=['-highest_gameweek_score']),
        ]

    def __str__(self):
        return f"{self.user.username} - {self.accuracy_percentage}% accuracy ({self.correct_predictions}/{self.total_predictions})"

    def get_league_accuracies(self):
        """Returns a dictionary of league codes to accuracy percentages"""
        return {
            'EPL': float(self.epl_accuracy),
            'LAL': float(self.laliga_accuracy),
            'SA': float(self.seriea_accuracy),
            'BL': float(self.bundesliga_accuracy),
            'L1': float(self.ligue1_accuracy),
        }

    def get_prediction_type_accuracies(self):
        """Returns a dictionary of prediction types to accuracy percentages"""
        return {
            '1': float(self.home_win_accuracy),
            'X': float(self.draw_accuracy),
            '2': float(self.away_win_accuracy),
        }

    def get_best_league(self):
        """Returns the league code with the highest accuracy"""
        accuracies = self.get_league_accuracies()
        if not any(accuracies.values()):
            return None
        return max(accuracies.items(), key=lambda x: x[1])[0]

    def get_worst_league(self):
        """Returns the league code with the lowest accuracy (excluding 0%)"""
        accuracies = self.get_league_accuracies()
        non_zero = {k: v for k, v in accuracies.items() if v > 0}
        if not non_zero:
            return None
        return min(non_zero.items(), key=lambda x: x[1])[0]

    def get_most_common_prediction(self):
        """Returns the most commonly predicted result type"""
        accuracies = self.get_prediction_type_accuracies()
        if not any(accuracies.values()):
            return None
        return max(accuracies.items(), key=lambda x: x[1])[0]


class MiniLeague(models.Model):
    """
    Model representing a user-created private prediction league.
    Users can create leagues with selected games and invite others via unique codes.
    """
    name = models.CharField(
        max_length=50,
        help_text='Name of the mini-league'
    )
    code = models.CharField(
        max_length=8,
        unique=True,
        help_text='Unique 8-character code for joining the league'
    )
    creator = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='created_leagues',
        help_text='User who created this league'
    )
    description = models.TextField(
        max_length=200,
        blank=True,
        help_text='Optional description of the league'
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'gamification_minileague'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['code']),
            models.Index(fields=['creator']),
        ]

    def __str__(self):
        return f"{self.name} ({self.code})"


class MiniLeagueMembership(models.Model):
    """
    Model representing a user's membership in a mini-league.
    Tracks when users join leagues and enforces unique membership.
    """
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='league_memberships',
        help_text='User who is a member of the league'
    )
    league = models.ForeignKey(
        MiniLeague,
        on_delete=models.CASCADE,
        related_name='memberships',
        help_text='Mini-league the user belongs to'
    )
    joined_at = models.DateTimeField(
        auto_now_add=True,
        help_text='Timestamp when user joined the league'
    )

    class Meta:
        db_table = 'gamification_minileaguemembership'
        unique_together = ('user', 'league')
        ordering = ['-joined_at']
        indexes = [
            models.Index(fields=['user', 'league']),
            models.Index(fields=['league', 'joined_at']),
        ]

    def __str__(self):
        return f"{self.user.username} in {self.league.name}"


class MiniLeagueGame(models.Model):
    """
    Model linking specific games to mini-leagues.
    Allows leagues to focus on a subset of games (3-15 games per league).
    """
    league = models.ForeignKey(
        MiniLeague,
        on_delete=models.CASCADE,
        related_name='league_games',
        help_text='Mini-league this game belongs to'
    )
    game = models.ForeignKey(
        Game,
        on_delete=models.CASCADE,
        related_name='mini_leagues',
        help_text='Game included in the mini-league'
    )
    added_at = models.DateTimeField(
        auto_now_add=True,
        help_text='Timestamp when game was added to the league'
    )

    class Meta:
        db_table = 'gamification_minileaguegame'
        unique_together = ('league', 'game')
        ordering = ['game__kickoff_time']
        indexes = [
            models.Index(fields=['league', 'game']),
        ]

    def __str__(self):
        return f"{self.league.name} - {self.game}"


class MiniLeagueGameWeek(models.Model):
    """
    Associates a mini-league with a game week and tracks game selections.
    Enables dynamic per-game-week game selection for mini-leagues.
    """
    mini_league = models.ForeignKey(
        MiniLeague,
        on_delete=models.CASCADE,
        related_name='game_week_selections',
        help_text='Mini-league this selection belongs to'
    )
    game_week = models.ForeignKey(
        GameWeek,
        on_delete=models.CASCADE,
        related_name='mini_league_selections',
        help_text='Game week for which games are selected'
    )
    selected_at = models.DateTimeField(
        auto_now_add=True,
        help_text='Timestamp when games were initially selected'
    )
    modified_at = models.DateTimeField(
        auto_now=True,
        help_text='Timestamp of last modification to selections'
    )
    is_locked = models.BooleanField(
        default=False,
        help_text='True when prediction deadline has passed, preventing further modifications'
    )
    created_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        related_name='mini_league_selections',
        help_text='User (creator) who made the game selections'
    )

    class Meta:
        db_table = 'gamification_minileaguegameweek'
        unique_together = ('mini_league', 'game_week')
        ordering = ['-game_week__week_number']
        indexes = [
            models.Index(fields=['mini_league', 'game_week']),
            models.Index(fields=['game_week']),
            models.Index(fields=['is_locked']),
        ]

    def __str__(self):
        return f"{self.mini_league.name} - Week {self.game_week.week_number}"


class MiniLeagueGameWeekGame(models.Model):
    """
    Links specific games to a mini-league's game week selection.
    Represents the many-to-many relationship between game week selections and games.
    """
    mini_league_game_week = models.ForeignKey(
        MiniLeagueGameWeek,
        on_delete=models.CASCADE,
        related_name='selected_games',
        help_text='Game week selection this game belongs to'
    )
    game = models.ForeignKey(
        Game,
        on_delete=models.CASCADE,
        related_name='mini_league_selections',
        help_text='Game selected for this mini-league game week'
    )
    added_at = models.DateTimeField(
        auto_now_add=True,
        help_text='Timestamp when game was added to the selection'
    )

    class Meta:
        db_table = 'gamification_minileaguegameweekgame'
        unique_together = ('mini_league_game_week', 'game')
        ordering = ['game__kickoff_time']
        indexes = [
            models.Index(fields=['mini_league_game_week', 'game']),
            models.Index(fields=['game']),
        ]

    def __str__(self):
        return f"{self.mini_league_game_week} - {self.game}"


class MiniLeagueMemberScore(models.Model):
    """
    Tracks per-game-week and cumulative scores for mini-league members.
    When game_week is NULL, represents cumulative score across all game weeks.
    """
    mini_league = models.ForeignKey(
        MiniLeague,
        on_delete=models.CASCADE,
        related_name='member_scores',
        help_text='Mini-league this score belongs to'
    )
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='mini_league_scores',
        help_text='User whose score is being tracked'
    )
    game_week = models.ForeignKey(
        GameWeek,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='mini_league_scores',
        help_text='Game week for this score (NULL for cumulative scores)'
    )
    points = models.IntegerField(
        default=0,
        validators=[MinValueValidator(0)],
        help_text='Points earned in this game week or cumulative total'
    )
    correct_predictions = models.IntegerField(
        default=0,
        validators=[MinValueValidator(0)],
        help_text='Number of correct predictions in this game week or cumulative total'
    )
    total_predictions = models.IntegerField(
        default=0,
        validators=[MinValueValidator(0)],
        help_text='Total predictions made in this game week or cumulative total'
    )
    calculated_at = models.DateTimeField(
        auto_now=True,
        help_text='Timestamp when this score was last calculated'
    )

    class Meta:
        db_table = 'gamification_minileaguememberscore'
        unique_together = ('mini_league', 'user', 'game_week')
        ordering = ['-points', '-correct_predictions']
        indexes = [
            models.Index(fields=['mini_league', '-points']),
            models.Index(fields=['mini_league', 'user']),
            models.Index(fields=['user']),
            models.Index(fields=['game_week']),
        ]

    def __str__(self):
        if self.game_week:
            return f"{self.user.username} - {self.mini_league.name} - Week {self.game_week.week_number}: {self.points} pts"
        return f"{self.user.username} - {self.mini_league.name} - Cumulative: {self.points} pts"
