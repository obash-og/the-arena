from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    GameWeekViewSet, GameViewSet, PredictionViewSet,
    LeaderboardViewSet, UserStatsViewSet, SeasonalAchievementViewSet,
    APIConfigurationViewSet, GameFetchStatusViewSet, AnalyticsViewSet,
    MiniLeagueListCreateView, MiniLeagueDetailView, MiniLeagueJoinView,
    MiniLeagueLeaveView, MiniLeagueLeaderboardView, MiniLeagueStatsView,
    MiniLeagueGamesView, MiniLeagueRemoveGameView,
    MiniLeagueMembersListView, MiniLeagueRemoveMemberView,
    MiniLeagueGameWeekSelectionView, MiniLeagueGameWeeksView,
    MiniLeagueHistoryView, MiniLeagueMemberStatsView,
    TeamListView, VenueListView,
    api_health_check, api_status
)

router = DefaultRouter()
router.register(r'gameweeks', GameWeekViewSet, basename='gameweek')
router.register(r'games', GameViewSet, basename='game')
router.register(r'predictions', PredictionViewSet, basename='prediction')
router.register(r'leaderboards', LeaderboardViewSet, basename='leaderboard')
router.register(r'users/stats', UserStatsViewSet, basename='user-stats')
router.register(r'achievements', SeasonalAchievementViewSet,
                basename='achievement')
router.register(r'api-config', APIConfigurationViewSet, basename='api-config')
router.register(r'analytics', AnalyticsViewSet, basename='analytics')

urlpatterns = [
    path('', include(router.urls)),

    # Health and status endpoints
    path('health/', api_health_check, name='api-health'),
    path('status/', api_status, name='api-status'),

    # Team and Venue endpoints
    path('teams/', TeamListView.as_view(), name='team-list'),
    path('venues/', VenueListView.as_view(), name='venue-list'),

    # Game fetch status endpoints
    path('games/<int:pk>/fetch-status/',
         GameFetchStatusViewSet.as_view({'get': 'fetch_status'}), name='game-fetch-status'),
    path('games/<int:pk>/manual-result/', GameFetchStatusViewSet.as_view(
        {'post': 'manual_result'}), name='game-manual-result'),
    path('games/<int:pk>/retry-fetch/',
         GameFetchStatusViewSet.as_view({'post': 'retry_fetch'}), name='game-retry-fetch'),

    # Mini-league endpoints
    # League management
    path('mini-leagues/', MiniLeagueListCreateView.as_view(),
         name='mini-league-list-create'),
    path('mini-leagues/join/', MiniLeagueJoinView.as_view(),
         name='mini-league-join'),
    path('mini-leagues/<int:pk>/', MiniLeagueDetailView.as_view(),
         name='mini-league-detail'),
    path('mini-leagues/<int:pk>/leave/',
         MiniLeagueLeaveView.as_view(), name='mini-league-leave'),

    # Leaderboard and stats
    path('mini-leagues/<int:pk>/leaderboard/',
         MiniLeagueLeaderboardView.as_view(), name='mini-league-leaderboard'),
    path('mini-leagues/<int:pk>/stats/',
         MiniLeagueStatsView.as_view(), name='mini-league-stats'),

    # Game management (combined GET/POST for games, DELETE for specific game)
    path('mini-leagues/<int:pk>/games/',
         MiniLeagueGamesView.as_view(), name='mini-league-games'),
    path('mini-leagues/<int:pk>/games/<int:game_id>/',
         MiniLeagueRemoveGameView.as_view(), name='mini-league-remove-game'),

    # Member management (GET for list, DELETE for specific member)
    path('mini-leagues/<int:pk>/members/',
         MiniLeagueMembersListView.as_view(), name='mini-league-members'),
    path('mini-leagues/<int:pk>/members/<int:user_id>/',
         MiniLeagueRemoveMemberView.as_view(), name='mini-league-remove-member'),

    # Game week selection (NEW - dynamic per-game-week selection)
    path('mini-leagues/<int:pk>/game-weeks/',
         MiniLeagueGameWeeksView.as_view(), name='mini-league-game-weeks'),
    path('mini-leagues/<int:pk>/game-weeks/<int:gw_id>/select-games/',
         MiniLeagueGameWeekSelectionView.as_view(), name='mini-league-select-games'),
    
    # Historical data (NEW - view past game weeks with results and predictions)
    path('mini-leagues/<int:pk>/history/',
         MiniLeagueHistoryView.as_view(), name='mini-league-history'),
    
    # Member statistics (NEW - view member performance in mini-league)
    path('mini-leagues/<int:pk>/members/<int:user_id>/stats/',
         MiniLeagueMemberStatsView.as_view(), name='mini-league-member-stats'),
]
