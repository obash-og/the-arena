# SearchBar Component

## Overview

The `SearchBar` component is an enhanced search input with real-time suggestions, keyboard navigation, and categorized results. It provides a comprehensive search experience for users to find posts, users, communities, and hashtags across The Arena Hive platform.

## Features

- **Debounced Search**: 300ms delay to avoid excessive API calls
- **Categorized Suggestions**: Results organized by type (Posts, Users, Communities, Hashtags)
- **Keyboard Navigation**: Full support for arrow keys, enter, and escape
- **Click Outside to Close**: Suggestions dropdown closes when clicking outside
- **Loading States**: Visual feedback during search
- **Error Handling**: Graceful error states with user-friendly messages
- **Empty States**: Helpful messaging when no results are found
- **Accessibility**: Full ARIA support and keyboard navigation
- **Responsive**: Adapts to mobile and desktop layouts

## Usage

```jsx
import SearchBar from './components/layout/SearchBar';

// Desktop usage
<SearchBar />

// Mobile usage
<SearchBar isMobile={true} />

// With custom className
<SearchBar className="max-w-2xl" />
```

## Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `className` | string | `''` | Additional CSS classes to apply |
| `isMobile` | boolean | `false` | Whether to use mobile-optimized styles |

## Keyboard Navigation

- **Arrow Down**: Move selection down through suggestions
- **Arrow Up**: Move selection up through suggestions
- **Enter**: Navigate to selected suggestion or submit search
- **Escape**: Close suggestions dropdown and blur input

## Suggestion Categories

### Posts
- Displays post title and author
- Navigates to post detail page on selection

### Users
- Shows username, avatar, and badge
- Navigates to user profile on selection

### Communities
- Displays community name and member count
- Navigates to community page on selection

### Hashtags
- Shows hashtag and post count
- Navigates to search results for that hashtag

## API Integration

The component expects a backend endpoint at `/api/search/suggestions/` that returns:

```json
{
  "posts": [
    {
      "id": 123,
      "title": "Post title",
      "author": "username",
      "preview": "Post preview text..."
    }
  ],
  "users": [
    {
      "id": 456,
      "username": "user123",
      "avatar": "/media/avatars/user.jpg",
      "badge": "Gold Master"
    }
  ],
  "communities": [
    {
      "id": 789,
      "name": "Community Name",
      "slug": "community-slug",
      "member_count": 1250
    }
  ],
  "hashtags": [
    {
      "tag": "EPL",
      "post_count": 543
    }
  ]
}
```

**Note**: Currently uses mock data. Replace the mock implementation with actual API call when backend endpoint is ready.

## Accessibility

- **ARIA Labels**: All interactive elements have descriptive labels
- **ARIA Expanded**: Indicates dropdown state
- **ARIA Selected**: Shows which suggestion is selected
- **Role Attributes**: Proper semantic roles for listbox and options
- **Keyboard Support**: Full keyboard navigation
- **Focus Management**: Proper focus indicators and management

## Styling

The component uses Tailwind CSS and supports:
- Light and dark mode
- Responsive breakpoints
- Hover and focus states
- Smooth transitions and animations

## Testing

Comprehensive test coverage includes:
- Input rendering and interaction
- Debounced search behavior
- Suggestion display and categorization
- Keyboard navigation
- Click outside behavior
- ARIA attributes
- Mobile styles
- Error and empty states

Run tests with:
```bash
docker-compose run --rm frontend npm test SearchBar.test.jsx
```

## Future Enhancements

1. **Backend Integration**: Replace mock data with actual API calls
2. **Search History**: Store and display recent searches
3. **Advanced Filters**: Add filters for search results
4. **Highlighting**: Highlight matching text in suggestions
5. **Analytics**: Track search usage and popular queries
