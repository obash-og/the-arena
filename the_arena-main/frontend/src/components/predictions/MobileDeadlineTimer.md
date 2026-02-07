# MobileDeadlineTimer Component

## Overview

The `MobileDeadlineTimer` component displays a countdown timer for prediction deadlines with color-coded urgency levels. It's designed for mobile interfaces with fixed positioning for constant visibility.

## Features

- **Real-time Countdown**: Updates every second to show remaining time
- **Urgency-Based Styling**: Color changes based on time remaining
  - Green: More than 24 hours remaining
  - Orange: Less than 24 hours remaining
  - Red (pulsing): Less than 2 hours remaining
  - Gray: Deadline has passed
- **Fixed Positioning**: Stays visible at the top of the screen
- **Progress Bar**: Visual indicator for deadlines within 24 hours
- **Responsive Design**: Optimized for mobile devices
- **Dark Mode Support**: Full theme support

## Requirements Addressed

- **7.10**: Countdown timer display for mobile prediction interface
- **8.5**: Color changes based on urgency (24-hour threshold)
- **8.6**: Color changes based on urgency (2-hour threshold)

## Props

| Prop | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `deadline` | `string` | Yes | - | ISO 8601 date string for the prediction deadline |
| `className` | `string` | No | `''` | Additional CSS classes to apply |

## Usage

### Basic Usage

```jsx
import MobileDeadlineTimer from './components/predictions/MobileDeadlineTimer';

function PredictionsPage() {
  const gameWeek = {
    prediction_deadline: '2024-11-15T18:00:00Z'
  };

  return (
    <div>
      <MobileDeadlineTimer deadline={gameWeek.prediction_deadline} />
      {/* Other content */}
    </div>
  );
}
```

### With Custom Class (Mobile Only)

```jsx
<MobileDeadlineTimer 
  deadline={deadline} 
  className="md:hidden" // Only show on mobile
/>
```

### Integration with Progress Bar

```jsx
function MobilePredictionsView() {
  return (
    <div>
      {/* Progress bar at top */}
      <MobileProgressBar completed={12} total={15} />
      
      {/* Deadline timer below progress bar */}
      <MobileDeadlineTimer deadline={gameWeek.prediction_deadline} />
      
      {/* Main content with padding to account for fixed elements */}
      <div className="pt-32">
        {/* Game cards */}
      </div>
    </div>
  );
}
```

## Urgency Levels

### Normal (Green)
- **Condition**: More than 24 hours remaining
- **Message**: "Time remaining to submit"
- **Styling**: Green background and text
- **Progress Bar**: Not shown

### Warning (Orange)
- **Condition**: Less than 24 hours but more than 2 hours remaining
- **Message**: "Submit your predictions soon"
- **Styling**: Orange background and text
- **Progress Bar**: Shown with orange fill

### Urgent (Red)
- **Condition**: Less than 2 hours remaining
- **Message**: "Hurry! Deadline approaching"
- **Styling**: Red background and text with pulsing animation
- **Progress Bar**: Shown with red fill

### Expired (Gray)
- **Condition**: Deadline has passed
- **Message**: "Predictions are closed"
- **Styling**: Gray background and text
- **Progress Bar**: Not shown

## Time Display Format

The component automatically formats the time display based on remaining duration:

- **Days remaining**: `2d 5h 30m`
- **Hours remaining**: `5h 30m 45s`
- **Minutes remaining**: `30m 45s`
- **Expired**: `Deadline Passed`

## Positioning

The component uses fixed positioning with the following z-index hierarchy:

```
z-40: MobileProgressBar (top: 0)
z-30: MobileDeadlineTimer (top: 16 - below progress bar)
```

When integrating with other components, ensure content has appropriate top padding:

```jsx
<div className="pt-32"> {/* 8rem = 128px for both bars */}
  {/* Content */}
</div>
```

## Accessibility

- Uses semantic HTML with appropriate ARIA attributes
- Color is not the only indicator (text messages change too)
- Tabular numbers for consistent countdown display
- High contrast colors for readability

## Performance

- Single `setInterval` that updates every second
- Cleanup on unmount to prevent memory leaks
- Efficient re-renders using React hooks
- Minimal DOM updates

## Browser Compatibility

- Works in all modern browsers
- Gracefully handles missing deadline prop
- Uses standard Date API for cross-browser compatibility

## Testing

The component includes comprehensive tests covering:

- Normal urgency state (>24 hours)
- Warning urgency state (<24 hours)
- Urgent urgency state (<2 hours)
- Expired state
- Countdown updates
- Progress bar visibility
- Custom className application

Run tests with:

```bash
npm test -- MobileDeadlineTimer.test.jsx
```

## Examples

See `MobileDeadlineTimer.example.jsx` for complete usage examples including:

- Basic usage
- Warning state
- Urgent state
- Expired state
- Integration with PredictionsPage
- Custom className usage

## Related Components

- `MobileProgressBar`: Shows prediction completion progress
- `MobileGameCard`: Individual game prediction card
- `MobilePredictionList`: Container for game cards
- `GameWeekHeader`: Desktop deadline display

## Notes

- The component returns `null` if no deadline is provided
- Countdown updates automatically every second
- Progress bar only shows when deadline is within 24 hours
- Pulsing animation only applies in urgent state (<2 hours)
- Fixed positioning ensures visibility during scrolling
