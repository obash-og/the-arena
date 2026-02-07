from django.contrib import admin
from .models import (
    Team, Venue, GameWeek, Game, Prediction, GameWeekScore, LeagueScore,
    SeasonalAchievement, APIConfiguration, MatchResultFetch, PredictionAnalytics,
    MiniLeague, MiniLeagueMembership, MiniLeagueGame,
    MiniLeagueGameWeek, MiniLeagueGameWeekGame, MiniLeagueMemberScore
)


@admin.register(Team)
class TeamAdmin(admin.ModelAdmin):
    """Admin interface for Team model."""
    list_display = ['name', 'league', 'home_venue', 'created_at']
    list_filter = ['league', 'created_at']
    search_fields = ['name', 'league__name', 'league__code']
    readonly_fields = ['created_at', 'updated_at']
    ordering = ['league', 'name']

    fieldsets = (
        ('Team Information', {
            'fields': ('name', 'league', 'logo')
        }),
        ('Venue', {
            'fields': ('home_venue',)
        }),
        ('Metadata', {
            'fields': ('created_at', 'updated_at')
        }),
    )


@admin.register(Venue)
class VenueAdmin(admin.ModelAdmin):
    """Admin interface for Venue model."""
    list_display = ['name', 'city', 'country',
                    'capacity', 'league', 'created_at']
    list_filter = ['league', 'country', 'created_at']
    search_fields = ['name', 'city', 'country', 'league__name']
    readonly_fields = ['created_at', 'updated_at']
    ordering = ['league', 'name']

    fieldsets = (
        ('Venue Information', {
            'fields': ('name', 'league')
        }),
        ('Location', {
            'fields': ('city', 'country', 'capacity')
        }),
        ('Metadata', {
            'fields': ('created_at', 'updated_at')
        }),
    )


@admin.register(GameWeek)
class GameWeekAdmin(admin.ModelAdmin):
    """Admin interface for GameWeek model."""
    list_display = ['week_number', 'season', 'start_date', 'end_date',
                    'prediction_deadline', 'is_published', 'is_completed', 'game_count']
    list_filter = ['season', 'is_published', 'is_completed']
    search_fields = ['week_number', 'season']
    date_hierarchy = 'start_date'
    readonly_fields = ['published_at',
                       'created_at', 'updated_at', 'game_count']
    ordering = ['-season', '-week_number']

    fieldsets = (
        ('Game Week Info', {
            'fields': ('week_number', 'season', 'start_date', 'end_date', 'prediction_deadline')
        }),
        ('Status', {
            'fields': ('is_published', 'published_at', 'is_completed')
        }),
        ('Statistics', {
            'fields': ('game_count', 'created_at', 'updated_at')
        }),
    )

    actions = ['publish_gameweeks', 'mark_as_completed']

    def game_count(self, obj):
        """Display number of games in this game week"""
        return obj.games.count()
    game_count.short_description = 'Games'

    def publish_gameweeks(self, request, queryset):
        """Admin action to publish game weeks"""
        updated = queryset.filter(is_published=False).update(is_published=True)
        self.message_user(request, f"{updated} game weeks published.")
    publish_gameweeks.short_description = "Publish game weeks"

    def mark_as_completed(self, request, queryset):
        """Admin action to mark game weeks as completed"""
        updated = queryset.update(is_completed=True)
        self.message_user(
            request, f"{updated} game weeks marked as completed.")
    mark_as_completed.short_description = "Mark as completed"


@admin.register(Game)
class GameAdmin(admin.ModelAdmin):
    """Admin interface for Game model."""
    list_display = ['match_display', 'league', 'game_week',
                    'kickoff_time', 'score_display', 'result', 'is_completed']
    list_filter = ['league', 'game_week', 'is_completed', 'result']
    search_fields = ['home_team', 'away_team', 'venue']
    date_hierarchy = 'kickoff_time'
    readonly_fields = ['created_at', 'updated_at', 'prediction_count']
    ordering = ['kickoff_time']

    fieldsets = (
        ('Match Details', {
            'fields': ('game_week', 'league', 'home_team', 'away_team', 'kickoff_time', 'venue')
        }),
        ('Results', {
            'fields': ('home_score', 'away_score', 'result', 'is_completed')
        }),
        ('External Data', {
            'fields': ('external_api_id',)
        }),
        ('Statistics', {
            'fields': ('prediction_count', 'created_at', 'updated_at')
        }),
    )

    actions = ['calculate_results', 'mark_as_completed']

    def match_display(self, obj):
        """Display match as 'Home vs Away'"""
        return f"{obj.home_team} vs {obj.away_team}"
    match_display.short_description = 'Match'

    def score_display(self, obj):
        """Display score if available"""
        if obj.home_score is not None and obj.away_score is not None:
            return f"{obj.home_score} - {obj.away_score}"
        return "-"
    score_display.short_description = 'Score'

    def prediction_count(self, obj):
        """Display number of predictions for this game"""
        return obj.predictions.count()
    prediction_count.short_description = 'Predictions'

    def calculate_results(self, request, queryset):
        """Admin action to calculate results based on scores"""
        updated = 0
        for game in queryset:
            if game.home_score is not None and game.away_score is not None:
                game.calculate_result()
                game.save()
                updated += 1
        self.message_user(request, f"Calculated results for {updated} games.")
    calculate_results.short_description = "Calculate results from scores"

    def mark_as_completed(self, request, queryset):
        """Admin action to mark games as completed"""
        updated = queryset.update(is_completed=True)
        self.message_user(request, f"{updated} games marked as completed.")
    mark_as_completed.short_description = "Mark as completed"


@admin.register(Prediction)
class PredictionAdmin(admin.ModelAdmin):
    """Admin interface for Prediction model."""
    list_display = ['user', 'game', 'predicted_result',
                    'points_earned', 'is_correct', 'submitted_at']
    list_filter = ['is_correct', 'predicted_result',
                   'game__league', 'game__game_week']
    search_fields = ['user__username', 'game__home_team', 'game__away_team']
    date_hierarchy = 'submitted_at'
    readonly_fields = ['submitted_at', 'updated_at']
    ordering = ['-submitted_at']

    actions = ['check_correctness']

    def check_correctness(self, request, queryset):
        """Admin action to check prediction correctness and award points"""
        updated = 0
        for prediction in queryset:
            if prediction.check_correctness() is not None:
                prediction.save()
                updated += 1
        self.message_user(
            request, f"Checked correctness for {updated} predictions.")
    check_correctness.short_description = "Check correctness and award points"


@admin.register(GameWeekScore)
class GameWeekScoreAdmin(admin.ModelAdmin):
    """Admin interface for GameWeekScore model."""
    list_display = ['user', 'game_week', 'total_points',
                    'correct_predictions', 'accuracy_percentage', 'calculated_at']
    list_filter = ['game_week']
    search_fields = ['user__username']
    readonly_fields = ['calculated_at']
    ordering = ['-total_points', '-correct_predictions']

    def accuracy_percentage(self, obj):
        """Display prediction accuracy as percentage"""
        if obj.correct_predictions > 0:
            return f"{(obj.correct_predictions / 15) * 100:.1f}%"
        return "0%"
    accuracy_percentage.short_description = 'Accuracy'


@admin.register(LeagueScore)
class LeagueScoreAdmin(admin.ModelAdmin):
    """Admin interface for LeagueScore model."""
    list_display = ['user', 'league', 'total_points', 'updated_at']
    list_filter = ['league']
    search_fields = ['user__username']
    readonly_fields = ['updated_at']
    ordering = ['league', '-total_points']


@admin.register(SeasonalAchievement)
class SeasonalAchievementAdmin(admin.ModelAdmin):
    """Admin interface for SeasonalAchievement model."""
    list_display = ['user', 'achievement_type', 'game_week',
                    'month_display', 'rank', 'points_earned', 'awarded_at']
    list_filter = ['achievement_type', 'game_week', 'month']
    search_fields = ['user__username']
    readonly_fields = ['awarded_at']
    ordering = ['-awarded_at']

    fieldsets = (
        ('User', {
            'fields': ('user',)
        }),
        ('Achievement Details', {
            'fields': ('achievement_type', 'game_week', 'month', 'rank', 'points_earned')
        }),
        ('Metadata', {
            'fields': ('awarded_at',)
        }),
    )

    def month_display(self, obj):
        """Display month in readable format"""
        if obj.month:
            return obj.month.strftime('%B %Y')
        return '-'
    month_display.short_description = 'Month'


@admin.register(APIConfiguration)
class APIConfigurationAdmin(admin.ModelAdmin):
    """Admin interface for APIConfiguration model."""
    list_display = ['provider', 'base_url', 'is_active',
                    'rate_limit_per_minute', 'updated_at']
    list_filter = ['provider', 'is_active']
    search_fields = ['provider', 'base_url']
    readonly_fields = ['created_at', 'updated_at']
    ordering = ['provider']

    fieldsets = (
        ('Provider Information', {
            'fields': ('provider', 'base_url', 'is_active')
        }),
        ('Authentication', {
            'fields': ('api_key',),
            'description': 'API key is stored securely. Be careful when editing.'
        }),
        ('Rate Limiting', {
            'fields': ('rate_limit_per_minute',)
        }),
        ('Metadata', {
            'fields': ('created_at', 'updated_at')
        }),
    )

    actions = ['activate_providers', 'deactivate_providers']

    def activate_providers(self, request, queryset):
        """Admin action to activate API providers"""
        updated = queryset.update(is_active=True)
        self.message_user(request, f"{updated} API providers activated.")
    activate_providers.short_description = "Activate selected providers"

    def deactivate_providers(self, request, queryset):
        """Admin action to deactivate API providers"""
        updated = queryset.update(is_active=False)
        self.message_user(request, f"{updated} API providers deactivated.")
    deactivate_providers.short_description = "Deactivate selected providers"


@admin.register(MatchResultFetch)
class MatchResultFetchAdmin(admin.ModelAdmin):
    """Admin interface for MatchResultFetch model."""
    list_display = ['game', 'status', 'attempts',
                    'last_attempt_at', 'fetched_at', 'has_error']
    list_filter = ['status', 'attempts']
    search_fields = ['game__home_team', 'game__away_team', 'error_message']
    readonly_fields = ['created_at', 'updated_at', 'status_color']
    ordering = ['-updated_at']
    date_hierarchy = 'last_attempt_at'

    fieldsets = (
        ('Game Information', {
            'fields': ('game',)
        }),
        ('Fetch Status', {
            'fields': ('status', 'status_color', 'attempts', 'last_attempt_at', 'fetched_at')
        }),
        ('Error Information', {
            'fields': ('error_message',),
            'classes': ('collapse',)
        }),
        ('Metadata', {
            'fields': ('created_at', 'updated_at')
        }),
    )

    actions = ['retry_failed_fetches', 'mark_as_manual']

    def has_error(self, obj):
        """Display if there's an error message"""
        return bool(obj.error_message)
    has_error.boolean = True
    has_error.short_description = 'Has Error'

    def status_color(self, obj):
        """Display status with color indicator"""
        return obj.get_status_display_color()
    status_color.short_description = 'Status Color'

    def retry_failed_fetches(self, request, queryset):
        """Admin action to reset failed fetches for retry"""
        failed_fetches = queryset.filter(status='failed')
        updated = failed_fetches.update(status='pending', error_message=None)
        self.message_user(
            request, f"{updated} failed fetches reset for retry.")
    retry_failed_fetches.short_description = "Retry failed fetches"

    def mark_as_manual(self, request, queryset):
        """Admin action to mark fetches as manually entered"""
        updated = 0
        for fetch in queryset:
            fetch.mark_manual()
            updated += 1
        self.message_user(
            request, f"{updated} fetches marked as manual entry.")
    mark_as_manual.short_description = "Mark as manual entry"


@admin.register(MiniLeague)
class MiniLeagueAdmin(admin.ModelAdmin):
    """Admin interface for MiniLeague model."""
    list_display = ['name', 'code', 'creator', 'member_count', 'created_at']
    list_filter = ['created_at']
    search_fields = ['name', 'code', 'creator__username']
    readonly_fields = ['code', 'created_at', 'updated_at', 'member_count']
    ordering = ['-created_at']

    fieldsets = (
        ('League Information', {
            'fields': ('name', 'code', 'creator', 'description')
        }),
        ('Statistics', {
            'fields': ('member_count', 'created_at', 'updated_at')
        }),
    )

    def member_count(self, obj):
        """Display number of members in the league"""
        return obj.memberships.count()
    member_count.short_description = 'Members'


@admin.register(MiniLeagueMembership)
class MiniLeagueMembershipAdmin(admin.ModelAdmin):
    """Admin interface for MiniLeagueMembership model."""
    list_display = ['user', 'league', 'joined_at']
    list_filter = ['league', 'joined_at']
    search_fields = ['user__username', 'league__name']
    readonly_fields = ['joined_at']
    ordering = ['-joined_at']


@admin.register(MiniLeagueGame)
class MiniLeagueGameAdmin(admin.ModelAdmin):
    """Admin interface for MiniLeagueGame model."""
    list_display = ['league', 'game', 'added_at']
    list_filter = ['league', 'game__game_week']
    search_fields = ['league__name', 'game__home_team', 'game__away_team']
    readonly_fields = ['added_at']
    ordering = ['-added_at']


@admin.register(MiniLeagueGameWeek)
class MiniLeagueGameWeekAdmin(admin.ModelAdmin):
    """Admin interface for MiniLeagueGameWeek model."""
    list_display = ['mini_league', 'game_week', 'created_by',
                    'selected_games_count', 'is_locked', 'selected_at']
    list_filter = ['is_locked', 'game_week', 'selected_at']
    search_fields = ['mini_league__name',
                     'game_week__week_number', 'created_by__username']
    readonly_fields = ['selected_at', 'modified_at', 'selected_games_count']
    ordering = ['-selected_at']

    fieldsets = (
        ('Selection Information', {
            'fields': ('mini_league', 'game_week', 'created_by')
        }),
        ('Status', {
            'fields': ('is_locked', 'selected_games_count')
        }),
        ('Timestamps', {
            'fields': ('selected_at', 'modified_at')
        }),
    )

    actions = ['lock_selections', 'unlock_selections']

    def selected_games_count(self, obj):
        """Display number of games selected"""
        return obj.selected_games.count()
    selected_games_count.short_description = 'Games Selected'

    def lock_selections(self, request, queryset):
        """Admin action to lock game week selections"""
        updated = queryset.update(is_locked=True)
        self.message_user(request, f"{updated} selections locked.")
    lock_selections.short_description = "Lock selections"

    def unlock_selections(self, request, queryset):
        """Admin action to unlock game week selections"""
        updated = queryset.update(is_locked=False)
        self.message_user(request, f"{updated} selections unlocked.")
    unlock_selections.short_description = "Unlock selections"


@admin.register(MiniLeagueGameWeekGame)
class MiniLeagueGameWeekGameAdmin(admin.ModelAdmin):
    """Admin interface for MiniLeagueGameWeekGame model."""
    list_display = ['mini_league_game_week', 'game', 'added_at']
    list_filter = ['mini_league_game_week__game_week', 'added_at']
    search_fields = ['mini_league_game_week__mini_league__name',
                     'game__home_team', 'game__away_team']
    readonly_fields = ['added_at']
    ordering = ['-added_at']


@admin.register(MiniLeagueMemberScore)
class MiniLeagueMemberScoreAdmin(admin.ModelAdmin):
    """Admin interface for MiniLeagueMemberScore model."""
    list_display = ['user', 'mini_league', 'game_week', 'points',
                    'correct_predictions', 'total_predictions', 'accuracy', 'calculated_at']
    list_filter = ['mini_league', 'game_week', 'calculated_at']
    search_fields = ['user__username', 'mini_league__name']
    readonly_fields = ['calculated_at']
    ordering = ['-points', '-correct_predictions']

    fieldsets = (
        ('Score Information', {
            'fields': ('mini_league', 'user', 'game_week')
        }),
        ('Statistics', {
            'fields': ('points', 'correct_predictions', 'total_predictions')
        }),
        ('Metadata', {
            'fields': ('calculated_at',)
        }),
    )

    def accuracy(self, obj):
        """Display prediction accuracy as percentage"""
        if obj.total_predictions > 0:
            return f"{(obj.correct_predictions / obj.total_predictions) * 100:.1f}%"
        return "0%"
    accuracy.short_description = 'Accuracy'


@admin.register(PredictionAnalytics)
class PredictionAnalyticsAdmin(admin.ModelAdmin):
    """Admin interface for PredictionAnalytics model."""
    list_display = [
        'user',
        'total_predictions',
        'correct_predictions',
        'accuracy_percentage',
        'current_streak',
        'longest_correct_streak',
        'highest_gameweek_score',
        'last_calculated'
    ]
    list_filter = ['last_calculated', 'created_at']
    search_fields = ['user__username', 'user__email']
    readonly_fields = [
        'total_predictions',
        'correct_predictions',
        'accuracy_percentage',
        'epl_accuracy',
        'laliga_accuracy',
        'seriea_accuracy',
        'bundesliga_accuracy',
        'ligue1_accuracy',
        'home_win_accuracy',
        'draw_accuracy',
        'away_win_accuracy',
        'longest_correct_streak',
        'current_streak',
        'highest_gameweek_score',
        'highest_gameweek',
        'last_calculated',
        'created_at'
    ]
    ordering = ['-accuracy_percentage', '-total_predictions']

    fieldsets = (
        ('User', {
            'fields': ('user',)
        }),
        ('Overall Statistics', {
            'fields': (
                'total_predictions',
                'correct_predictions',
                'accuracy_percentage'
            )
        }),
        ('League-Specific Accuracy', {
            'fields': (
                'epl_accuracy',
                'laliga_accuracy',
                'seriea_accuracy',
                'bundesliga_accuracy',
                'ligue1_accuracy'
            ),
            'classes': ('collapse',)
        }),
        ('Prediction Type Accuracy', {
            'fields': (
                'home_win_accuracy',
                'draw_accuracy',
                'away_win_accuracy'
            ),
            'classes': ('collapse',)
        }),
        ('Streaks & Records', {
            'fields': (
                'current_streak',
                'longest_correct_streak',
                'highest_gameweek_score',
                'highest_gameweek'
            )
        }),
        ('Metadata', {
            'fields': ('last_calculated', 'created_at')
        }),
    )

    actions = ['recalculate_analytics']

    def recalculate_analytics(self, request, queryset):
        """Admin action to trigger analytics recalculation"""
        # This would typically call a service or task to recalculate
        self.message_user(
            request,
            f"Analytics recalculation triggered for {queryset.count()} user(s). "
            "Note: Implement the recalculation logic in your service layer."
        )
    recalculate_analytics.short_description = "Recalculate analytics"
