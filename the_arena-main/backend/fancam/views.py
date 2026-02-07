from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from django.utils import timezone
from datetime import timedelta
from .models import FanCamContent, FanCamReaction
from .serializers import FanCamContentSerializer, FanCamReactionSerializer
from .utils import is_game_available_for_fancam, get_availability_status, get_availability_window
from gamification.models import Game
from gamification.serializers import GameSerializer


class FanCamViewSet(viewsets.ModelViewSet):
    """ViewSet for fan-cam content"""
    serializer_class = FanCamContentSerializer
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]
    queryset = FanCamContent.objects.all()

    def get_queryset(self):
        """Filter queryset based on action and availability window"""
        queryset = FanCamContent.objects.select_related('user', 'game').prefetch_related('reactions')
        
        # Filter by game if provided
        game_id = self.request.query_params.get('game_id')
        if game_id:
            queryset = queryset.filter(game_id=game_id)
        
        # Filter content to only include items from games within their availability windows
        now = timezone.now()
        available_games = []
        
        # Get all unique games from the queryset
        games = Game.objects.filter(
            id__in=queryset.values_list('game_id', flat=True).distinct()
        )
        
        # Check each game's availability
        for game in games:
            if is_game_available_for_fancam(game):
                available_games.append(game.id)
        
        # Filter queryset to only include content from available games
        if available_games:
            queryset = queryset.filter(game_id__in=available_games)
        else:
            # No games are available, return empty queryset
            queryset = queryset.none()
        
        return queryset.order_by('-created_at')

    def create(self, request, *args, **kwargs):
        """Upload fan-cam content"""
        # Validate required fields
        game_id = request.data.get('game')
        content_type = request.data.get('content_type')
        media_file = request.FILES.get('media_file')

        if not game_id:
            return Response(
                {'error': 'Game ID is required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not content_type:
            return Response(
                {'error': 'Content type is required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not media_file:
            return Response(
                {'error': 'Media file is required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Validate game exists
        try:
            game = Game.objects.get(id=game_id)
        except Game.DoesNotExist:
            return Response(
                {'error': 'Game not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Check if game is within availability window
        if not is_game_available_for_fancam(game):
            availability = get_availability_status(game)
            return Response(
                {
                    'error': 'Fan Cam is not available for this game',
                    'availability': availability
                },
                status=status.HTTP_403_FORBIDDEN
            )

        # Create serializer with data
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        # Save with user
        serializer.save(user=request.user, game=game)

        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['get'], url_path='game/(?P<game_id>[^/.]+)')
    def by_game(self, request, game_id=None):
        """Get fan-cam content for a specific game"""
        try:
            game = Game.objects.get(id=game_id)
        except Game.DoesNotExist:
            return Response(
                {'error': 'Game not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        # Check if game is within availability window
        if not is_game_available_for_fancam(game):
            availability = get_availability_status(game)
            return Response(
                {
                    'message': 'Fan Cam content is not available for this game',
                    'availability': availability,
                    'results': []
                },
                status=status.HTTP_200_OK
            )

        queryset = self.get_queryset().filter(game=game)
        page = self.paginate_queryset(queryset)
        
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)

        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def available_games(self, request):
        """Get games that are currently within their FanCam availability window"""
        # Get all games
        all_games = Game.objects.all().order_by('kickoff_time')
        
        # Filter to only available games
        available_games = []
        for game in all_games:
            if is_game_available_for_fancam(game):
                available_games.append(game)
        
        # Return empty list with message if no games are available
        if not available_games:
            return Response(
                {
                    'message': 'No games are currently available for Fan Cam',
                    'results': []
                },
                status=status.HTTP_200_OK
            )
        
        # Serialize available games
        serializer = GameSerializer(available_games, many=True)
        return Response(serializer.data)

    @action(detail=True, methods=['post'], parser_classes=[JSONParser])
    def react(self, request, pk=None):
        """React to fan-cam content"""
        content = self.get_object()
        reaction_type = request.data.get('reaction_type')

        if not reaction_type:
            return Response(
                {'error': 'Reaction type is required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Check if reaction already exists
        existing_reaction = FanCamReaction.objects.filter(
            user=request.user,
            content=content,
            reaction_type=reaction_type
        ).first()

        if existing_reaction:
            # Remove reaction (toggle off)
            existing_reaction.delete()
            return Response(
                {'message': 'Reaction removed.'},
                status=status.HTTP_200_OK
            )

        # Create new reaction
        reaction_serializer = FanCamReactionSerializer(
            data={'content': content.id, 'reaction_type': reaction_type},
            context={'request': request}
        )
        reaction_serializer.is_valid(raise_exception=True)
        reaction_serializer.save(user=request.user)

        return Response(reaction_serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['get'])
    def live(self, request):
        """Get live fan-cam feed (content from last 3 hours)"""
        # Get content from last 3 hours
        time_threshold = timezone.now() - timedelta(hours=3)
        queryset = self.get_queryset().filter(created_at__gte=time_threshold)

        page = self.paginate_queryset(queryset)
        
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)

        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)
