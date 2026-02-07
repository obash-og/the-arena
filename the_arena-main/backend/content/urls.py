"""
URL configuration for content app.
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import PostViewSet, CommentViewSet, HashtagViewSet, SearchSuggestionsView, QuotePostViewSet, PostDetailView

router = DefaultRouter()
router.register(r'posts', PostViewSet, basename='post')
router.register(r'comments', CommentViewSet, basename='comment')
router.register(r'hashtags', HashtagViewSet, basename='hashtag')
router.register(r'quote-posts', QuotePostViewSet, basename='quotepost')

urlpatterns = [
    path('search/suggestions/', SearchSuggestionsView.as_view(), name='search-suggestions'),
    path('posts/<int:pk>/detail/', PostDetailView.as_view(), name='post-detail-og'),
    path('', include(router.urls)),
]
