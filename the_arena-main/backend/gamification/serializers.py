from rest_framework import serializers
from .models import (
    GameWeek, Game, Prediction, GameWeekScore, LeagueScore, 
    SeasonalAchievement, APIConfiguration, MatchResultFetch, PredictionAnalytics,
    MiniLeague, MiniLeagueMembership, MiniLeagueGame,
    MiniLeagueGameWeek, MiniLeagueGameWeekGame, MiniLeagueMemberScore,
    Team, Venue
)
from communities.models import League
from users.models import User


class LeagueSerializer(serializers.ModelSerializer):
    """Serializer for League model"""
    class Meta:
        model = League
        fields = ['id', 'code', 'name', 'logo']


class TeamSerializer(serializers.ModelSerializer):
    """Serializer for Team model"""
    league_code = serializers.CharField(source='league.code', read_only=True)
    league_name = serializers.CharField(source='league.name', read_only=True)
    home_venue_name = serializers.CharField(
        source='home_venue.name',
        read_only=True,
        allow_null=True
    )

    class Meta:
        model = Team
        fields = [
            'id', 'name', 'league', 'league_code', 'league_name',
            'home_venue', 'home_venue_name', 'logo'
        ]


class VenueSerializer(serializers.ModelSerializer):
    """Serializer for Venue model"""
    league_code = serializers.CharField(source='league.code', read_only=True)
    league_name = serializers.CharField(source='league.name', read_only=True)
    home_team_name = serializers.SerializerMethodField()

    class Meta:
        model = Venue
        fields = [
            'id', 'name', 'city', 'country', 'capacity',
            'league', 'league_code', 'league_name', 'home_team_name'
        ]

    def get_home_team_name(self, obj):
        """Get the name of the team that uses this as home venue"""
        home_team = obj.home_team.first()
        return home_team.name if home_team else None


class GameSerializer(serializers.ModelSerializer):
    """Serializer for Game model with league and team data"""
    league = LeagueSerializer(read_only=True)
    league_id = serializers.PrimaryKeyRelatedField(
        queryset=League.objects.all(),
        source='league',
        write_only=True
    )
    
    # Read-only nested serializers for detailed team and venue data
    home_team_detail = TeamSerializer(source='home_team', read_only=True)
    away_team_detail = TeamSerializer(source='away_team', read_only=True)
    venue_detail = VenueSerializer(source='venue', read_only=True)
    
    # Write-only fields for creating/updating games with team/venue IDs
    home_team_id = serializers.PrimaryKeyRelatedField(
        queryset=Team.objects.all(),
        source='home_team',
        write_only=True,
        required=False,
        allow_null=True
    )
    away_team_id = serializers.PrimaryKeyRelatedField(
        queryset=Team.objects.all(),
        source='away_team',
        write_only=True,
        required=False,
        allow_null=True
    )
    venue_id = serializers.PrimaryKeyRelatedField(
        queryset=Venue.objects.all(),
        source='venue',
        write_only=True,
        required=False,
        allow_null=True
    )
    
    # Backward compatibility: provide team/venue names as strings
    home_team = serializers.SerializerMethodField()
    away_team = serializers.SerializerMethodField()
    venue = serializers.SerializerMethodField()
    
    fancam_availability = serializers.SerializerMethodField()

    class Meta:
        model = Game
        fields = [
            'id', 'game_week', 'league', 'league_id', 
            # Legacy CharField fields (backward compatibility)
            'home_team', 'away_team', 'venue',
            # New FK-based fields
            'home_team_id', 'away_team_id', 'venue_id',
            'home_team_detail', 'away_team_detail', 'venue_detail',
            'kickoff_time', 'home_score', 'away_score', 'result',
            'is_completed', 'is_selected_for_prediction', 'external_api_id', 
            'fancam_availability', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'result', 'is_completed', 'created_at', 'updated_at']
    
    def get_home_team(self, obj):
        """Return home team name for backward compatibility"""
        return obj.home_team.name if obj.home_team else None
    
    def get_away_team(self, obj):
        """Return away team name for backward compatibility"""
        return obj.away_team.name if obj.away_team else None
    
    def get_venue(self, obj):
        """Return venue name for backward compatibility"""
        return obj.venue.name if obj.venue else None
    
    def validate(self, data):
        """Validate that home and away teams are different"""
        home_team = data.get('home_team')
        away_team = data.get('away_team')
        
        # Only validate if both FK fields are provided
        if home_team and away_team and home_team == away_team:
            raise serializers.ValidationError({
                'away_team_id': 'Away team must be different from home team'
            })
        
        return data
    
    def get_fancam_availability(self, obj):
        """
        Get FanCam availability status for this game.
        
        Returns detailed availability information including:
        - available: Whether FanCam is currently available
        - status: 'upcoming', 'active', or 'closed'
        - window_start: When the availability window opens
        - window_end: When the availability window closes
        - message: User-friendly message about availability
        """
        from fancam.utils import get_availability_status
        return get_availability_status(obj)


class GameWeekSerializer(serializers.ModelSerializer):
    """Serializer for GameWeek model with nested games"""
    games = GameSerializer(many=True, read_only=True)
    games_count = serializers.SerializerMethodField()
    selected_games_count = serializers.SerializerMethodField()
    prediction_deadline = serializers.DateTimeField(required=False, allow_null=True)

    class Meta:
        model = GameWeek
        fields = [
            'id', 'week_number', 'season', 'start_date', 'end_date',
            'prediction_deadline', 'is_published', 'published_at',
            'is_completed', 'games', 'games_count', 'selected_games_count', 
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'published_at', 'created_at', 'updated_at']

    def get_games_count(self, obj):
        """Return the count of all games in this game week"""
        return obj.games.count()
    
    def get_selected_games_count(self, obj):
        """Return the count of games selected for predictions"""
        return obj.games.filter(is_selected_for_prediction=True).count()
    
    def validate(self, data):
        """Set prediction_deadline to end_date if not provided"""
        if 'prediction_deadline' not in data or data['prediction_deadline'] is None:
            # Set a default prediction deadline to end of the end_date
            from django.utils import timezone
            import datetime
            end_date = data.get('end_date')
            if end_date:
                # Set deadline to end of end_date (23:59:59)
                data['prediction_deadline'] = timezone.make_aware(
                    datetime.datetime.combine(end_date, datetime.time(23, 59, 59))
                )
        return data


class PredictionSerializer(serializers.ModelSerializer):
    """Serializer for Prediction model with game details"""
    game = GameSerializer(read_only=True)
    user_username = serializers.CharField(source='user.username', read_only=True)

    class Meta:
        model = Prediction
        fields = [
            'id', 'user', 'user_username', 'game', 'predicted_result',
            'points_earned', 'is_correct', 'submitted_at', 'updated_at'
        ]
        read_only_fields = ['id', 'user', 'points_earned', 'is_correct', 'submitted_at', 'updated_at']


class PredictionSubmitSerializer(serializers.Serializer):
    """Serializer for bulk prediction submission"""
    predictions = serializers.ListField(
        child=serializers.DictField(
            child=serializers.CharField()
        ),
        min_length=3,
        max_length=15
    )
    mini_league_id = serializers.IntegerField(required=False, allow_null=True)

    def validate_predictions(self, value):
        """Validate that all predictions have required fields and valid values"""
        # For mini-leagues, allow 3-15 predictions
        # For regular game weeks, require exactly 15
        mini_league_id = self.initial_data.get('mini_league_id')
        
        if not mini_league_id:
            # Regular game week - require exactly 15
            if len(value) != 15:
                raise serializers.ValidationError("Exactly 15 predictions are required.")
        else:
            # Mini-league - allow 3-15
            if not (3 <= len(value) <= 15):
                raise serializers.ValidationError("Between 3 and 15 predictions are required for mini-leagues.")

        valid_results = ['1', 'X', '2']
        game_ids = []

        for prediction in value:
            # Check required fields
            if 'game_id' not in prediction or 'predicted_result' not in prediction:
                raise serializers.ValidationError(
                    "Each prediction must have 'game_id' and 'predicted_result' fields."
                )

            # Validate predicted_result
            if prediction['predicted_result'] not in valid_results:
                raise serializers.ValidationError(
                    f"Invalid predicted_result: {prediction['predicted_result']}. Must be '1', 'X', or '2'."
                )

            # Check for duplicate game_ids
            game_id = prediction['game_id']
            if game_id in game_ids:
                raise serializers.ValidationError(f"Duplicate game_id: {game_id}")
            game_ids.append(game_id)

        return value

    def validate(self, data):
        """Additional validation for deadline and game week"""
        from gamification.models import MiniLeague, MiniLeagueGameWeek, MiniLeagueGameWeekGame, MiniLeagueMembership
        
        request = self.context.get('request')
        game_week_id = self.context.get('game_week_id')
        mini_league_id = data.get('mini_league_id')

        if not game_week_id:
            raise serializers.ValidationError({
                'game_week_id': 'Game week ID is required.',
                'error_code': 'MISSING_GAME_WEEK_ID'
            })

        try:
            game_week = GameWeek.objects.get(id=game_week_id, is_published=True)
        except GameWeek.DoesNotExist:
            raise serializers.ValidationError({
                'game_week_id': 'Game week not found or not published.',
                'error_code': 'GAME_WEEK_NOT_FOUND'
            })

        # Check deadline with detailed error message
        from django.utils import timezone
        now = timezone.now()
        if now > game_week.prediction_deadline:
            time_passed = now - game_week.prediction_deadline
            hours_passed = int(time_passed.total_seconds() / 3600)
            minutes_passed = int((time_passed.total_seconds() % 3600) / 60)
            
            raise serializers.ValidationError({
                'deadline': f'Prediction deadline has passed. Deadline was {game_week.prediction_deadline.strftime("%Y-%m-%d %H:%M %Z")}.',
                'error_code': 'DEADLINE_PASSED',
                'deadline_time': game_week.prediction_deadline,
                'current_time': now,
                'time_passed': f'{hours_passed} hours and {minutes_passed} minutes ago'
            })

        game_ids = [pred['game_id'] for pred in data['predictions']]
        
        # Handle mini-league predictions
        if mini_league_id:
            try:
                mini_league = MiniLeague.objects.get(id=mini_league_id)
            except MiniLeague.DoesNotExist:
                raise serializers.ValidationError({
                    'mini_league_id': 'Mini-league not found.',
                    'error_code': 'MINI_LEAGUE_NOT_FOUND'
                })
            
            # Check if user is a member
            if not MiniLeagueMembership.objects.filter(user=request.user, league=mini_league).exists():
                raise serializers.ValidationError({
                    'mini_league_id': 'You are not a member of this mini-league.',
                    'error_code': 'NOT_MEMBER'
                })
            
            # Check if creator has selected games for this game week
            try:
                game_week_selection = MiniLeagueGameWeek.objects.get(
                    mini_league=mini_league,
                    game_week=game_week
                )
            except MiniLeagueGameWeek.DoesNotExist:
                raise serializers.ValidationError({
                    'mini_league_id': 'The league creator has not selected games for this game week yet.',
                    'error_code': 'GAMES_NOT_SELECTED',
                    'message': 'Please wait for the league creator to select games for this game week.'
                })
            
            # Get selected games for this mini-league game week
            selected_game_ids = list(
                MiniLeagueGameWeekGame.objects.filter(
                    mini_league_game_week=game_week_selection
                ).values_list('game_id', flat=True)
            )
            
            if not selected_game_ids:
                raise serializers.ValidationError({
                    'mini_league_id': 'No games have been selected for this game week in this mini-league.',
                    'error_code': 'NO_GAMES_SELECTED'
                })
            
            # Verify all predicted games are in the selected games
            invalid_game_ids = [gid for gid in game_ids if int(gid) not in selected_game_ids]
            if invalid_game_ids:
                raise serializers.ValidationError({
                    'predictions': f'Some games are not selected for this mini-league game week: {invalid_game_ids}',
                    'error_code': 'INVALID_GAMES_FOR_MINI_LEAGUE',
                    'invalid_game_ids': invalid_game_ids,
                    'selected_game_ids': selected_game_ids
                })
            
            # Verify prediction count matches selected games count
            if len(game_ids) != len(selected_game_ids):
                raise serializers.ValidationError({
                    'predictions': f'You must predict all {len(selected_game_ids)} selected games.',
                    'error_code': 'INCOMPLETE_PREDICTIONS',
                    'expected': len(selected_game_ids),
                    'provided': len(game_ids)
                })
            
            # Fetch games
            games = Game.objects.filter(id__in=game_ids, game_week=game_week)
            
            if games.count() != len(game_ids):
                raise serializers.ValidationError({
                    'predictions': 'Some games are invalid or do not belong to this game week.',
                    'error_code': 'INVALID_GAMES'
                })
            
            data['mini_league'] = mini_league
            data['game_week_selection'] = game_week_selection
        else:
            # Regular game week predictions - existing validation
            # Verify all games belong to this game week and are selected for predictions
            games = Game.objects.filter(
                id__in=game_ids, 
                game_week=game_week,
                is_selected_for_prediction=True
            )
            
            if games.count() != 15:
                missing_count = 15 - games.count()
                raise serializers.ValidationError({
                    'predictions': f'All 15 games must belong to the specified game week and be selected for predictions. {missing_count} game(s) are invalid.',
                    'error_code': 'INVALID_GAMES',
                    'expected': 15,
                    'found': games.count()
                })

            # Check league distribution (3 games per league)
            league_counts = {}
            for game in games:
                league_code = game.league.code
                league_counts[league_code] = league_counts.get(league_code, 0) + 1

            if len(league_counts) != 5 or any(count != 3 for count in league_counts.values()):
                raise serializers.ValidationError({
                    'predictions': 'Game week must have exactly 3 games from each of the 5 leagues selected for predictions.',
                    'error_code': 'INVALID_LEAGUE_DISTRIBUTION',
                    'league_distribution': league_counts
                })

        data['game_week'] = game_week
        data['games'] = games
        return data


class GameWeekScoreSerializer(serializers.ModelSerializer):
    """Serializer for GameWeekScore model"""
    user_username = serializers.CharField(source='user.username', read_only=True)
    game_week_info = serializers.SerializerMethodField()

    class Meta:
        model = GameWeekScore
        fields = [
            'id', 'user', 'user_username', 'game_week', 'game_week_info',
            'total_points', 'correct_predictions', 'calculated_at'
        ]
        read_only_fields = ['id', 'calculated_at']

    def get_game_week_info(self, obj):
        """Return basic game week information"""
        return {
            'week_number': obj.game_week.week_number,
            'season': obj.game_week.season
        }


class LeaderboardSerializer(serializers.Serializer):
    """Serializer for user rankings on leaderboards"""
    rank = serializers.IntegerField()
    user_id = serializers.IntegerField()
    username = serializers.CharField()
    profile_picture = serializers.ImageField()
    current_badge = serializers.CharField()
    total_points = serializers.IntegerField()
    recent_gameweek_score = serializers.IntegerField(required=False)

    class Meta:
        fields = [
            'rank', 'user_id', 'username', 'profile_picture',
            'current_badge', 'total_points', 'recent_gameweek_score'
        ]


class UserBasicSerializer(serializers.ModelSerializer):
    """Basic serializer for user information in nested contexts"""
    profile_picture = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'username', 'profile_picture', 'current_badge']

    def get_profile_picture(self, obj):
        """Return profile picture URL or None"""
        if obj.profile_picture:
            return obj.profile_picture.url
        return None


class GameWeekBasicSerializer(serializers.ModelSerializer):
    """Basic serializer for game week information in nested contexts"""
    class Meta:
        model = GameWeek
        fields = ['id', 'week_number', 'season', 'start_date', 'end_date']


class SeasonalAchievementSerializer(serializers.ModelSerializer):
    """
    Serializer for SeasonalAchievement model.
    Includes nested user and game week information.
    """
    user = UserBasicSerializer(read_only=True)
    game_week = GameWeekBasicSerializer(read_only=True)
    achievement_type_display = serializers.CharField(
        source='get_achievement_type_display',
        read_only=True
    )
    display_title = serializers.CharField(
        source='get_display_title',
        read_only=True
    )
    display_description = serializers.CharField(
        source='get_display_description',
        read_only=True
    )
    month_display = serializers.SerializerMethodField()

    class Meta:
        model = SeasonalAchievement
        fields = [
            'id', 'user', 'achievement_type', 'achievement_type_display',
            'game_week', 'month', 'month_display', 'rank', 'points_earned',
            'awarded_at', 'display_title', 'display_description'
        ]
        read_only_fields = ['id', 'awarded_at']

    def get_month_display(self, obj):
        """Return formatted month string for monthly achievements"""
        if obj.month:
            return obj.month.strftime('%B %Y')
        return None


class APIConfigurationSerializer(serializers.ModelSerializer):
    """
    Serializer for APIConfiguration model.
    Used for admin management of external API providers.
    """
    provider_display = serializers.CharField(
        source='get_provider_display',
        read_only=True
    )

    class Meta:
        model = APIConfiguration
        fields = [
            'id', 'provider', 'provider_display', 'api_key', 'base_url',
            'is_active', 'rate_limit_per_minute', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
        extra_kwargs = {
            'api_key': {'write_only': True}  # Don't expose API key in responses
        }

    def validate_api_key(self, value):
        """Validate that API key is not empty"""
        if not value or not value.strip():
            raise serializers.ValidationError("API key cannot be empty")
        return value.strip()

    def validate_base_url(self, value):
        """Validate that base URL is properly formatted"""
        if not value.startswith(('http://', 'https://')):
            raise serializers.ValidationError("Base URL must start with http:// or https://")
        return value.rstrip('/')

    def validate_rate_limit_per_minute(self, value):
        """Validate rate limit is reasonable"""
        if value < 1:
            raise serializers.ValidationError("Rate limit must be at least 1 request per minute")
        if value > 100:
            raise serializers.ValidationError("Rate limit cannot exceed 100 requests per minute")
        return value


class MatchResultFetchSerializer(serializers.ModelSerializer):
    """
    Serializer for MatchResultFetch model.
    Provides fetch status and details for games.
    """
    game = GameSerializer(read_only=True)
    status_display = serializers.CharField(
        source='get_status_display',
        read_only=True
    )
    status_color = serializers.CharField(
        source='get_status_display_color',
        read_only=True
    )
    can_retry = serializers.SerializerMethodField()
    should_fetch = serializers.SerializerMethodField()

    class Meta:
        model = MatchResultFetch
        fields = [
            'id', 'game', 'status', 'status_display', 'status_color',
            'attempts', 'last_attempt_at', 'error_message', 'fetched_at',
            'can_retry', 'should_fetch', 'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'attempts', 'last_attempt_at', 'error_message',
            'fetched_at', 'created_at', 'updated_at'
        ]

    def get_can_retry(self, obj):
        """Check if fetch can be retried"""
        return obj.can_retry(max_attempts=3)

    def get_should_fetch(self, obj):
        """Check if game is ready for fetching"""
        return obj.should_fetch()


class ManualResultEntrySerializer(serializers.Serializer):
    """
    Serializer for manual result entry by admins.
    Validates score inputs and updates game.
    """
    home_score = serializers.IntegerField(min_value=0)
    away_score = serializers.IntegerField(min_value=0)

    def validate(self, data):
        """Additional validation"""
        if data['home_score'] < 0 or data['away_score'] < 0:
            raise serializers.ValidationError("Scores cannot be negative")
        return data


class PredictionAnalyticsSerializer(serializers.ModelSerializer):
    """
    Serializer for PredictionAnalytics model.
    Includes all analytics fields and nested data for best game week.
    """
    user = UserBasicSerializer(read_only=True)
    best_game_week = serializers.SerializerMethodField()
    league_accuracies = serializers.SerializerMethodField()
    prediction_type_accuracies = serializers.SerializerMethodField()
    best_league = serializers.SerializerMethodField()
    worst_league = serializers.SerializerMethodField()
    most_common_prediction = serializers.SerializerMethodField()

    class Meta:
        model = PredictionAnalytics
        fields = [
            'id', 'user', 'total_predictions', 'correct_predictions',
            'accuracy_percentage', 'epl_accuracy', 'laliga_accuracy',
            'seriea_accuracy', 'bundesliga_accuracy', 'ligue1_accuracy',
            'home_win_accuracy', 'draw_accuracy', 'away_win_accuracy',
            'longest_correct_streak', 'current_streak', 'highest_gameweek_score',
            'highest_gameweek', 'best_game_week', 'league_accuracies',
            'prediction_type_accuracies', 'best_league', 'worst_league',
            'most_common_prediction', 'last_calculated', 'created_at'
        ]
        read_only_fields = ['id', 'last_calculated', 'created_at']

    def get_best_game_week(self, obj):
        """Return nested data for the game week with highest score"""
        if obj.highest_gameweek:
            return {
                'id': obj.highest_gameweek.id,
                'week_number': obj.highest_gameweek.week_number,
                'season': obj.highest_gameweek.season,
                'score': obj.highest_gameweek_score
            }
        return None

    def get_league_accuracies(self, obj):
        """Return dictionary of league codes to accuracy percentages"""
        return obj.get_league_accuracies()

    def get_prediction_type_accuracies(self, obj):
        """Return dictionary of prediction types to accuracy percentages"""
        return obj.get_prediction_type_accuracies()

    def get_best_league(self, obj):
        """Return the league code with highest accuracy"""
        return obj.get_best_league()

    def get_worst_league(self, obj):
        """Return the league code with lowest accuracy (excluding 0%)"""
        return obj.get_worst_league()

    def get_most_common_prediction(self, obj):
        """Return the most commonly predicted result type"""
        return obj.get_most_common_prediction()


class MiniLeagueSerializer(serializers.ModelSerializer):
    """
    Serializer for MiniLeague model.
    Handles league creation with game selection and provides computed fields.
    """
    creator = UserBasicSerializer(read_only=True)
    member_count = serializers.SerializerMethodField()
    game_count = serializers.SerializerMethodField()
    is_creator = serializers.SerializerMethodField()
    user_rank = serializers.SerializerMethodField()
    selected_games = serializers.PrimaryKeyRelatedField(
        many=True,
        queryset=Game.objects.all(),
        write_only=True,
        required=True,
        help_text='List of game IDs to include in the league (3-15 games)'
    )

    class Meta:
        model = MiniLeague
        fields = [
            'id', 'name', 'code', 'description', 'creator',
            'member_count', 'game_count', 'is_creator', 'user_rank',
            'selected_games', 'created_at'
        ]
        read_only_fields = ['id', 'code', 'creator', 'created_at']
        extra_kwargs = {
            'name': {
                'required': True,
                'allow_blank': False,
                'error_messages': {
                    'required': 'League name is required',
                    'blank': 'League name cannot be blank'
                }
            },
            'description': {
                'required': False,
                'allow_blank': True
            }
        }

    def validate_name(self, value):
        """Validate league name length and content"""
        # Strip whitespace
        value = value.strip()
        
        if not value:
            raise serializers.ValidationError({
                'error': 'League name is required',
                'error_code': 'NAME_REQUIRED'
            })
        
        if len(value) < 3:
            raise serializers.ValidationError({
                'error': 'League name must be at least 3 characters',
                'error_code': 'NAME_TOO_SHORT',
                'min_length': 3,
                'current_length': len(value)
            })
        
        if len(value) > 50:
            raise serializers.ValidationError({
                'error': 'League name cannot exceed 50 characters',
                'error_code': 'NAME_TOO_LONG',
                'max_length': 50,
                'current_length': len(value)
            })
        
        return value
    
    def validate_description(self, value):
        """Validate league description length"""
        if value and len(value) > 200:
            raise serializers.ValidationError({
                'error': 'Description cannot exceed 200 characters',
                'error_code': 'DESCRIPTION_TOO_LONG',
                'max_length': 200,
                'current_length': len(value)
            })
        return value

    def validate_selected_games(self, value):
        """Validate game selection (minimum 3, maximum 15 games)"""
        if len(value) < 3:
            raise serializers.ValidationError({
                'error': 'Select at least 3 games',
                'error_code': 'INSUFFICIENT_GAMES',
                'min_games': 3,
                'selected': len(value)
            })
        
        if len(value) > 15:
            raise serializers.ValidationError({
                'error': 'Select at most 15 games',
                'error_code': 'TOO_MANY_GAMES',
                'max_games': 15,
                'selected': len(value)
            })
        
        # Validate all games are from published game weeks
        from .models import Game
        game_ids = [g.id for g in value]
        games = Game.objects.filter(id__in=game_ids).select_related('game_week')
        
        unpublished_games = []
        for game in games:
            if not game.game_week.is_published:
                unpublished_games.append({
                    'game_id': game.id,
                    'home_team': game.home_team.name,
                    'away_team': game.away_team.name
                })
        
        if unpublished_games:
            raise serializers.ValidationError({
                'error': 'All selected games must be from published game weeks',
                'error_code': 'UNPUBLISHED_GAMES',
                'unpublished_games': unpublished_games
            })
        
        return value

    def get_member_count(self, obj):
        """Return the number of members in the league"""
        return obj.memberships.count()

    def get_game_count(self, obj):
        """Return the number of games in the league"""
        return obj.league_games.count()

    def get_is_creator(self, obj):
        """Check if the current user is the league creator"""
        request = self.context.get('request')
        return request.user == obj.creator if request and request.user.is_authenticated else False

    def get_user_rank(self, obj):
        """Calculate user's rank in this league"""
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return None
        
        # Import here to avoid circular imports
        from .utils import calculate_user_rank_in_league
        return calculate_user_rank_in_league(obj, request.user)
    
    def validate(self, data):
        """
        Perform cross-field validation.
        Ensure all data is valid before creating the league.
        """
        # Ensure code uniqueness (will be generated in perform_create)
        # This is handled by the unique constraint on the model
        
        # Additional validation can be added here if needed
        return data


class MiniLeagueDetailSerializer(MiniLeagueSerializer):
    """
    Extended serializer for MiniLeague with full game details.
    Used for detailed league views.
    """
    games = serializers.SerializerMethodField()

    class Meta(MiniLeagueSerializer.Meta):
        fields = MiniLeagueSerializer.Meta.fields + ['games']

    def get_games(self, obj):
        """Get all games associated with this league with full details"""
        league_games = obj.league_games.select_related(
            'game',
            'game__league',
            'game__game_week'
        ).all()
        return GameSerializer([lg.game for lg in league_games], many=True).data


class MiniLeagueLeaderboardSerializer(serializers.Serializer):
    """
    Serializer for mini-league leaderboard entries.
    Displays user rankings based on predictions for league's selected games.
    """
    user = UserBasicSerializer()
    rank = serializers.IntegerField()
    total_points = serializers.IntegerField()
    correct_predictions = serializers.IntegerField()
    total_predictions = serializers.IntegerField()
    accuracy = serializers.FloatField()

    class Meta:
        fields = [
            'user', 'rank', 'total_points', 'correct_predictions',
            'total_predictions', 'accuracy'
        ]


class MiniLeagueCumulativeLeaderboardSerializer(serializers.Serializer):
    """
    Serializer for mini-league cumulative leaderboard entries.
    Displays user rankings based on cumulative scores across all game weeks.
    """
    user = UserBasicSerializer()
    rank = serializers.IntegerField()
    cumulative_points = serializers.IntegerField()
    total_correct_predictions = serializers.IntegerField()
    total_predictions = serializers.IntegerField()
    accuracy = serializers.FloatField()
    game_weeks_participated = serializers.IntegerField()

    class Meta:
        fields = [
            'user', 'rank', 'cumulative_points', 'total_correct_predictions',
            'total_predictions', 'accuracy', 'game_weeks_participated'
        ]


class MiniLeagueStatsSerializer(serializers.Serializer):
    """
    Serializer for mini-league statistics.
    Provides aggregate data about league activity and performance.
    """
    total_members = serializers.IntegerField()
    total_predictions = serializers.IntegerField()
    average_accuracy = serializers.FloatField()
    most_active_user = UserBasicSerializer(allow_null=True)
    created_at = serializers.DateTimeField()

    class Meta:
        fields = [
            'total_members', 'total_predictions', 'average_accuracy',
            'most_active_user', 'created_at'
        ]


class MiniLeagueGameWeekGameSerializer(serializers.ModelSerializer):
    """
    Serializer for MiniLeagueGameWeekGame model.
    Represents a game selected for a mini-league's game week.
    """
    game = GameSerializer(read_only=True)
    
    class Meta:
        model = MiniLeagueGameWeekGame
        fields = ['id', 'game', 'added_at']
        read_only_fields = ['id', 'added_at']


class MiniLeagueGameWeekSerializer(serializers.ModelSerializer):
    """
    Serializer for MiniLeagueGameWeek model.
    Handles game week selections for mini-leagues.
    """
    game_week = GameWeekBasicSerializer(read_only=True)
    selected_games = MiniLeagueGameWeekGameSerializer(many=True, read_only=True)
    selected_count = serializers.SerializerMethodField()
    created_by = UserBasicSerializer(read_only=True)
    
    class Meta:
        model = MiniLeagueGameWeek
        fields = [
            'id', 'mini_league', 'game_week', 'selected_at', 'modified_at',
            'is_locked', 'created_by', 'selected_games', 'selected_count'
        ]
        read_only_fields = ['id', 'selected_at', 'modified_at', 'is_locked']
    
    def get_selected_count(self, obj):
        """Return the count of selected games"""
        return obj.selected_games.count()


class GameSelectionSerializer(serializers.Serializer):
    """
    Serializer for game selection submission.
    Validates game IDs and selection count.
    """
    game_ids = serializers.ListField(
        child=serializers.IntegerField(),
        min_length=3,
        max_length=15,
        help_text='List of game IDs to select (3-15 games)'
    )
    
    def validate_game_ids(self, value):
        """Validate that game IDs are unique"""
        if len(value) != len(set(value)):
            raise serializers.ValidationError({
                'error': 'Duplicate game IDs are not allowed',
                'error_code': 'DUPLICATE_GAME_IDS'
            })
        return value
    
    def validate(self, data):
        """
        Validate game selection against requirements.
        - All games must exist
        - All games must belong to the specified game week
        - All games must be marked as selected for prediction
        - Game week must be published
        - Deadline must not have passed
        """
        from .models import Game, GameWeek
        from django.utils import timezone
        
        game_ids = data['game_ids']
        game_week_id = self.context.get('game_week_id')
        mini_league_id = self.context.get('mini_league_id')
        
        if not game_week_id:
            raise serializers.ValidationError({
                'error': 'Game week ID is required',
                'error_code': 'MISSING_GAME_WEEK_ID'
            })
        
        # Verify game week exists and is published
        try:
            game_week = GameWeek.objects.get(id=game_week_id)
        except GameWeek.DoesNotExist:
            raise serializers.ValidationError({
                'error': 'Game week not found',
                'error_code': 'GAME_WEEK_NOT_FOUND'
            })
        
        if not game_week.is_published:
            raise serializers.ValidationError({
                'error': 'Game week is not published',
                'error_code': 'GAME_WEEK_NOT_PUBLISHED'
            })
        
        # Check deadline
        now = timezone.now()
        if now > game_week.prediction_deadline:
            raise serializers.ValidationError({
                'error': 'Prediction deadline has passed',
                'error_code': 'DEADLINE_PASSED',
                'deadline': game_week.prediction_deadline,
                'current_time': now
            })
        
        # Verify all games exist and belong to game week
        games = Game.objects.filter(
            id__in=game_ids,
            game_week=game_week,
            is_selected_for_prediction=True
        ).select_related('league')
        
        if games.count() != len(game_ids):
            found_ids = set(games.values_list('id', flat=True))
            missing_ids = set(game_ids) - found_ids
            raise serializers.ValidationError({
                'error': 'Some games are invalid or not selected for prediction',
                'error_code': 'INVALID_GAMES',
                'missing_game_ids': list(missing_ids)
            })
        
        data['game_week'] = game_week
        data['games'] = games
        return data


class MiniLeagueGameWeekDetailSerializer(serializers.Serializer):
    """
    Serializer for detailed game week selection view.
    Includes game week info, selection status, and games.
    """
    game_week = GameWeekBasicSerializer()
    has_selection = serializers.BooleanField()
    selected_games = GameSerializer(many=True, required=False)
    is_locked = serializers.BooleanField()
    selected_at = serializers.DateTimeField(required=False, allow_null=True)
    selected_count = serializers.IntegerField(required=False)


class MiniLeagueHistoricalUserSerializer(serializers.Serializer):
    """
    Serializer for user data in historical predictions.
    """
    id = serializers.IntegerField()
    username = serializers.CharField()
    profile_picture = serializers.URLField(allow_null=True)


class MiniLeagueHistoricalPredictionSerializer(serializers.Serializer):
    """
    Serializer for member predictions in historical data.
    """
    user = MiniLeagueHistoricalUserSerializer()
    predicted_result = serializers.CharField()
    is_correct = serializers.BooleanField(allow_null=True)
    points_earned = serializers.IntegerField()
    submitted_at = serializers.DateTimeField()


class MiniLeagueHistoricalLeagueSerializer(serializers.Serializer):
    """
    Serializer for league data in historical games.
    """
    id = serializers.IntegerField()
    name = serializers.CharField()
    code = serializers.CharField()


class MiniLeagueHistoricalGameDataSerializer(serializers.Serializer):
    """
    Serializer for game data in historical view.
    """
    id = serializers.IntegerField()
    home_team = serializers.CharField()
    away_team = serializers.CharField()
    kickoff_time = serializers.DateTimeField()
    venue = serializers.CharField()
    league = MiniLeagueHistoricalLeagueSerializer()


class MiniLeagueHistoricalGameSerializer(serializers.Serializer):
    """
    Serializer for games in historical data with results and predictions.
    """
    game = MiniLeagueHistoricalGameDataSerializer()
    result = serializers.CharField(allow_null=True)
    home_score = serializers.IntegerField(allow_null=True)
    away_score = serializers.IntegerField(allow_null=True)
    is_completed = serializers.BooleanField()
    predictions = MiniLeagueHistoricalPredictionSerializer(many=True)


class MiniLeagueHistoricalGameWeekDataSerializer(serializers.Serializer):
    """
    Serializer for game week data in historical view.
    """
    id = serializers.IntegerField()
    week_number = serializers.IntegerField()
    season = serializers.CharField()
    start_date = serializers.DateField()
    end_date = serializers.DateField()
    prediction_deadline = serializers.DateTimeField()
    is_completed = serializers.BooleanField()


class MiniLeagueHistoricalGameWeekSerializer(serializers.Serializer):
    """
    Serializer for historical game week data.
    Includes game week info, selection metadata, and games with predictions.
    """
    game_week = MiniLeagueHistoricalGameWeekDataSerializer()
    selected_at = serializers.DateTimeField()
    modified_at = serializers.DateTimeField()
    is_locked = serializers.BooleanField()
    games = MiniLeagueHistoricalGameSerializer(many=True)


class MiniLeagueHistoryResponseSerializer(serializers.Serializer):
    """
    Serializer for paginated historical data response.
    """
    count = serializers.IntegerField()
    page = serializers.IntegerField()
    page_size = serializers.IntegerField()
    total_pages = serializers.IntegerField()
    has_next = serializers.BooleanField()
    has_previous = serializers.BooleanField()
    results = MiniLeagueHistoricalGameWeekSerializer(many=True)


class MiniLeagueMemberUserSerializer(serializers.Serializer):
    """
    Serializer for user data in member statistics (accepts dict).
    """
    id = serializers.IntegerField()
    username = serializers.CharField()
    profile_picture = serializers.URLField(allow_null=True)


class MiniLeagueMemberGameWeekStatsSerializer(serializers.Serializer):
    """
    Serializer for member's game week statistics.
    """
    game_week = GameWeekBasicSerializer()
    points = serializers.IntegerField()
    correct = serializers.IntegerField()
    total = serializers.IntegerField()
    completed = serializers.IntegerField()
    accuracy = serializers.FloatField()
    participated = serializers.BooleanField()


class MiniLeagueMemberCumulativeStatsSerializer(serializers.Serializer):
    """
    Serializer for member's cumulative statistics.
    """
    total_points = serializers.IntegerField()
    total_correct = serializers.IntegerField()
    total_predictions = serializers.IntegerField()
    accuracy = serializers.FloatField()
    rank = serializers.IntegerField(allow_null=True)
    rank_change = serializers.IntegerField()


class MiniLeagueMemberStatisticsSerializer(serializers.Serializer):
    """
    Serializer for comprehensive member statistics in a mini-league.
    """
    user = MiniLeagueMemberUserSerializer()
    cumulative_stats = MiniLeagueMemberCumulativeStatsSerializer()
    game_week_breakdown = MiniLeagueMemberGameWeekStatsSerializer(many=True)
    best_week = MiniLeagueMemberGameWeekStatsSerializer(allow_null=True)
    worst_week = MiniLeagueMemberGameWeekStatsSerializer(allow_null=True)
    average_points_per_week = serializers.FloatField()
