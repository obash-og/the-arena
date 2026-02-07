from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from django.db.models import Q
from .models import Community, CommunityMembership, League, JoinRequest, CommunityInvite, CommunityJoinLink
from users.models import User
from .serializers import (
    CommunitySerializer,
    CommunityDetailSerializer,
    CommunityMembershipSerializer,
    LeagueSerializer,
    JoinRequestSerializer,
    CommunityInviteSerializer,
    CommunityJoinLinkSerializer
)
from users.permissions import IsCommunityManager, AllowReadOnly
from users.throttles import (
    PublicEndpointAnonThrottle,
    PublicEndpointUserThrottle,
    BurstAnonThrottle,
    BurstUserThrottle
)
from notifications.utils import (
    create_notification,
    create_join_request_notification,
    create_join_request_approved_notification,
    create_join_request_rejected_notification
)


class LeagueListView(generics.ListAPIView):
    """
    GET /api/communities/leagues/ - List all leagues
    """
    queryset = League.objects.all()
    serializer_class = LeagueSerializer
    permission_classes = [AllowAny]


class CommunityListCreateView(generics.ListCreateAPIView):
    """
    GET /api/communities/ - List all communities with optional league filter
    POST /api/communities/ - Create a new community (admin only)
    """
    serializer_class = CommunitySerializer

    def get_permissions(self):
        """Community managers and admins for POST, allow read-only for unauthenticated"""
        if self.request.method == 'POST':
            return [IsCommunityManager()]
        return [AllowReadOnly()]

    def get_queryset(self):
        """
        Get communities with optional league filter.
        Excludes private communities for non-members.
        """
        queryset = Community.objects.select_related('league').all()

        # Filter by league if provided
        league_code = self.request.query_params.get('league', None)
        if league_code:
            queryset = queryset.filter(league__code=league_code)

        # Search by name
        search = self.request.query_params.get('search', None)
        if search:
            queryset = queryset.filter(
                Q(name__icontains=search) | Q(description__icontains=search)
            )

        # Filter by privacy type if provided
        is_private = self.request.query_params.get('is_private', None)
        if is_private is not None:
            if is_private.lower() == 'true':
                queryset = queryset.filter(is_private=True)
            elif is_private.lower() == 'false':
                queryset = queryset.filter(is_private=False)

        # Filter private communities for non-members
        if self.request.user.is_authenticated:
            # Show public communities OR private communities where user is a member OR created by user
            queryset = queryset.filter(
                Q(is_private=False) | 
                Q(memberships__user=self.request.user) |
                Q(created_by=self.request.user)
            ).distinct()
        else:
            # Show only public communities for unauthenticated users
            queryset = queryset.filter(is_private=False)

        return queryset

    def perform_create(self, serializer):
        """Set the creator when creating a community"""
        serializer.save(created_by=self.request.user)


class CommunityDetailView(generics.RetrieveUpdateAPIView):
    """
    GET /api/communities/{slug}/ - Get community details
    PUT /api/communities/{slug}/ - Update community (community managers)
    """
    queryset = Community.objects.select_related('league').all()
    lookup_field = 'slug'

    def get_permissions(self):
        """Community managers for PUT, allow read-only for unauthenticated"""
        if self.request.method in ['PUT', 'PATCH']:
            return [IsCommunityManager()]
        return [AllowReadOnly()]

    def get_serializer_class(self):
        """Use detailed serializer for GET, basic for PUT"""
        if self.request.method == 'GET':
            return CommunityDetailSerializer
        return CommunitySerializer

    def get_serializer_context(self):
        """Add request to serializer context for can_join and join_request_status"""
        context = super().get_serializer_context()
        context['request'] = self.request
        return context




class CommunityPostsView(generics.ListAPIView):
    """
    GET /api/communities/{slug}/posts/ - Get posts for a specific community
    """
    permission_classes = [AllowReadOnly]

    def get_queryset(self):
        """Get posts for the specified community"""
        from content.models import Post
        slug = self.kwargs.get('slug')
        return Post.objects.filter(
            community__slug=slug
        ).select_related(
            'author',
            'community'
        ).prefetch_related(
            'hashtags',
            'league_tags'
        ).order_by('-created_at')

    def get_serializer_class(self):
        """Import and return PostSerializer"""
        from content.serializers import PostSerializer
        return PostSerializer

    def list(self, request, *args, **kwargs):
        """Override to check if community exists and access control for private communities"""
        slug = self.kwargs.get('slug')
        try:
            community = Community.objects.get(slug=slug)
        except Community.DoesNotExist:
            return Response(
                {'error': 'Community not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Check access for private communities
        if community.is_private:
            # Unauthenticated users cannot access private community posts
            if not request.user.is_authenticated:
                return Response(
                    {'error': 'This is a private community. Request to join to access content'},
                    status=status.HTTP_403_FORBIDDEN
                )
            
            # Check if user is the creator or a member
            is_creator = community.created_by == request.user
            is_member = CommunityMembership.objects.filter(
                user=request.user,
                community=community
            ).exists()
            
            if not is_creator and not is_member:
                return Response(
                    {'error': 'This is a private community. Request to join to access content'},
                    status=status.HTTP_403_FORBIDDEN
                )

        return super().list(request, *args, **kwargs)


class CommunityJoinView(generics.CreateAPIView):
    """
    POST /api/communities/{slug}/join/ - Join a community
    """
    permission_classes = [IsAuthenticated]

    def create(self, request, *args, **kwargs):
        """Join a community"""
        slug = self.kwargs.get('slug')

        try:
            community = Community.objects.get(slug=slug)
        except Community.DoesNotExist:
            return Response(
                {'error': 'Community not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Check if community is private
        if community.is_private:
            return Response(
                {'error': 'This community is private. Use the request-join endpoint instead'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Check if already a member
        if CommunityMembership.objects.filter(
            user=request.user,
            community=community
        ).exists():
            return Response(
                {'error': 'Already a member of this community'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Create membership
        CommunityMembership.objects.create(
            user=request.user,
            community=community
        )

        # Increment member count
        community.member_count += 1
        community.save(update_fields=['member_count'])

        return Response(
            {
                'message': 'Successfully joined community',
                'community': CommunitySerializer(community, context={'request': request}).data
            },
            status=status.HTTP_201_CREATED
        )


class CommunityLeaveView(generics.DestroyAPIView):
    """
    DELETE /api/communities/{slug}/leave/ - Leave a community
    """
    permission_classes = [IsAuthenticated]

    def destroy(self, request, *args, **kwargs):
        """Leave a community"""
        slug = self.kwargs.get('slug')

        try:
            community = Community.objects.get(slug=slug)
        except Community.DoesNotExist:
            return Response(
                {'error': 'Community not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Check if member
        try:
            membership = CommunityMembership.objects.get(
                user=request.user,
                community=community
            )
        except CommunityMembership.DoesNotExist:
            return Response(
                {'error': 'Not a member of this community'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Delete membership
        membership.delete()

        # Decrement member count
        if community.member_count > 0:
            community.member_count -= 1
            community.save(update_fields=['member_count'])

        return Response(
            {'message': 'Successfully left community'},
            status=status.HTTP_200_OK
        )


class UserCommunitiesView(generics.ListAPIView):
    """
    GET /api/communities/my-communities/ - Get user's joined communities
    """
    permission_classes = [IsAuthenticated]
    serializer_class = CommunitySerializer

    def get_queryset(self):
        """Get communities the user is a member of"""
        return Community.objects.filter(
            memberships__user=self.request.user
        ).select_related('league').order_by('-memberships__joined_at')


class CommunityMembersView(generics.ListAPIView):
    """
    GET /api/communities/{slug}/members/ - Get list of community members
    Community managers only
    """
    permission_classes = [IsCommunityManager]
    serializer_class = CommunityMembershipSerializer

    def get_queryset(self):
        """Get all members of the specified community"""
        slug = self.kwargs.get('slug')
        return CommunityMembership.objects.filter(
            community__slug=slug
        ).select_related('user', 'community').order_by('-joined_at')

    def list(self, request, *args, **kwargs):
        """Override to check if community exists"""
        slug = self.kwargs.get('slug')
        try:
            Community.objects.get(slug=slug)
        except Community.DoesNotExist:
            return Response(
                {'error': 'Community not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        return super().list(request, *args, **kwargs)


class CommunityDeleteView(generics.DestroyAPIView):
    """
    DELETE /api/communities/{slug}/ - Delete a community
    Community managers only
    """
    permission_classes = [IsCommunityManager]
    queryset = Community.objects.all()
    lookup_field = 'slug'

    def destroy(self, request, *args, **kwargs):
        """Delete a community"""
        community = self.get_object()
        community_name = community.name

        # Delete the community (cascading will handle related objects)
        self.perform_destroy(community)

        return Response(
            {'message': f'Community "{community_name}" deleted successfully'},
            status=status.HTTP_200_OK
        )


class CommunityPostModerationView(generics.DestroyAPIView):
    """
    DELETE /api/communities/{slug}/posts/{post_id}/ - Delete a post
    Community managers only
    """
    permission_classes = [IsCommunityManager]

    def destroy(self, request, *args, **kwargs):
        """Delete a post from a community"""
        from content.models import Post

        slug = self.kwargs.get('slug')
        post_id = self.kwargs.get('post_id')

        try:
            community = Community.objects.get(slug=slug)
        except Community.DoesNotExist:
            return Response(
                {'error': 'Community not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        try:
            post = Post.objects.get(id=post_id, community=community)
        except Post.DoesNotExist:
            return Response(
                {'error': 'Post not found in this community'},
                status=status.HTTP_404_NOT_FOUND
            )

        post.delete()

        return Response(
            {'message': 'Post deleted successfully'},
            status=status.HTTP_200_OK
        )


class JoinRequestCreateView(generics.CreateAPIView):
    """
    POST /api/communities/{slug}/request-join/ - Create a join request for a private community
    """
    permission_classes = [IsAuthenticated]
    serializer_class = JoinRequestSerializer

    def create(self, request, *args, **kwargs):
        """Create a join request for a private community"""
        slug = self.kwargs.get('slug')

        # Validate community exists
        try:
            community = Community.objects.get(slug=slug)
        except Community.DoesNotExist:
            return Response(
                {'error': 'Community not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Validate community is private
        if not community.is_private:
            return Response(
                {'error': 'This community is public. Use the join endpoint instead'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Check for existing membership
        if CommunityMembership.objects.filter(
            user=request.user,
            community=community
        ).exists():
            return Response(
                {'error': 'You are already a member of this community'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Check for existing pending join request
        existing_request = JoinRequest.objects.filter(
            user=request.user,
            community=community,
            status='pending'
        ).first()

        if existing_request:
            return Response(
                {'error': 'You already have a pending join request for this community'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Create join request with pending status
        join_request = JoinRequest.objects.create(
            user=request.user,
            community=community,
            status='pending'
        )

        # Send notification to community creator
        if community.created_by:
            create_join_request_notification(
                community_creator=community.created_by,
                requester=request.user,
                community=community
            )

        # Return success response with request details
        serializer = self.get_serializer(join_request)
        return Response(
            {
                'message': 'Join request submitted successfully',
                'join_request': serializer.data
            },
            status=status.HTTP_201_CREATED
        )


class JoinRequestListView(generics.ListAPIView):
    """
    GET /api/communities/{slug}/join-requests/ - List pending join requests for a community
    Community creator only
    """
    permission_classes = [IsAuthenticated]
    serializer_class = JoinRequestSerializer

    def get_queryset(self):
        """Return only pending requests for communities created by authenticated user"""
        slug = self.kwargs.get('slug')
        return JoinRequest.objects.filter(
            community__slug=slug,
            community__created_by=self.request.user,
            status='pending'
        ).select_related('user', 'community').order_by('-created_at')

    def list(self, request, *args, **kwargs):
        """Override to check if community exists and user is creator"""
        slug = self.kwargs.get('slug')
        
        try:
            community = Community.objects.get(slug=slug)
        except Community.DoesNotExist:
            return Response(
                {'error': 'Community not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Implement permission check for community creator
        if community.created_by != request.user:
            return Response(
                {'error': 'Only the community creator can view join requests'},
                status=status.HTTP_403_FORBIDDEN
            )

        return super().list(request, *args, **kwargs)


class JoinRequestApproveView(generics.GenericAPIView):
    """
    POST /api/communities/join-requests/{id}/approve/ - Approve a join request
    Community creator only
    """
    permission_classes = [IsAuthenticated]
    serializer_class = JoinRequestSerializer

    def post(self, request, *args, **kwargs):
        """Approve a join request"""
        request_id = self.kwargs.get('pk')

        # Get join request
        try:
            join_request = JoinRequest.objects.select_related(
                'user', 'community', 'community__created_by'
            ).get(id=request_id)
        except JoinRequest.DoesNotExist:
            return Response(
                {'error': 'Join request not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Validate user is community creator
        if join_request.community.created_by != request.user:
            return Response(
                {'error': 'Only the community creator can approve join requests'},
                status=status.HTTP_403_FORBIDDEN
            )

        # Check if request is still pending
        if join_request.status != 'pending':
            return Response(
                {'error': f'This join request has already been {join_request.status}'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Update join request status to approved
        join_request.status = 'approved'
        join_request.save(update_fields=['status', 'updated_at'])

        # Create CommunityMembership record
        CommunityMembership.objects.get_or_create(
            user=join_request.user,
            community=join_request.community
        )

        # Increment community member_count
        join_request.community.member_count += 1
        join_request.community.save(update_fields=['member_count'])

        # Send notification to requester
        create_join_request_approved_notification(
            requester=join_request.user,
            community=join_request.community
        )

        serializer = self.get_serializer(join_request)
        return Response(
            {
                'message': 'Join request approved successfully',
                'join_request': serializer.data
            },
            status=status.HTTP_200_OK
        )


class JoinRequestRejectView(generics.GenericAPIView):
    """
    POST /api/communities/join-requests/{id}/reject/ - Reject a join request
    Community creator only
    """
    permission_classes = [IsAuthenticated]
    serializer_class = JoinRequestSerializer

    def post(self, request, *args, **kwargs):
        """Reject a join request"""
        request_id = self.kwargs.get('pk')

        # Get join request
        try:
            join_request = JoinRequest.objects.select_related(
                'user', 'community', 'community__created_by'
            ).get(id=request_id)
        except JoinRequest.DoesNotExist:
            return Response(
                {'error': 'Join request not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Validate user is community creator
        if join_request.community.created_by != request.user:
            return Response(
                {'error': 'Only the community creator can reject join requests'},
                status=status.HTTP_403_FORBIDDEN
            )

        # Check if request is still pending
        if join_request.status != 'pending':
            return Response(
                {'error': f'This join request has already been {join_request.status}'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Update join request status to rejected
        join_request.status = 'rejected'
        join_request.save(update_fields=['status', 'updated_at'])

        # Send notification to requester
        create_join_request_rejected_notification(
            requester=join_request.user,
            community=join_request.community
        )

        serializer = self.get_serializer(join_request)
        return Response(
            {
                'message': 'Join request rejected',
                'join_request': serializer.data
            },
            status=status.HTTP_200_OK
        )


class UserJoinRequestsView(generics.ListAPIView):
    """
    GET /api/communities/my-join-requests/ - Get authenticated user's join requests across all communities
    """
    permission_classes = [IsAuthenticated]
    serializer_class = JoinRequestSerializer

    def get_queryset(self):
        """Return authenticated user's join requests across all communities"""
        return JoinRequest.objects.filter(
            user=self.request.user
        ).select_related('user', 'community').order_by('-created_at')


class CommunityRemoveMemberView(generics.DestroyAPIView):
    """
    DELETE /api/communities/{slug}/members/{user_id}/ - Remove a member from a community
    Community creator only
    """
    permission_classes = [IsAuthenticated]

    def destroy(self, request, *args, **kwargs):
        """Remove a member from a community"""
        slug = self.kwargs.get('slug')
        user_id = self.kwargs.get('user_id')

        # Get community
        try:
            community = Community.objects.get(slug=slug)
        except Community.DoesNotExist:
            return Response(
                {'error': 'Community not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Validate user is community creator
        if community.created_by != request.user:
            return Response(
                {'error': 'Only the community creator can remove members'},
                status=status.HTTP_403_FORBIDDEN
            )

        # Get membership
        try:
            membership = CommunityMembership.objects.get(
                community=community,
                user_id=user_id
            )
        except CommunityMembership.DoesNotExist:
            return Response(
                {'error': 'User is not a member of this community'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Prevent removing self if creator
        if membership.user == request.user:
            return Response(
                {'error': 'Community creators cannot remove themselves'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Delete membership
        membership.delete()

        # Decrement member count
        if community.member_count > 0:
            community.member_count -= 1
            community.save(update_fields=['member_count'])

        return Response(
            {'message': 'Member removed successfully'},
            status=status.HTTP_200_OK
        )


class CommunityInviteCreateView(generics.CreateAPIView):
    """
    POST /api/communities/{slug}/invites/ - Create invitations for a community
    Community creator only
    """
    permission_classes = [IsAuthenticated]
    serializer_class = CommunityInviteSerializer

    def create(self, request, *args, **kwargs):
        """Create invitations for a community"""
        from .models import CommunityInvite
        import secrets
        from datetime import timedelta
        from django.utils import timezone

        slug = self.kwargs.get('slug')

        # Get community
        try:
            community = Community.objects.get(slug=slug)
        except Community.DoesNotExist:
            return Response(
                {'error': 'Community not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Validate user is community creator
        if community.created_by != request.user:
            return Response(
                {'error': 'Only the community creator can send invites'},
                status=status.HTTP_403_FORBIDDEN
            )

        # Get emails from request
        emails = request.data.get('emails', [])
        if not emails or not isinstance(emails, list):
            return Response(
                {'error': 'Please provide a list of email addresses'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Create invites
        created_invites = []
        errors = []

        for email in emails:
            # Check if already invited
            existing_invite = CommunityInvite.objects.filter(
                community=community,
                email=email,
                status='pending'
            ).first()

            if existing_invite:
                errors.append(f'{email} has already been invited')
                continue

            # Check if already a member
            user = User.objects.filter(email=email).first()
            if user and CommunityMembership.objects.filter(user=user, community=community).exists():
                errors.append(f'{email} is already a member')
                continue

            # Create invite
            token = secrets.token_urlsafe(32)
            expires_at = timezone.now() + timedelta(days=7)

            invite = CommunityInvite.objects.create(
                community=community,
                invited_by=request.user,
                email=email,
                user=user,
                token=token,
                expires_at=expires_at
            )

            # Send notification if user exists
            if user:
                create_notification(
                    user=user,
                    notification_type='community_invite',
                    title=f'Invitation to {community.name}',
                    message=f'{request.user.username} invited you to join {community.name}',
                    link=f'/communities/invite/{token}/'
                )

            created_invites.append(invite)

        # Serialize created invites
        serializer = self.get_serializer(created_invites, many=True)

        return Response(
            {
                'message': f'{len(created_invites)} invitation(s) sent',
                'invites': serializer.data,
                'errors': errors
            },
            status=status.HTTP_201_CREATED
        )


class CommunityInviteListView(generics.ListAPIView):
    """
    GET /api/communities/{slug}/invites/ - List invitations for a community
    Community creator only
    """
    permission_classes = [IsAuthenticated]
    serializer_class = CommunityInviteSerializer

    def get_queryset(self):
        """Return invites for the community"""
        from .models import CommunityInvite
        slug = self.kwargs.get('slug')
        return CommunityInvite.objects.filter(
            community__slug=slug,
            community__created_by=self.request.user
        ).select_related('community', 'invited_by', 'user').order_by('-created_at')


class UserInvitesView(generics.ListAPIView):
    """
    GET /api/communities/my-invites/ - Get authenticated user's pending invites
    """
    permission_classes = [IsAuthenticated]
    serializer_class = CommunityInviteSerializer

    def get_queryset(self):
        """Return authenticated user's pending invites"""
        from .models import CommunityInvite
        return CommunityInvite.objects.filter(
            user=self.request.user,
            status='pending'
        ).select_related('community', 'invited_by').order_by('-created_at')


class InviteAcceptView(generics.GenericAPIView):
    """
    POST /api/communities/invites/{token}/accept/ - Accept an invitation
    """
    permission_classes = [IsAuthenticated]
    serializer_class = CommunityInviteSerializer

    def post(self, request, *args, **kwargs):
        """Accept an invitation"""
        from .models import CommunityInvite
        from django.utils import timezone

        token = self.kwargs.get('token')

        # Get invite
        try:
            invite = CommunityInvite.objects.select_related('community', 'invited_by').get(token=token)
        except CommunityInvite.DoesNotExist:
            return Response(
                {'error': 'Invitation not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Check if invite is for the current user
        if invite.user != request.user and invite.email != request.user.email:
            return Response(
                {'error': 'This invitation is not for you'},
                status=status.HTTP_403_FORBIDDEN
            )

        # Check if invite is still pending
        if invite.status != 'pending':
            return Response(
                {'error': f'This invitation has already been {invite.status}'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Check if invite has expired
        if invite.expires_at < timezone.now():
            invite.status = 'expired'
            invite.save(update_fields=['status', 'updated_at'])
            return Response(
                {'error': 'This invitation has expired'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Check if already a member
        if CommunityMembership.objects.filter(user=request.user, community=invite.community).exists():
            invite.status = 'accepted'
            invite.save(update_fields=['status', 'updated_at'])
            return Response(
                {'error': 'You are already a member of this community'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Accept invite
        invite.status = 'accepted'
        invite.user = request.user
        invite.save(update_fields=['status', 'user', 'updated_at'])

        # Create membership
        CommunityMembership.objects.create(
            user=request.user,
            community=invite.community
        )

        # Increment member count
        invite.community.member_count += 1
        invite.community.save(update_fields=['member_count'])

        # Notify the inviter
        create_notification(
            user=invite.invited_by,
            notification_type='invite_accepted',
            title=f'{request.user.username} accepted your invitation',
            message=f'{request.user.username} joined {invite.community.name}',
            link=f'/communities/{invite.community.slug}/'
        )

        serializer = self.get_serializer(invite)
        return Response(
            {
                'message': 'Invitation accepted successfully',
                'invite': serializer.data
            },
            status=status.HTTP_200_OK
        )


class InviteDeclineView(generics.GenericAPIView):
    """
    POST /api/communities/invites/{token}/decline/ - Decline an invitation
    """
    permission_classes = [IsAuthenticated]
    serializer_class = CommunityInviteSerializer

    def post(self, request, *args, **kwargs):
        """Decline an invitation"""
        from .models import CommunityInvite

        token = self.kwargs.get('token')

        # Get invite
        try:
            invite = CommunityInvite.objects.get(token=token)
        except CommunityInvite.DoesNotExist:
            return Response(
                {'error': 'Invitation not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Check if invite is for the current user
        if invite.user != request.user and invite.email != request.user.email:
            return Response(
                {'error': 'This invitation is not for you'},
                status=status.HTTP_403_FORBIDDEN
            )

        # Check if invite is still pending
        if invite.status != 'pending':
            return Response(
                {'error': f'This invitation has already been {invite.status}'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Decline invite
        invite.status = 'declined'
        invite.save(update_fields=['status', 'updated_at'])

        serializer = self.get_serializer(invite)
        return Response(
            {
                'message': 'Invitation declined',
                'invite': serializer.data
            },
            status=status.HTTP_200_OK
        )


class JoinLinkCreateView(generics.CreateAPIView):
    """
    POST /api/communities/{slug}/join-link/ - Create or get join link for a community
    Community creator only
    """
    permission_classes = [IsAuthenticated]
    serializer_class = CommunityJoinLinkSerializer

    def create(self, request, *args, **kwargs):
        """Create or get join link for a community"""
        from .models import CommunityJoinLink
        import secrets

        slug = self.kwargs.get('slug')

        # Get community
        try:
            community = Community.objects.get(slug=slug)
        except Community.DoesNotExist:
            return Response(
                {'error': 'Community not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Validate user is community creator
        if community.created_by != request.user:
            return Response(
                {'error': 'Only the community creator can create join links'},
                status=status.HTTP_403_FORBIDDEN
            )

        # Check if link already exists
        existing_link = CommunityJoinLink.objects.filter(community=community).first()
        if existing_link:
            serializer = self.get_serializer(existing_link)
            return Response(
                {
                    'message': 'Join link already exists',
                    'join_link': serializer.data
                },
                status=status.HTTP_200_OK
            )

        # Create new link
        token = secrets.token_urlsafe(32)
        join_link = CommunityJoinLink.objects.create(
            community=community,
            token=token,
            created_by=request.user,
            is_active=request.data.get('is_active', True),
            max_uses=request.data.get('max_uses'),
            expires_at=request.data.get('expires_at')
        )

        serializer = self.get_serializer(join_link)
        return Response(
            {
                'message': 'Join link created successfully',
                'join_link': serializer.data
            },
            status=status.HTTP_201_CREATED
        )


class JoinLinkDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET /api/communities/{slug}/join-link/ - Get join link for a community
    PUT /api/communities/{slug}/join-link/ - Update join link
    DELETE /api/communities/{slug}/join-link/ - Delete join link
    Community creator only
    """
    permission_classes = [IsAuthenticated]
    serializer_class = CommunityJoinLinkSerializer

    def get_object(self):
        """Get join link for the community"""
        from .models import CommunityJoinLink
        slug = self.kwargs.get('slug')
        try:
            community = Community.objects.get(slug=slug)
        except Community.DoesNotExist:
            raise Response(
                {'error': 'Community not found'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Validate user is community creator
        if community.created_by != self.request.user:
            raise Response(
                {'error': 'Only the community creator can manage join links'},
                status=status.HTTP_403_FORBIDDEN
            )

        try:
            return CommunityJoinLink.objects.get(community=community)
        except CommunityJoinLink.DoesNotExist:
            raise Response(
                {'error': 'Join link not found'},
                status=status.HTTP_404_NOT_FOUND
            )


class JoinViaLinkView(generics.CreateAPIView):
    """
    POST /api/communities/join/{token}/ - Join a community via invite link
    """
    permission_classes = [IsAuthenticated]

    def create(self, request, *args, **kwargs):
        """Join a community via invite link"""
        from .models import CommunityJoinLink

        token = self.kwargs.get('token')

        # Get join link
        try:
            join_link = CommunityJoinLink.objects.select_related('community').get(token=token)
        except CommunityJoinLink.DoesNotExist:
            return Response(
                {'error': 'Invalid join link'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Check if link is valid
        if not join_link.is_valid():
            return Response(
                {'error': 'This join link is no longer valid'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Check if already a member
        if CommunityMembership.objects.filter(user=request.user, community=join_link.community).exists():
            return Response(
                {'error': 'You are already a member of this community'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Create membership
        CommunityMembership.objects.create(
            user=request.user,
            community=join_link.community
        )

        # Increment member count
        join_link.community.member_count += 1
        join_link.community.save(update_fields=['member_count'])

        # Increment use count
        join_link.use_count += 1
        join_link.save(update_fields=['use_count'])

        # Notify community creator
        if join_link.community.created_by:
            create_notification(
                user=join_link.community.created_by,
                notification_type='member_joined',
                title=f'{request.user.username} joined your community',
                message=f'{request.user.username} joined {join_link.community.name} via invite link',
                link=f'/communities/{join_link.community.slug}/'
            )

        from .serializers import CommunitySerializer
        serializer = CommunitySerializer(join_link.community, context={'request': request})
        return Response(
            {
                'message': 'Successfully joined community',
                'community': serializer.data
            },
            status=status.HTTP_201_CREATED
        )
