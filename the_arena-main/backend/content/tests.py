"""
Tests for content management.
"""
import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status
from .models import Post, Comment, Hashtag, PostEngagement, SavedPost
from communities.models import League, Community
from .utils import extract_hashtags, create_or_update_hashtags, link_hashtags_to_post

User = get_user_model()


@pytest.fixture
def api_client():
    """Create API client."""
    return APIClient()


@pytest.fixture
def user(db):
    """Create test user."""
    return User.objects.create_user(
        email='test@example.com',
        password='TestPass123!'
    )


@pytest.fixture
def other_user(db):
    """Create another test user."""
    return User.objects.create_user(
        email='other@example.com',
        password='TestPass123!'
    )


@pytest.fixture
def league(db):
    """Create test league."""
    return League.objects.create(
        code='EPL',
        name='English Premier League'
    )


@pytest.fixture
def community(db, league, user):
    """Create test community."""
    return Community.objects.create(
        name='Test Community',
        slug='test-community',
        description='Test description',
        league=league,
        created_by=user
    )


@pytest.fixture
def text_post(db, user):
    """Create test text post."""
    return Post.objects.create(
        author=user,
        post_type='text',
        content='This is a test post with #hashtag and #testing'
    )


@pytest.mark.django_db
class TestHashtagUtils:
    """Test hashtag utility functions."""
    
    def test_extract_hashtags(self):
        """Test hashtag extraction from text."""
        text = "This is a #test post with #multiple #hashtags"
        hashtags = extract_hashtags(text)
        assert len(hashtags) == 3
        assert 'test' in hashtags
        assert 'multiple' in hashtags
        assert 'hashtags' in hashtags
    
    def test_extract_hashtags_no_duplicates(self):
        """Test that duplicate hashtags are removed."""
        text = "This has #test and #test again"
        hashtags = extract_hashtags(text)
        assert len(hashtags) == 1
        assert hashtags[0] == 'test'
    
    def test_extract_hashtags_empty_text(self):
        """Test extraction from empty text."""
        hashtags = extract_hashtags("")
        assert len(hashtags) == 0
    
    def test_create_or_update_hashtags(self):
        """Test creating and updating hashtag records."""
        hashtag_list = ['test', 'python', 'django']
        hashtags = create_or_update_hashtags(hashtag_list)
        
        assert len(hashtags) == 3
        assert Hashtag.objects.count() == 3
        
        # Test usage count increment
        hashtags = create_or_update_hashtags(['test'])
        test_hashtag = Hashtag.objects.get(tag='test')
        assert test_hashtag.usage_count == 2
    
    def test_link_hashtags_to_post(self, text_post):
        """Test linking hashtags to post."""
        link_hashtags_to_post(text_post)
        
        assert text_post.hashtags.count() == 2
        assert Hashtag.objects.count() == 2


@pytest.mark.django_db
class TestPostCreation:
    """Test post creation."""
    
    def test_create_text_post(self, api_client, user):
        """Test creating a text post."""
        api_client.force_authenticate(user=user)
        
        data = {
            'post_type': 'text',
            'content': 'This is a test post with #hashtag'
        }
        
        response = api_client.post('/api/posts/', data)
        assert response.status_code == status.HTTP_201_CREATED
        assert Post.objects.count() == 1
        
        post = Post.objects.first()
        assert post.author == user
        assert post.post_type == 'text'
        assert post.content == data['content']
    
    def test_create_post_unauthenticated(self, api_client):
        """Test that unauthenticated users cannot create posts."""
        data = {
            'post_type': 'text',
            'content': 'Test post'
        }
        
        response = api_client.post('/api/posts/', data)
        assert response.status_code == status.HTTP_401_UNAUTHORIZED
    
    def test_create_post_with_league_tags(self, api_client, user, league):
        """Test creating post with league tags."""
        api_client.force_authenticate(user=user)
        
        data = {
            'post_type': 'text',
            'content': 'Test post',
            'league_tag_codes': ['EPL']
        }
        
        response = api_client.post('/api/posts/', data)
        assert response.status_code == status.HTTP_201_CREATED
        
        post = Post.objects.first()
        assert post.league_tags.count() == 1
        assert post.league_tags.first().code == 'EPL'
    
    def test_create_post_empty_content(self, api_client, user):
        """Test that posts with empty content are rejected."""
        api_client.force_authenticate(user=user)
        
        data = {
            'post_type': 'text',
            'content': ''
        }
        
        response = api_client.post('/api/posts/', data)
        assert response.status_code == status.HTTP_400_BAD_REQUEST


@pytest.mark.django_db
class TestPostEngagement:
    """Test post engagement (upvote, downvote, like)."""
    
    def test_upvote_post(self, api_client, user, text_post):
        """Test upvoting a post."""
        api_client.force_authenticate(user=user)
        
        response = api_client.post(f'/api/posts/{text_post.id}/upvote/')
        assert response.status_code == status.HTTP_201_CREATED
        assert PostEngagement.objects.count() == 1
        
        engagement = PostEngagement.objects.first()
        assert engagement.user == user
        assert engagement.post == text_post
        assert engagement.engagement_type == 'upvote'
    
    def test_upvote_toggle(self, api_client, user, text_post):
        """Test that upvoting again removes the upvote."""
        api_client.force_authenticate(user=user)
        
        # First upvote
        api_client.post(f'/api/posts/{text_post.id}/upvote/')
        assert PostEngagement.objects.count() == 1
        
        # Second upvote (toggle off)
        response = api_client.post(f'/api/posts/{text_post.id}/upvote/')
        assert response.status_code == status.HTTP_200_OK
        assert PostEngagement.objects.count() == 0
    
    def test_downvote_post(self, api_client, user, text_post):
        """Test downvoting a post."""
        api_client.force_authenticate(user=user)
        
        response = api_client.post(f'/api/posts/{text_post.id}/downvote/')
        assert response.status_code == status.HTTP_201_CREATED
        
        engagement = PostEngagement.objects.first()
        assert engagement.engagement_type == 'downvote'
    
    def test_like_post(self, api_client, user, text_post):
        """Test liking a post."""
        api_client.force_authenticate(user=user)
        
        response = api_client.post(f'/api/posts/{text_post.id}/like/')
        assert response.status_code == status.HTTP_201_CREATED
        
        engagement = PostEngagement.objects.first()
        assert engagement.engagement_type == 'like'


@pytest.mark.django_db
class TestComments:
    """Test comment functionality."""
    
    def test_add_comment(self, api_client, user, text_post):
        """Test adding a comment to a post."""
        api_client.force_authenticate(user=user)
        
        data = {'content': 'This is a test comment'}
        response = api_client.post(f'/api/posts/{text_post.id}/comments/', data)
        
        assert response.status_code == status.HTTP_201_CREATED
        assert Comment.objects.count() == 1
        
        comment = Comment.objects.first()
        assert comment.author == user
        assert comment.post == text_post
        assert comment.content == data['content']
    
    def test_get_comments(self, api_client, user, text_post):
        """Test retrieving comments for a post."""
        # Create some comments
        Comment.objects.create(author=user, post=text_post, content='Comment 1')
        Comment.objects.create(author=user, post=text_post, content='Comment 2')
        
        response = api_client.get(f'/api/posts/{text_post.id}/comments/')
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data) == 2
    
    def test_update_comment(self, api_client, user, text_post):
        """Test updating a comment."""
        comment = Comment.objects.create(
            author=user,
            post=text_post,
            content='Original content'
        )
        
        api_client.force_authenticate(user=user)
        
        data = {'content': 'Updated content'}
        response = api_client.patch(f'/api/comments/{comment.id}/', data)
        
        assert response.status_code == status.HTTP_200_OK
        comment.refresh_from_db()
        assert comment.content == 'Updated content'
    
    def test_delete_comment(self, api_client, user, text_post):
        """Test deleting a comment."""
        comment = Comment.objects.create(
            author=user,
            post=text_post,
            content='Test comment'
        )
        
        api_client.force_authenticate(user=user)
        
        response = api_client.delete(f'/api/comments/{comment.id}/')
        assert response.status_code == status.HTTP_204_NO_CONTENT
        assert Comment.objects.count() == 0
    
    def test_cannot_update_others_comment(self, api_client, user, other_user, text_post):
        """Test that users cannot update others' comments."""
        comment = Comment.objects.create(
            author=other_user,
            post=text_post,
            content='Original content'
        )
        
        api_client.force_authenticate(user=user)
        
        data = {'content': 'Hacked content'}
        response = api_client.patch(f'/api/comments/{comment.id}/', data)
        
        assert response.status_code == status.HTTP_403_FORBIDDEN


@pytest.mark.django_db
class TestSavedPosts:
    """Test saved posts functionality."""
    
    def test_save_post(self, api_client, user, text_post):
        """Test saving a post."""
        api_client.force_authenticate(user=user)
        
        response = api_client.post(f'/api/posts/{text_post.id}/save/')
        assert response.status_code == status.HTTP_201_CREATED
        assert SavedPost.objects.count() == 1
        
        saved_post = SavedPost.objects.first()
        assert saved_post.user == user
        assert saved_post.post == text_post
    
    def test_unsave_post(self, api_client, user, text_post):
        """Test unsaving a post."""
        # First save the post
        SavedPost.objects.create(user=user, post=text_post)
        
        api_client.force_authenticate(user=user)
        
        response = api_client.delete(f'/api/posts/{text_post.id}/save/')
        assert response.status_code == status.HTTP_200_OK
        assert SavedPost.objects.count() == 0
    
    def test_get_saved_posts(self, api_client, user, text_post):
        """Test retrieving saved posts."""
        # Save the post
        SavedPost.objects.create(user=user, post=text_post)
        
        api_client.force_authenticate(user=user)
        
        response = api_client.get('/api/posts/saved/')
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data['results']) == 1


@pytest.mark.django_db
class TestPostFiltering:
    """Test post filtering functionality."""
    
    def test_filter_by_single_league(self, api_client, user):
        """Test filtering posts by a single league."""
        # Create leagues
        epl = League.objects.create(code='EPL', name='Premier League')
        lal = League.objects.create(code='LAL', name='La Liga')
        
        # Create posts
        post1 = Post.objects.create(
            author=user, post_type='text', content='EPL post'
        )
        post1.league_tags.add(epl)
        
        post2 = Post.objects.create(
            author=user, post_type='text', content='LAL post'
        )
        post2.league_tags.add(lal)
        
        # Filter by EPL
        response = api_client.get('/api/posts/', {'league': 'EPL'})
        assert response.status_code == status.HTTP_200_OK
        results = response.data.get('results', response.data)
        assert len(results) == 1
        assert results[0]['id'] == post1.id
    
    def test_filter_by_multiple_leagues_or(self, api_client, user):
        """Test filtering posts by multiple leagues with OR logic."""
        # Create leagues
        epl = League.objects.create(code='EPL', name='Premier League')
        lal = League.objects.create(code='LAL', name='La Liga')
        sa = League.objects.create(code='SA', name='Serie A')
        
        # Create posts
        post1 = Post.objects.create(
            author=user, post_type='text', content='EPL post'
        )
        post1.league_tags.add(epl)
        
        post2 = Post.objects.create(
            author=user, post_type='text', content='LAL post'
        )
        post2.league_tags.add(lal)
        
        post3 = Post.objects.create(
            author=user, post_type='text', content='SA post'
        )
        post3.league_tags.add(sa)
        
        # Filter by EPL,LAL (should return both EPL and LAL posts)
        response = api_client.get('/api/posts/', {'league': 'EPL,LAL'})
        assert response.status_code == status.HTTP_200_OK
        results = response.data.get('results', response.data)
        assert len(results) == 2
        post_ids = [p['id'] for p in results]
        assert post1.id in post_ids
        assert post2.id in post_ids
        assert post3.id not in post_ids


@pytest.mark.django_db
class TestHotDiscussions:
    """Test hot discussions endpoint."""
    
    def test_hot_discussions_endpoint(self, api_client, user):
        """Test that hot discussions endpoint returns posts."""
        # Create a post with engagement
        post = Post.objects.create(
            author=user, post_type='text', content='Hot discussion post'
        )
        
        # Add engagement
        PostEngagement.objects.create(
            user=user, post=post, engagement_type='upvote'
        )
        Comment.objects.create(
            author=user, post=post, content='Great post!'
        )
        
        # Call hot discussions endpoint
        response = api_client.get('/api/posts/hot_discussions/', {'limit': 5})
        assert response.status_code == status.HTTP_200_OK
        assert 'results' in response.data
        assert 'algorithm' in response.data
        
    def test_hot_discussions_respects_time_limit(self, api_client, user):
        """Test that old posts are excluded from hot discussions."""
        from django.utils import timezone
        from datetime import timedelta
        
        # Create an old post (15 days ago, beyond the 14-day threshold)
        old_post = Post.objects.create(
            author=user, post_type='text', content='Old post'
        )
        old_post.created_at = timezone.now() - timedelta(days=15)
        old_post.save()
        
        # Add heavy engagement to the old post
        for _ in range(10):
            Comment.objects.create(
                author=user, post=old_post, content='Comment'
            )
        
        # Create a new post with minimal engagement
        new_post = Post.objects.create(
            author=user, post_type='text', content='New post'
        )
        PostEngagement.objects.create(
            user=user, post=new_post, engagement_type='upvote'
        )
        
        # Call hot discussions
        response = api_client.get('/api/posts/hot_discussions/', {'limit': 5})
        assert response.status_code == status.HTTP_200_OK
        
        results = response.data['results']
        post_ids = [p['id'] for p in results]
        
        # New post should be included, old post should not
        assert new_post.id in post_ids
        assert old_post.id not in post_ids
    
    def test_hot_discussions_prioritizes_engagement(self, api_client, user, other_user):
        """Test that posts with higher engagement score higher."""
        # Create post with low engagement
        low_engagement_post = Post.objects.create(
            author=user, post_type='text', content='Low engagement'
        )
        PostEngagement.objects.create(
            user=user, post=low_engagement_post, engagement_type='like'
        )
        
        # Create post with high engagement (comments weighted heavily)
        high_engagement_post = Post.objects.create(
            author=user, post_type='text', content='High engagement'
        )
        # Add multiple comments (high weight)
        for _ in range(5):
            Comment.objects.create(
                author=other_user, post=high_engagement_post, content='Comment'
            )
        # Add upvote and like from other_user
        PostEngagement.objects.create(
            user=other_user, post=high_engagement_post, engagement_type='upvote'
        )
        PostEngagement.objects.create(
            user=other_user, post=high_engagement_post, engagement_type='like'
        )
        
        # Call hot discussions
        response = api_client.get('/api/posts/hot_discussions/', {'limit': 5})
        assert response.status_code == status.HTTP_200_OK
        
        results = response.data['results']
        if len(results) >= 2:
            # High engagement post should appear before low engagement post
            post_ids = [p['id'] for p in results]
            high_index = post_ids.index(high_engagement_post.id)
            low_index = post_ids.index(low_engagement_post.id)
            assert high_index < low_index
