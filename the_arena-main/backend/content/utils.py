"""
Utility functions for content management.
"""
import re
from .models import Hashtag


def extract_hashtags(text):
    """
    Extract hashtags from text content.
    
    Args:
        text (str): Text content to extract hashtags from
        
    Returns:
        list: List of hashtag strings (without the # symbol)
    """
    if not text:
        return []
    
    # Pattern to match hashtags: # followed by alphanumeric characters and underscores
    # Must be at word boundary or start of string
    pattern = r'(?:^|\s)#([a-zA-Z0-9_]+)'
    matches = re.findall(pattern, text)
    
    # Remove duplicates while preserving order and convert to lowercase
    seen = set()
    unique_hashtags = []
    for tag in matches:
        tag_lower = tag.lower()
        if tag_lower not in seen:
            seen.add(tag_lower)
            unique_hashtags.append(tag_lower)
    
    return unique_hashtags


def create_or_update_hashtags(hashtag_list):
    """
    Create or update Hashtag records and increment usage count.
    
    Args:
        hashtag_list (list): List of hashtag strings
        
    Returns:
        list: List of Hashtag model instances
    """
    hashtag_objects = []
    
    for tag in hashtag_list:
        # Get or create the hashtag
        hashtag, created = Hashtag.objects.get_or_create(
            tag=tag.lower(),
            defaults={'usage_count': 0}
        )
        
        # Increment usage count
        hashtag.usage_count += 1
        hashtag.save(update_fields=['usage_count', 'updated_at'])
        
        hashtag_objects.append(hashtag)
    
    return hashtag_objects


def link_hashtags_to_post(post, text=None):
    """
    Extract hashtags from post content and link them to the post.
    
    Args:
        post: Post model instance
        text (str, optional): Text to extract hashtags from. 
                             If None, uses post.content
    """
    if text is None:
        text = post.content
    
    # Extract hashtags from text
    hashtag_list = extract_hashtags(text)
    
    if not hashtag_list:
        return
    
    # Create or update hashtag records
    hashtag_objects = create_or_update_hashtags(hashtag_list)
    
    # Link hashtags to post
    post.hashtags.set(hashtag_objects)
