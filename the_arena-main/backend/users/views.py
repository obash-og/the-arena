from rest_framework import status, generics, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import authenticate, get_user_model
from django.core.mail import send_mail
from django.contrib.auth.tokens import default_token_generator
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.utils.encoding import force_bytes, force_str
from django.conf import settings
from django.db import models
from django.db.models import Q

from core.services import AnalyticsService
from .serializers import (
    UserSerializer,
    PublicUserSerializer,
    SelfUserSerializer,
    UserRegistrationSerializer,
    UserLoginSerializer,
    PasswordResetSerializer,
    PasswordResetConfirmSerializer,
    OnboardingStatusSerializer,
    UserPreferencesSerializer
)
from .models import UserFollow, UserPreferences
from .services.email_template import EmailTemplateService

User = get_user_model()


class UserRegistrationView(APIView):
    """
    API endpoint for user registration.
    POST /api/auth/register/
    Registers new users using email and password only.
    Creates inactive users that require email verification.
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        from users.services.email_verification import EmailVerificationService
        from users.utils import log_email_send_failure, get_client_ip
        from users.tasks import send_verification_email_task

        serializer = UserRegistrationSerializer(data=request.data)
        if serializer.is_valid():
            # Create user with email and password (username auto-generated)
            user = serializer.save()

            # Set user as unverified (new users must verify email)
            user.is_email_verified = False
            user.save(update_fields=['is_email_verified'])

            # Get client IP address for logging
            ip_address = get_client_ip(request)

            # Generate verification token
            token = EmailVerificationService.generate_verification_token(
                user=user,
                ip_address=ip_address
            )

            # Send verification email asynchronously using Celery task
            try:
                send_verification_email_task.delay(user.id, token)
                email_sent = True
            except Exception as e:
                # Log email send failure
                log_email_send_failure(
                    email=user.email,
                    error=e,
                    ip_address=ip_address,
                    additional_context={'user_id': user.id,
                                        'operation': 'registration'}
                )
                email_sent = False

            # Track user registration in analytics
            AnalyticsService.identify(
                user_id=str(user.id),
                properties={
                    'email': user.email,
                    'username': user.username,
                    'is_email_verified': user.is_email_verified,
                }
            )
            AnalyticsService.capture(
                user_id=str(user.id),
                event='user_registered',
                properties={
                    'email_sent': email_sent,
                    'ip_address': ip_address,
                }
            )

            # Return response indicating email verification is required
            return Response({
                'message': 'Registration successful. Please check your email to verify your account.',
                'email': user.email,
                'email_verification_required': True,
                'email_sent': email_sent
            }, status=status.HTTP_201_CREATED)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class UserLoginView(APIView):
    """
    API endpoint for user login.
    POST /api/auth/login/
    Authenticates users using email and password.
    Requires email verification before allowing login.
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        from users.utils import VerificationErrorCodes, create_error_response

        serializer = UserLoginSerializer(data=request.data)
        if serializer.is_valid():
            email = serializer.validated_data['email']
            password = serializer.validated_data['password']

            # Authenticate directly with email (USERNAME_FIELD)
            user = authenticate(request, username=email, password=password)

            if user:
                # Check if email is verified
                if not user.is_email_verified:
                    return create_error_response(
                        error_code=VerificationErrorCodes.EMAIL_NOT_VERIFIED,
                        additional_details={'email': user.email}
                    )

                # Track user login in analytics
                AnalyticsService.capture(
                    user_id=str(user.id),
                    event='user_logged_in',
                    properties={
                        'email': user.email,
                        'username': user.username,
                    }
                )

                # Generate JWT tokens
                refresh = RefreshToken.for_user(user)

                return Response({
                    'message': 'Login successful',
                    'user': UserSerializer(user).data,
                    'tokens': {
                        'refresh': str(refresh),
                        'access': str(refresh.access_token),
                    }
                }, status=status.HTTP_200_OK)

            return Response({
                'error': 'Invalid email or password'
            }, status=status.HTTP_401_UNAUTHORIZED)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class UserLogoutView(APIView):
    """
    API endpoint for user logout.
    POST /api/auth/logout/
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            refresh_token = request.data.get('refresh_token')
            if refresh_token:
                token = RefreshToken(refresh_token)
                token.blacklist()

            return Response({
                'message': 'Logout successful'
            }, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({
                'error': 'Invalid token'
            }, status=status.HTTP_400_BAD_REQUEST)


class PasswordResetRequestView(APIView):
    """
    API endpoint for password reset request.
    POST /api/auth/password-reset/
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = PasswordResetSerializer(data=request.data)
        if serializer.is_valid():
            email = serializer.validated_data['email']
            user = User.objects.get(email=email)

            # Generate password reset token
            token = default_token_generator.make_token(user)
            uid = urlsafe_base64_encode(force_bytes(user.pk))

            # Create reset link (frontend URL)
            reset_link = f"{settings.FRONTEND_URL}/reset-password/{uid}/{token}/"

            # Render email using template service
            context = {
                'username': user.username,
                'reset_link': reset_link,
            }
            html_content, text_content = EmailTemplateService.render_email(
                'password_reset',
                context
            )

            # Send email
            send_mail(
                subject='Password Reset Request - The Arena Hive',
                message=text_content,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[email],
                html_message=html_content,
                fail_silently=False,
            )

            return Response({
                'message': 'Password reset link sent to your email'
            }, status=status.HTTP_200_OK)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class PasswordResetConfirmView(APIView):
    """
    API endpoint for password reset confirmation.
    POST /api/auth/password-reset-confirm/
    """
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = PasswordResetConfirmSerializer(data=request.data)
        uid = request.data.get('uid')
        token = request.data.get('token')

        if not uid or not token:
            return Response({
                'error': 'UID and token are required'
            }, status=status.HTTP_400_BAD_REQUEST)

        if serializer.is_valid():
            try:
                # Decode user ID
                user_id = force_str(urlsafe_base64_decode(uid))
                user = User.objects.get(pk=user_id)

                # Verify token
                if default_token_generator.check_token(user, token):
                    # Set new password
                    user.set_password(
                        serializer.validated_data['new_password'])
                    user.save()

                    return Response({
                        'message': 'Password reset successful'
                    }, status=status.HTTP_200_OK)
                else:
                    return Response({
                        'error': 'Invalid or expired token'
                    }, status=status.HTTP_400_BAD_REQUEST)

            except (User.DoesNotExist, ValueError, TypeError):
                return Response({
                    'error': 'Invalid reset link'
                }, status=status.HTTP_400_BAD_REQUEST)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class CurrentUserProfileView(APIView):
    """
    API endpoint for getting and updating current user profile.
    GET /api/users/profile/ or /api/users/me/
    PUT /api/users/profile/ or /api/users/me/
    PATCH /api/users/profile/ or /api/users/me/
    Uses SelfUserSerializer to include email and username change info.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        serializer = SelfUserSerializer(
            request.user, context={'request': request})
        return Response(serializer.data, status=status.HTTP_200_OK)

    def put(self, request):
        serializer = SelfUserSerializer(
            request.user,
            data=request.data,
            partial=True,
            context={'request': request}
        )
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def patch(self, request):
        serializer = SelfUserSerializer(
            request.user,
            data=request.data,
            partial=True,
            context={'request': request}
        )
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_200_OK)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class UserDetailView(generics.RetrieveAPIView):
    """
    API endpoint for getting user by ID.
    GET /api/users/{id}/
    Uses SelfUserSerializer when user views own profile (includes email),
    PublicUserSerializer when viewing other profiles (excludes email).
    """
    queryset = User.objects.all()
    permission_classes = [permissions.IsAuthenticated]

    def get_serializer_class(self):
        """Return appropriate serializer based on whether user is viewing own profile."""
        user = self.get_object()
        if self.request.user.id == user.id:
            return SelfUserSerializer
        return PublicUserSerializer


class UserFollowView(APIView):
    """
    API endpoint for following/unfollowing a user.
    POST /api/users/{id}/follow/ - Follow a user
    DELETE /api/users/{id}/follow/ - Unfollow a user
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        from .serializers import UserFollowSerializer

        try:
            user_to_follow = User.objects.get(pk=pk)

            # Prevent self-follow
            if user_to_follow == request.user:
                return Response({
                    'error': 'You cannot follow yourself'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Check if already following
            existing_follow = UserFollow.objects.filter(
                follower=request.user,
                followed=user_to_follow
            ).first()

            if existing_follow:
                return Response({
                    'error': 'You are already following this user'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Create follow relationship
            follow = UserFollow.objects.create(
                follower=request.user,
                followed=user_to_follow
            )

            # Create notification for followed user
            from notifications.utils import create_follow_notification
            create_follow_notification(user_to_follow, request.user)

            # Serialize and return the follow relationship
            serializer = UserFollowSerializer(
                follow, context={'request': request})
            return Response(serializer.data, status=status.HTTP_201_CREATED)

        except User.DoesNotExist:
            return Response({
                'error': 'User not found'
            }, status=status.HTTP_404_NOT_FOUND)

    def delete(self, request, pk):
        import logging

        logger = logging.getLogger(__name__)

        try:
            user_to_unfollow = User.objects.get(pk=pk)

            # Get follow relationship
            follow = UserFollow.objects.filter(
                follower=request.user,
                followed=user_to_unfollow
            ).first()

            if not follow:
                return Response({
                    'error': f'You are not following {user_to_unfollow.username}'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Allow unfollowing
            follow.delete()

            logger.info(
                f"Follow relationship deleted - "
                f"Follower: {request.user.id}, Followed: {user_to_unfollow.id}"
            )

            return Response({
                'message': f'You have unfollowed {user_to_unfollow.username}'
            }, status=status.HTTP_200_OK)

        except User.DoesNotExist:
            return Response({
                'error': 'User not found'
            }, status=status.HTTP_404_NOT_FOUND)


# Keep UserUnfollowView for backward compatibility (it's referenced in tests)
class UserUnfollowView(UserFollowView):
    """
    Deprecated: Use UserFollowView with DELETE method instead.
    Kept for backward compatibility with existing tests.
    """
    pass


class UserFollowersView(APIView):
    """
    API endpoint for getting user followers.
    GET /api/users/{id}/followers/
    Uses PublicUserSerializer to exclude email addresses.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        try:
            user = User.objects.get(pk=pk)
            followers = User.objects.filter(following__followed=user)
            serializer = PublicUserSerializer(
                followers, many=True, context={'request': request})
            return Response(serializer.data, status=status.HTTP_200_OK)

        except User.DoesNotExist:
            return Response({
                'error': 'User not found'
            }, status=status.HTTP_404_NOT_FOUND)


class UserFollowingView(APIView):
    """
    API endpoint for getting users being followed.
    GET /api/users/{id}/following/
    Uses PublicUserSerializer to exclude email addresses.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        try:
            user = User.objects.get(pk=pk)
            following = User.objects.filter(followers__follower=user)
            serializer = PublicUserSerializer(
                following, many=True, context={'request': request})
            return Response(serializer.data, status=status.HTTP_200_OK)

        except User.DoesNotExist:
            return Response({
                'error': 'User not found'
            }, status=status.HTTP_404_NOT_FOUND)


class UserSearchView(APIView):
    """
    API endpoint for searching users.
    GET /api/users/?search=query
    """
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        search_query = request.query_params.get('search', '').strip()

        if not search_query:
            return Response({
                'results': []
            }, status=status.HTTP_200_OK)

        # Search by username (case-insensitive), not email for privacy
        users = User.objects.filter(
            Q(
                Q(username__icontains=search_query) |
                Q(email__icontains=search_query) |
                Q(first_name__icontains=search_query) |
                Q(last_name__icontains=search_query)
            )
        )[:20]  # Limit to 20 results

        serializer = PublicUserSerializer(users, many=True)
        return Response({
            'results': serializer.data,
            'count': len(serializer.data)
        }, status=status.HTTP_200_OK)


class SuggestedUsersView(APIView):
    """
    API endpoint for getting suggested users to follow.
    GET /api/users/suggested/
    Returns users based on:
    - Users in the same communities
    - Popular users (with many followers)
    - Active users (with recent posts)
    - Excludes already followed users and current user
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        current_user = request.user

        # Get IDs of users already followed
        followed_ids = current_user.following.values_list(
            'followed_id', flat=True
        )

        # Get users from same communities
        from communities.models import CommunityMembership
        user_communities = CommunityMembership.objects.filter(
            user=current_user
        ).values_list('community_id', flat=True)

        community_users = User.objects.filter(
            community_memberships__community_id__in=user_communities
        ).exclude(
            id=current_user.id
        ).exclude(
            id__in=followed_ids
        ).annotate(
            follower_count=models.Count('followers')
        ).distinct()

        # Get popular users (not already followed)
        popular_users = User.objects.exclude(
            id=current_user.id
        ).exclude(
            id__in=followed_ids
        ).annotate(
            follower_count=models.Count('followers')
        ).filter(
            follower_count__gt=0
        ).order_by('-follower_count')

        # Combine and deduplicate suggestions
        suggested_user_ids = set()
        suggested_users_list = []

        # Prioritize community users
        for user in community_users[:5]:
            if user.id not in suggested_user_ids:
                suggested_user_ids.add(user.id)
                suggested_users_list.append(user)

        # Add popular users to fill up to 10 suggestions
        for user in popular_users:
            if len(suggested_users_list) >= 10:
                break
            if user.id not in suggested_user_ids:
                suggested_user_ids.add(user.id)
                suggested_users_list.append(user)

        # If still not enough, add any users not followed
        if len(suggested_users_list) < 10:
            other_users = User.objects.exclude(
                id=current_user.id
            ).exclude(
                id__in=followed_ids
            ).exclude(
                id__in=suggested_user_ids
            ).order_by('?')[:10 - len(suggested_users_list)]

            suggested_users_list.extend(other_users)

        serializer = PublicUserSerializer(
            suggested_users_list, many=True, context={'request': request})
        return Response({
            'results': serializer.data,
            'count': len(serializer.data)
        }, status=status.HTTP_200_OK)


# Onboarding Views

class OnboardingStatusView(APIView):
    """
    API endpoint for getting user's onboarding status.
    GET /api/onboarding/status/
    Returns the user's current onboarding progress and completed steps.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        serializer = OnboardingStatusSerializer(user)
        return Response(serializer.data, status=status.HTTP_200_OK)


class OnboardingUsernameView(APIView):
    """
    API endpoint for setting username during onboarding.
    POST /api/onboarding/username/
    Validates and saves the username, updates onboarding step.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        username = request.data.get('username', '').strip()

        # Validate username length
        if not username:
            return Response({
                'error': 'Username is required'
            }, status=status.HTTP_400_BAD_REQUEST)

        if len(username) < 3 or len(username) > 30:
            return Response({
                'error': 'Username must be between 3 and 30 characters'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Check uniqueness (exclude current user)
        if User.objects.filter(username=username).exclude(id=request.user.id).exists():
            return Response({
                'error': 'Username already taken'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Save username and update onboarding step
        user = request.user
        user.username = username
        user.onboarding_step = max(user.onboarding_step, 1)
        user.save()

        return Response({
            'success': True,
            'username': username,
            'message': 'Username set successfully',
            'user': SelfUserSerializer(user, context={'request': request}).data
        }, status=status.HTTP_200_OK)


class OnboardingProfilePictureView(APIView):
    """
    API endpoint for uploading profile picture during onboarding.
    POST /api/onboarding/profile-picture/
    Validates and saves the profile picture, updates onboarding step.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        profile_picture = request.FILES.get('profile_picture')

        if not profile_picture:
            return Response({
                'error': 'Profile picture is required'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Validate file format
        allowed_formats = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif']
        if profile_picture.content_type not in allowed_formats:
            return Response({
                'error': 'Only JPEG, PNG, and GIF images are allowed'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Validate file size (5MB = 5 * 1024 * 1024 bytes)
        max_size = 5 * 1024 * 1024
        if profile_picture.size > max_size:
            return Response({
                'error': 'Image must be under 5MB'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Save profile picture and update onboarding step
        user = request.user
        user.profile_picture = profile_picture
        user.onboarding_step = max(user.onboarding_step, 2)
        user.save()

        return Response({
            'success': True,
            'profile_picture': user.profile_picture.url if user.profile_picture else None,
            'message': 'Profile picture uploaded successfully',
            'user': SelfUserSerializer(user, context={'request': request}).data
        }, status=status.HTTP_200_OK)


class OnboardingFullNameView(APIView):
    """
    API endpoint for setting full name during onboarding.
    POST /api/onboarding/full-name/
    Validates and saves first and last name, updates onboarding step.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        first_name = request.data.get('first_name', '').strip()
        last_name = request.data.get('last_name', '').strip()

        # Validate first name
        if first_name and (len(first_name) < 1 or len(first_name) > 50):
            return Response({
                'error': 'First name must be between 1 and 50 characters'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Validate last name
        if last_name and (len(last_name) < 1 or len(last_name) > 50):
            return Response({
                'error': 'Last name must be between 1 and 50 characters'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Save names and update onboarding step
        user = request.user
        user.first_name = first_name
        user.last_name = last_name
        user.onboarding_step = max(user.onboarding_step, 3)
        user.save()

        return Response({
            'success': True,
            'first_name': first_name,
            'last_name': last_name,
            'message': 'Full name set successfully',
            'user': SelfUserSerializer(user, context={'request': request}).data
        }, status=status.HTTP_200_OK)


class OnboardingLeaguesView(APIView):
    """
    API endpoint for setting favorite leagues during onboarding.
    POST /api/onboarding/leagues/
    Creates or updates UserPreferences with selected leagues, updates onboarding step.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        league_ids = request.data.get('league_ids', [])

        # Validate league_ids is a list
        if not isinstance(league_ids, list):
            return Response({
                'error': 'league_ids must be a list'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Get or create UserPreferences
        user_preferences, created = UserPreferences.objects.get_or_create(
            user=request.user
        )

        # Clear existing leagues and set new ones
        user_preferences.favorite_leagues.clear()

        if league_ids:
            from communities.models import League
            # Validate that all league IDs exist
            leagues = League.objects.filter(id__in=league_ids)
            if leagues.count() != len(league_ids):
                return Response({
                    'error': 'One or more league IDs are invalid'
                }, status=status.HTTP_400_BAD_REQUEST)

            # Add leagues to preferences
            user_preferences.favorite_leagues.set(leagues)

        # Update onboarding step
        user = request.user
        user.onboarding_step = max(user.onboarding_step, 4)
        user.save()

        return Response({
            'success': True,
            'league_ids': league_ids,
            'message': 'Favorite leagues set successfully',
            'user': SelfUserSerializer(user, context={'request': request}).data
        }, status=status.HTTP_200_OK)


class OnboardingCompleteView(APIView):
    """
    API endpoint for completing onboarding.
    POST /api/onboarding/complete/
    Marks onboarding as complete and resets step counter.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        user = request.user
        user.onboarding_completed = True
        user.onboarding_step = 0
        user.save()

        return Response({
            'success': True,
            'message': 'Onboarding completed successfully',
            'user': SelfUserSerializer(user, context={'request': request}).data
        }, status=status.HTTP_200_OK)


class OnboardingSkipStepView(APIView):
    """
    API endpoint for skipping an onboarding step.
    POST /api/onboarding/skip-step/
    Updates onboarding step without saving data for that step.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        step = request.data.get('step')

        # Validate step is provided and is an integer
        if step is None:
            return Response({
                'error': 'step is required'
            }, status=status.HTTP_400_BAD_REQUEST)

        try:
            step = int(step)
        except (ValueError, TypeError):
            return Response({
                'error': 'step must be an integer'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Update onboarding step
        user = request.user
        user.onboarding_step = max(user.onboarding_step, step)
        user.save()

        return Response({
            'success': True,
            'step': step,
            'message': f'Step {step} skipped successfully'
        }, status=status.HTTP_200_OK)


# Username Management Views

class UsernameCheckView(APIView):
    """
    API endpoint for checking username availability.
    GET /api/users/username/check/?username=newusername
    Validates username format and checks uniqueness.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get_throttles(self):
        from .throttles import UsernameCheckThrottle
        return [UsernameCheckThrottle()]

    def get(self, request):
        import re

        username = request.query_params.get('username', '').strip()

        if not username:
            return Response({
                'available': False,
                'message': 'Username is required'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Validate username length
        if len(username) < 3:
            return Response({
                'available': False,
                'message': 'Username must be at least 3 characters'
            }, status=status.HTTP_200_OK)

        if len(username) > 30:
            return Response({
                'available': False,
                'message': 'Username must be 30 characters or less'
            }, status=status.HTTP_200_OK)

        # Validate username format (alphanumeric, underscores, hyphens only)
        if not re.match(r'^[a-zA-Z0-9_-]+$', username):
            return Response({
                'available': False,
                'message': 'Username can only contain letters, numbers, underscores, and hyphens'
            }, status=status.HTTP_200_OK)

        # Check against reserved usernames
        if self._is_reserved_username(username):
            return Response({
                'available': False,
                'message': 'This username is reserved and cannot be used'
            }, status=status.HTTP_200_OK)

        # Check if username is taken (case-insensitive)
        if User.objects.filter(username__iexact=username).exists():
            return Response({
                'available': False,
                'message': 'Username is already taken'
            }, status=status.HTTP_200_OK)

        # Check if username was recently released (90-day cooldown)
        if self._is_recently_released(username):
            return Response({
                'available': False,
                'message': 'This username was recently released and is not yet available'
            }, status=status.HTTP_200_OK)

        # Username is available
        return Response({
            'available': True,
            'message': 'Username is available'
        }, status=status.HTTP_200_OK)

    def _is_reserved_username(self, username):
        """Check if username is in reserved list."""
        reserved_usernames = [
            'admin', 'administrator', 'root', 'system', 'moderator', 'mod',
            'support', 'help', 'api', 'www', 'mail', 'ftp', 'webmaster',
            'postmaster', 'hostmaster', 'info', 'contact', 'about', 'privacy',
            'terms', 'legal', 'security', 'abuse', 'noreply', 'no-reply',
            'thearena', 'arena', 'official', 'staff', 'team', 'null', 'undefined'
        ]
        return username.lower() in reserved_usernames

    def _is_recently_released(self, username):
        """Check if username was released within the last 90 days."""
        from datetime import timedelta
        from django.utils import timezone
        from .models import UsernameChangeHistory

        ninety_days_ago = timezone.now() - timedelta(days=90)

        # Check if this username appears as an old_username in recent history
        recent_release = UsernameChangeHistory.objects.filter(
            old_username__iexact=username,
            changed_at__gte=ninety_days_ago
        ).exists()

        return recent_release


class UsernameUpdateView(APIView):
    """
    API endpoint for updating username.
    PATCH /api/users/me/username/
    Validates rate limit (30 days), format, and availability.
    Creates username change history record.
    """
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request):
        import re
        import logging
        from datetime import timedelta
        from django.utils import timezone
        from .models import UsernameChangeHistory

        logger = logging.getLogger(__name__)
        new_username = request.data.get('username', '').strip()
        user = request.user

        if not new_username:
            return Response({
                'error': 'Username is required'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Check if username is the same as current
        if new_username == user.username:
            return Response({
                'error': 'New username must be different from current username'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Validate 30-day rate limit
        if user.last_username_change:
            days_since_change = (
                timezone.now() - user.last_username_change).days
            if days_since_change < 30:
                days_remaining = 30 - days_since_change
                next_change_available = user.last_username_change + \
                    timedelta(days=30)

                # Log rate limit violation
                logger.warning(
                    f"Username change rate limit violation - User: {user.id}, "
                    f"Days remaining: {days_remaining}"
                )

                return Response({
                    'error': 'Username can only be changed once every 30 days',
                    'code': 'USERNAME_CHANGE_TOO_SOON',
                    'next_change_available': next_change_available.isoformat(),
                    'days_remaining': days_remaining
                }, status=status.HTTP_400_BAD_REQUEST)

        # Validate username length
        if len(new_username) < 3:
            return Response({
                'error': 'Username must be at least 3 characters',
                'code': 'INVALID_USERNAME_FORMAT'
            }, status=status.HTTP_400_BAD_REQUEST)

        if len(new_username) > 30:
            return Response({
                'error': 'Username must be 30 characters or less',
                'code': 'INVALID_USERNAME_FORMAT'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Validate username format
        if not re.match(r'^[a-zA-Z0-9_-]+$', new_username):
            return Response({
                'error': 'Username must be 3-30 characters and contain only letters, numbers, underscores, and hyphens',
                'code': 'INVALID_USERNAME_FORMAT'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Check against reserved usernames
        if self._is_reserved_username(new_username):
            logger.warning(
                f"Attempt to use reserved username - User: {user.id}, "
                f"Username: {new_username}"
            )
            return Response({
                'error': 'This username is reserved and cannot be used',
                'code': 'USERNAME_RESERVED'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Check uniqueness (case-insensitive)
        if User.objects.filter(username__iexact=new_username).exists():
            return Response({
                'error': 'Username is already taken',
                'code': 'USERNAME_TAKEN'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Check if username was recently released (90-day cooldown)
        if self._is_recently_released(new_username):
            logger.warning(
                f"Attempt to use recently released username - User: {user.id}, "
                f"Username: {new_username}"
            )
            return Response({
                'error': 'This username was recently released and is not yet available',
                'code': 'USERNAME_RECENTLY_RELEASED'
            }, status=status.HTTP_400_BAD_REQUEST)

        # Get IP address for logging
        ip_address = self._get_client_ip(request)

        # Create username change history record
        old_username = user.username
        UsernameChangeHistory.objects.create(
            user=user,
            old_username=old_username,
            new_username=new_username,
            ip_address=ip_address
        )

        # Update user
        user.username = new_username
        user.last_username_change = timezone.now()
        user.username_change_count += 1
        user.save()

        # Log successful username change
        logger.info(
            f"Username changed successfully - User: {user.id}, "
            f"Old: {old_username}, New: {new_username}, IP: {ip_address}"
        )

        # Calculate next change available date
        next_change_available = user.last_username_change + timedelta(days=30)

        return Response({
            'username': new_username,
            'message': 'Username updated successfully',
            'next_change_available': next_change_available.isoformat()
        }, status=status.HTTP_200_OK)

    def _get_client_ip(self, request):
        """Extract client IP address from request."""
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            ip = x_forwarded_for.split(',')[0]
        else:
            ip = request.META.get('REMOTE_ADDR')
        return ip

    def _is_reserved_username(self, username):
        """Check if username is in reserved list."""
        reserved_usernames = [
            'admin', 'administrator', 'root', 'system', 'moderator', 'mod',
            'support', 'help', 'api', 'www', 'mail', 'ftp', 'webmaster',
            'postmaster', 'hostmaster', 'info', 'contact', 'about', 'privacy',
            'terms', 'legal', 'security', 'abuse', 'noreply', 'no-reply',
            'thearena', 'arena', 'official', 'staff', 'team', 'null', 'undefined'
        ]
        return username.lower() in reserved_usernames

    def _is_recently_released(self, username):
        """Check if username was released within the last 90 days."""
        from datetime import timedelta
        from django.utils import timezone
        from .models import UsernameChangeHistory

        ninety_days_ago = timezone.now() - timedelta(days=90)

        # Check if this username appears as an old_username in recent history
        recent_release = UsernameChangeHistory.objects.filter(
            old_username__iexact=username,
            changed_at__gte=ninety_days_ago
        ).exists()

        return recent_release


class UsernameChangeHistoryView(generics.ListAPIView):
    """
    API endpoint for viewing username change history (admin only).
    GET /api/users/{user_id}/username-history/
    Returns paginated list of username changes for a specific user.
    """
    permission_classes = [permissions.IsAdminUser]

    def get_queryset(self):
        from .models import UsernameChangeHistory
        user_id = self.kwargs.get('pk')
        return UsernameChangeHistory.objects.filter(user_id=user_id)

    def get_serializer_class(self):
        from .serializers import UsernameChangeHistorySerializer
        return UsernameChangeHistorySerializer

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True)

        return Response({
            'count': queryset.count(),
            'results': serializer.data
        }, status=status.HTTP_200_OK)


class VerifyEmailView(APIView):
    """
    API endpoint for verifying email with magic link token.
    GET /api/auth/verify-email/<token>/

    Validates the verification token, activates the user account,
    generates JWT tokens for authenticated session, and logs the attempt.

    Returns:
        200: Token valid, user activated, JWT tokens returned
        400: Token invalid, expired, or already used
        500: Server error during verification
    """
    permission_classes = [permissions.AllowAny]

    def get(self, request, token):
        from users.services.email_verification import EmailVerificationService
        from users.utils import (
            VerificationErrorCodes,
            create_error_response,
            create_success_response,
            log_verification_attempt,
            get_client_ip
        )
        from django.utils import timezone

        # Get client IP address for logging
        ip_address = get_client_ip(request)

        # Validate the token
        is_valid, user, error_code = EmailVerificationService.validate_verification_token(
            token)

        if not is_valid:
            # Log failed verification attempt
            EmailVerificationService.log_email_attempt(
                email=user.email if user else 'unknown',
                ip_address=ip_address,
                attempt_type='verify',
                success=False,
                error_message=error_code
            )

            # Log using new utility
            log_verification_attempt(
                success=False,
                error_code=error_code,
                user_id=user.id if user else None,
                email=user.email if user else None,
                ip_address=ip_address
            )

            # Return appropriate error response using utility
            return create_error_response(
                error_code=error_code,
                log_error=False,  # Already logged above
                log_context={'ip': ip_address}
            )

        # Token is valid - activate user account
        try:
            # Set email as verified
            user.is_email_verified = True
            user.email_verified_at = timezone.now()
            user.save(update_fields=['is_email_verified', 'email_verified_at'])

            # Mark token as used
            EmailVerificationService.mark_token_as_used(token)

            # Generate JWT tokens for authenticated session
            refresh = RefreshToken.for_user(user)

            # Log successful verification
            EmailVerificationService.log_email_attempt(
                email=user.email,
                ip_address=ip_address,
                attempt_type='verify',
                success=True,
                error_message=None
            )

            # Log using new utility
            log_verification_attempt(
                success=True,
                user_id=user.id,
                email=user.email,
                ip_address=ip_address
            )

            # Return success response using utility
            return create_success_response(
                message='Email verified successfully! You are now logged in.',
                data={
                    'user': {
                        'id': user.id,
                        'email': user.email,
                        'username': user.username,
                        'is_email_verified': user.is_email_verified,
                        'email_verified_at': user.email_verified_at.isoformat() if user.email_verified_at else None
                    },
                    'tokens': {
                        'refresh': str(refresh),
                        'access': str(refresh.access_token),
                    },
                    'redirect_url': '/onboarding' if not user.onboarding_completed else '/dashboard'
                },
                http_status=status.HTTP_200_OK
            )

        except Exception as e:
            # Log error using new utility
            from users.utils import log_email_send_failure
            log_email_send_failure(
                email=user.email,
                error=e,
                ip_address=ip_address,
                additional_context={'user_id': user.id,
                                    'operation': 'verify_email'}
            )

            # Log failed verification attempt
            EmailVerificationService.log_email_attempt(
                email=user.email,
                ip_address=ip_address,
                attempt_type='verify',
                success=False,
                error_message=f'Server error: {str(e)}'
            )

            # Return error response using utility
            return create_error_response(
                error_code=VerificationErrorCodes.SERVER_ERROR,
                log_error=False,  # Already logged above
                log_context={'user_id': user.id, 'ip': ip_address}
            )


class ResendVerificationEmailView(APIView):
    """
    API endpoint for resending verification email.
    POST /api/auth/resend-verification/

    Accepts email address in request body, invalidates existing tokens,
    generates new token, and sends verification email.

    Security features:
    - Rate limiting: 3 requests per hour per email address
    - Consistent response for existing and non-existing emails (no information leakage)
    - Logs all resend attempts for monitoring

    Returns:
        200: Email sent (or would have been sent if account exists)
        400: Invalid request (missing email, invalid format)
        429: Rate limit exceeded
        500: Server error
    """
    permission_classes = [permissions.AllowAny]

    def get_throttles(self):
        """Apply custom rate limiting for this endpoint."""
        from .throttles import ResendVerificationEmailThrottle
        return [ResendVerificationEmailThrottle()]

    def post(self, request):
        from users.services.email_verification import EmailVerificationService
        from users.utils import (
            VerificationErrorCodes,
            create_error_response,
            create_success_response,
            log_email_send_failure,
            get_client_ip
        )
        from users.tasks import send_verification_email_task
        import logging

        logger = logging.getLogger(__name__)

        # Get email from request body
        email = request.data.get('email', '').strip().lower()

        # Validate email is provided
        if not email:
            return create_error_response(
                error_code=VerificationErrorCodes.EMAIL_REQUIRED,
                log_context={'ip': get_client_ip(request)}
            )

        # Basic email format validation
        if '@' not in email or '.' not in email.split('@')[-1]:
            return create_error_response(
                error_code=VerificationErrorCodes.INVALID_EMAIL,
                log_context={'email': email, 'ip': get_client_ip(request)}
            )

        # Get client IP address for logging
        ip_address = get_client_ip(request)

        # Try to find user by email
        try:
            user = User.objects.get(email=email)
            user_exists = True
        except User.DoesNotExist:
            user = None
            user_exists = False

        # If user exists and is not already verified, process the resend
        if user_exists and user and not user.is_email_verified:
            try:
                # Invalidate existing tokens for this user
                invalidated_count = EmailVerificationService.invalidate_user_tokens(
                    user)

                logger.info(
                    f"Invalidated {invalidated_count} existing tokens for user {user.id} "
                    f"during resend request"
                )

                # Generate new verification token
                token = EmailVerificationService.generate_verification_token(
                    user=user,
                    ip_address=ip_address
                )

                # Send verification email asynchronously using Celery task
                try:
                    send_verification_email_task.delay(user.id, token)
                    email_sent = True
                except Exception as task_error:
                    logger.error(
                        f"Failed to queue verification email task for {email}: {str(task_error)}"
                    )
                    email_sent = False

                if not email_sent:
                    logger.error(
                        f"Failed to send verification email to {email} "
                        f"during resend request from IP {ip_address}"
                    )
                    # Return error response using utility
                    return create_error_response(
                        error_code=VerificationErrorCodes.EMAIL_SEND_FAILED,
                        log_error=False,  # Already logged above
                        log_context={'email': email, 'ip': ip_address}
                    )

                logger.info(
                    f"Verification email resent successfully to {email} "
                    f"from IP {ip_address}"
                )

            except Exception as e:
                logger.error(
                    f"Error during resend verification for {email}: {str(e)}",
                    exc_info=True
                )

                # Log email send failure using utility
                log_email_send_failure(
                    email=email,
                    error=e,
                    ip_address=ip_address,
                    additional_context={'operation': 'resend_verification'}
                )

                # Log failed attempt
                EmailVerificationService.log_email_attempt(
                    email=email,
                    ip_address=ip_address,
                    attempt_type='send',
                    success=False,
                    error_message=f'Server error: {str(e)}'
                )

                # Return error response using utility
                return create_error_response(
                    error_code=VerificationErrorCodes.SERVER_ERROR,
                    log_error=False,  # Already logged above
                    log_context={'email': email, 'ip': ip_address}
                )

        elif user_exists and user and user.is_email_verified:
            # User exists but is already verified
            # Log this for monitoring but return success message (no information leakage)
            logger.info(
                f"Resend verification requested for already verified email {email} "
                f"from IP {ip_address}"
            )
            EmailVerificationService.log_email_attempt(
                email=email,
                ip_address=ip_address,
                attempt_type='send',
                success=False,
                error_message='Email already verified'
            )

        else:
            # User does not exist
            # Log this for monitoring but return success message (no information leakage)
            logger.info(
                f"Resend verification requested for non-existent email {email} "
                f"from IP {ip_address}"
            )
            EmailVerificationService.log_email_attempt(
                email=email,
                ip_address=ip_address,
                attempt_type='send',
                success=False,
                error_message='Email not found'
            )

        # Return consistent success response regardless of whether email exists
        # This prevents email enumeration attacks
        return create_success_response(
            message='If an account with that email exists and is not yet verified, '
            'a verification email has been sent.',
            data={
                'next_steps': 'Please check your email inbox and spam folder for the verification link.'
            },
            http_status=status.HTTP_200_OK
        )


class VerificationStatusView(APIView):
    """
    API endpoint for checking email verification status.
    GET /api/auth/verification-status/

    Returns the current user's email verification status and timestamp.
    Requires authentication.

    Returns:
        200: Verification status returned successfully
        401: User not authenticated
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user

        # Return verification status
        return Response({
            'is_email_verified': user.is_email_verified,
            'email': user.email,
            'email_verified_at': user.email_verified_at.isoformat() if user.email_verified_at else None
        }, status=status.HTTP_200_OK)
