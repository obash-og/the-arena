from django.urls import path
from .views import (
    UserRegistrationView,
    UserLoginView,
    UserLogoutView,
    PasswordResetRequestView,
    PasswordResetConfirmView,
    CurrentUserProfileView,
    UserDetailView,
    UserFollowView,
    UserUnfollowView,
    UserFollowersView,
    UserFollowingView,
    UserSearchView,
    SuggestedUsersView,
    OnboardingStatusView,
    OnboardingUsernameView,
    OnboardingProfilePictureView,
    OnboardingFullNameView,
    OnboardingLeaguesView,
    OnboardingCompleteView,
    OnboardingSkipStepView,
    UsernameCheckView,
    UsernameUpdateView,
    UsernameChangeHistoryView,
    VerifyEmailView,
    ResendVerificationEmailView,
    VerificationStatusView,
)
from .admin_views import (
    VerificationStatisticsView,
)

app_name = 'users'

urlpatterns = [
    # Authentication endpoints
    path('auth/register/', UserRegistrationView.as_view(), name='register'),
    path('auth/login/', UserLoginView.as_view(), name='login'),
    path('auth/logout/', UserLogoutView.as_view(), name='logout'),
    path('auth/password-reset/', PasswordResetRequestView.as_view(), name='password-reset'),
    path('auth/password-reset-confirm/', PasswordResetConfirmView.as_view(), name='password-reset-confirm'),
    path('auth/verify-email/<str:token>/', VerifyEmailView.as_view(), name='verify-email'),
    path('auth/resend-verification/', ResendVerificationEmailView.as_view(), name='resend-verification'),
    path('auth/verification-status/', VerificationStatusView.as_view(), name='verification-status'),

    # User profile endpoints
    path('users/profile/', CurrentUserProfileView.as_view(), name='current-user-profile'),
    path('users/me/', CurrentUserProfileView.as_view(), name='current-user-me'),  # Alias for /users/profile/
    path('users/suggested/', SuggestedUsersView.as_view(), name='suggested-users'),
    path('users/username/check/', UsernameCheckView.as_view(), name='username-check'),
    path('users/me/username/', UsernameUpdateView.as_view(), name='username-update'),
    path('users/<int:pk>/username-history/', UsernameChangeHistoryView.as_view(), name='username-history'),
    path('users/', UserSearchView.as_view(), name='user-search'),
    path('users/<int:pk>/', UserDetailView.as_view(), name='user-detail'),

    # User follow endpoints
    path('users/<int:pk>/follow/', UserFollowView.as_view(), name='user-follow'),
    path('users/<int:pk>/unfollow/', UserUnfollowView.as_view(), name='user-unfollow'),  # Kept for backward compatibility
    path('users/<int:pk>/followers/', UserFollowersView.as_view(), name='user-followers'),
    path('users/<int:pk>/following/', UserFollowingView.as_view(), name='user-following'),

    # Onboarding endpoints
    path('onboarding/status/', OnboardingStatusView.as_view(), name='onboarding-status'),
    path('onboarding/username/', OnboardingUsernameView.as_view(), name='onboarding-username'),
    path('onboarding/profile-picture/', OnboardingProfilePictureView.as_view(), name='onboarding-profile-picture'),
    path('onboarding/full-name/', OnboardingFullNameView.as_view(), name='onboarding-full-name'),
    path('onboarding/leagues/', OnboardingLeaguesView.as_view(), name='onboarding-leagues'),
    path('onboarding/complete/', OnboardingCompleteView.as_view(), name='onboarding-complete'),
    path('onboarding/skip-step/', OnboardingSkipStepView.as_view(), name='onboarding-skip-step'),

    # Admin endpoints
    path('admin/verification-statistics/', VerificationStatisticsView.as_view(), name='verification-statistics'),
]
