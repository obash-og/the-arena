"""
Views for the pages application.
"""
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAdminUser, AllowAny
from rest_framework.pagination import PageNumberPagination
from .models import Page
from .serializers import PageSerializer, PageListSerializer, PageAdminSerializer


class PagePagination(PageNumberPagination):
    """
    Pagination class for page listings.
    Default page size of 20, maximum of 100.
    """
    page_size = 20
    page_size_query_param = 'page_size'
    max_page_size = 100


class PageViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Page CRUD operations.
    
    Provides:
    - List: GET /api/pages/ - List all published pages (or all for admins)
    - Retrieve: GET /api/pages/{slug}/ - Get a single page by slug
    - Create: POST /api/pages/ - Create a new page (admin only)
    - Update: PUT/PATCH /api/pages/{slug}/ - Update a page (admin only)
    - Delete: DELETE /api/pages/{slug}/ - Delete a page (admin only)
    - Preview: GET /api/pages/{slug}/preview/ - Preview unpublished page (admin only)
    """
    queryset = Page.objects.all()
    lookup_field = 'slug'
    pagination_class = PagePagination

    def get_serializer_class(self):
        """
        Return appropriate serializer based on action.
        - List: PageListSerializer (with excerpt)
        - Retrieve/Preview: PageSerializer (full details)
        - Create/Update: PageAdminSerializer (with validation)
        """
        if self.action == 'list':
            return PageListSerializer
        elif self.action in ['create', 'update', 'partial_update']:
            return PageAdminSerializer
        return PageSerializer

    def get_permissions(self):
        """
        Custom permission logic:
        - List and retrieve: AllowAny for published pages
        - Create, update, delete: IsAdminUser
        - Preview: IsAdminUser
        """
        if self.action in ['list', 'retrieve']:
            # Public access for published pages
            # Admin check happens in get_queryset and retrieve methods
            return [AllowAny()]
        else:
            # Admin only for write operations and preview
            return [IsAdminUser()]

    def get_queryset(self):
        """
        Filter queryset based on user permissions.
        - Admin users: See all pages
        - Regular users: See only published pages
        """
        queryset = Page.objects.all().order_by('-updated_at')
        
        # Admin users see all pages
        if self.request.user.is_authenticated and self.request.user.is_staff:
            return queryset
        
        # Regular users see only published pages
        return queryset.filter(is_published=True)

    def retrieve(self, request, *args, **kwargs):
        """
        Retrieve a single page by slug.
        Returns 404 for unpublished pages if user is not admin.
        """
        try:
            instance = self.get_object()
        except Page.DoesNotExist:
            return Response(
                {'error': 'Page not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Check if page is published or user is admin
        if not instance.is_published:
            if not (request.user.is_authenticated and request.user.is_staff):
                return Response(
                    {'error': 'Page not found'},
                    status=status.HTTP_404_NOT_FOUND
                )
        
        serializer = self.get_serializer(instance)
        return Response(serializer.data)

    @action(detail=True, methods=['get'], permission_classes=[IsAdminUser])
    def preview(self, request, slug=None):
        """
        Preview an unpublished page.
        Admin only endpoint for reviewing content before publishing.
        """
        try:
            # Get page without filtering by published status
            page = Page.objects.get(slug=slug)
        except Page.DoesNotExist:
            return Response(
                {'error': 'Page not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        serializer = PageSerializer(page)
        return Response(serializer.data)
