from rest_framework import serializers
from .models import League, Community, CommunityMembership, JoinRequest, CommunityInvite, CommunityJoinLink
from users.serializers import PublicUserSerializer


class LeagueSerializer(serializers.ModelSerializer):
    """
    Serializer for League model.
    Provides basic league information.
    """
    class Meta:
        model = League
        fields = ['id', 'code', 'name', 'logo']
        read_only_fields = ['id']


class CommunitySerializer(serializers.ModelSerializer):
    """
    Serializer for Community model with nested league data.
    Used for listing communities.
    """
    league = LeagueSerializer(read_only=True)
    league_id = serializers.PrimaryKeyRelatedField(
        queryset=League.objects.all(),
        source='league',
        write_only=True
    )
    is_member = serializers.SerializerMethodField()
    is_private = serializers.BooleanField(default=False)
    can_join = serializers.SerializerMethodField()
    join_request_status = serializers.SerializerMethodField()
    is_creator = serializers.SerializerMethodField()

    class Meta:
        model = Community
        fields = [
            'id',
            'name',
            'slug',
            'description',
            'logo',
            'league',
            'league_id',
            'member_count',
            'is_member',
            'is_private',
            'can_join',
            'join_request_status',
            'is_creator',
            'created_at',
        ]
        read_only_fields = ['id', 'slug', 'member_count', 'created_at']

    def get_is_member(self, obj):
        """Check if the current user is a member of this community"""
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return CommunityMembership.objects.filter(
                user=request.user,
                community=obj
            ).exists()
        return False

    def get_can_join(self, obj):
        """Determine if user can join directly or needs to request"""
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return False
        
        # Already a member
        if obj.memberships.filter(user=request.user).exists():
            return False
            
        # Public communities allow direct join
        if not obj.is_private:
            return True
            
        # Private communities require request
        return False
    
    def get_join_request_status(self, obj):
        """Get status of user's join request if exists"""
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return None
            
        join_request = JoinRequest.objects.filter(
            user=request.user,
            community=obj
        ).first()
        
        return join_request.status if join_request else None

    def get_is_creator(self, obj):
        """Check if the current user is the creator of this community"""
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.created_by == request.user
        return False


class CommunityDetailSerializer(CommunitySerializer):
    """
    Detailed serializer for Community model.
    Includes additional fields for community detail view.
    """
    created_by = serializers.SerializerMethodField()
    recent_members = serializers.SerializerMethodField()

    class Meta(CommunitySerializer.Meta):
        fields = CommunitySerializer.Meta.fields + [
            'created_by',
            'recent_members',
            'updated_at',
        ]
        read_only_fields = CommunitySerializer.Meta.read_only_fields + ['updated_at']

    def get_created_by(self, obj):
        """Get creator information"""
        if obj.created_by:
            return {
                'id': obj.created_by.id,
                'username': obj.created_by.username,
                'profile_picture': obj.created_by.profile_picture.url if obj.created_by.profile_picture else None,
            }
        return None

    def get_recent_members(self, obj):
        """Get recent members (up to 5)"""
        recent_memberships = obj.memberships.select_related('user').order_by('-joined_at')[:5]
        return [
            {
                'id': membership.user.id,
                'username': membership.user.username,
                'profile_picture': membership.user.profile_picture.url if membership.user.profile_picture else None,
            }
            for membership in recent_memberships
        ]


class CommunityMembershipSerializer(serializers.ModelSerializer):
    """
    Serializer for CommunityMembership model.
    """
    user = serializers.SerializerMethodField()
    community = serializers.SerializerMethodField()

    class Meta:
        model = CommunityMembership
        fields = ['id', 'user', 'community', 'joined_at']
        read_only_fields = ['id', 'joined_at']

    def get_user(self, obj):
        """Get user information"""
        return {
            'id': obj.user.id,
            'username': obj.user.username,
            'profile_picture': obj.user.profile_picture.url if obj.user.profile_picture else None,
        }

    def get_community(self, obj):
        """Get community information"""
        return {
            'id': obj.community.id,
            'name': obj.community.name,
            'slug': obj.community.slug,
            'logo': obj.community.logo.url if obj.community.logo else None,
        }


class JoinRequestSerializer(serializers.ModelSerializer):
    """
    Serializer for JoinRequest model.
    Used for managing join requests to private communities.
    """
    user = PublicUserSerializer(read_only=True)
    community = CommunitySerializer(read_only=True)

    class Meta:
        model = JoinRequest
        fields = ['id', 'user', 'community', 'status', 'created_at', 'updated_at']
        read_only_fields = ['id', 'status', 'created_at', 'updated_at']


class CommunityInviteSerializer(serializers.ModelSerializer):
    """
    Serializer for CommunityInvite model.
    Used for managing community invitations.
    """
    community = CommunitySerializer(read_only=True)
    invited_by = PublicUserSerializer(read_only=True)
    user = PublicUserSerializer(read_only=True)

    class Meta:
        model = CommunityInvite
        fields = ['id', 'community', 'invited_by', 'email', 'user', 'status', 'token', 'expires_at', 'created_at', 'updated_at']
        read_only_fields = ['id', 'token', 'user', 'status', 'created_at', 'updated_at']


class CommunityJoinLinkSerializer(serializers.ModelSerializer):
    """
    Serializer for CommunityJoinLink model.
    Used for managing shareable join links.
    """
    community = CommunitySerializer(read_only=True)
    created_by = PublicUserSerializer(read_only=True)
    is_valid = serializers.SerializerMethodField()
    full_url = serializers.SerializerMethodField()

    class Meta:
        model = CommunityJoinLink
        fields = ['id', 'community', 'token', 'is_active', 'max_uses', 'use_count', 'expires_at', 'created_by', 'is_valid', 'full_url', 'created_at', 'updated_at']
        read_only_fields = ['id', 'token', 'use_count', 'created_at', 'updated_at']

    def get_is_valid(self, obj):
        """Check if the link is still valid"""
        return obj.is_valid()

    def get_full_url(self, obj):
        """Generate the full URL for the join link"""
        request = self.context.get('request')
        if request:
            return request.build_absolute_uri(f'/communities/join/{obj.token}/')
        return f'/communities/join/{obj.token}/'
