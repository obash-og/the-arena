import { useState } from 'react';
import Avatar from '../shared/Avatar';
import ResponsiveImage from '../shared/ResponsiveImage';
import FanCamReactions from './FanCamReactions';

const FanCamCard = ({ content, onReact }) => {
  const [showReactions, setShowReactions] = useState(false);

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return date.toLocaleDateString();
  };

  const renderMedia = () => {
    if (content.content_type === 'photo') {
      return (
        <div className="group">
          <ResponsiveImage
            src={content.media_file}
            sizes={content.optimized_media}
            alt={content.caption || 'Fan-cam content'}
            className="w-full rounded-lg"
            aspectRatio="16/9"
            objectFit="cover"
            lazy={true}
            clickToView={true}
          />
        </div>
      );
    } else if (content.content_type === 'video') {
      return (
        <video
          src={content.media_file}
          controls
          className="w-full h-auto rounded-lg"
          preload="metadata"
        >
          Your browser does not support the video tag.
        </video>
      );
    }
    return null;
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
      {/* Header */}
      <div className="p-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Avatar
            src={content.user?.profile_picture}
            sizes={content.user?.optimized_profile_picture}
            alt={content.user?.full_name || content.user?.username || 'User'}
            size="sm"
          />
          <div>
            {content.user?.full_name && (
              <p className="font-semibold text-gray-900 dark:text-white">
                {content.user.full_name}
              </p>
            )}
            {content.user?.username && (
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {content.user.username}
              </p>
            )}
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {formatTimestamp(content.created_at)}
            </p>
          </div>
        </div>
      </div>

      {/* Media */}
      <div className="relative">
        {renderMedia()}
      </div>

      {/* Caption */}
      {content.caption && (
        <div className="p-4">
          <p className="text-gray-800 dark:text-gray-200">{content.caption}</p>
        </div>
      )}

      {/* Reactions */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <button
            onClick={() => setShowReactions(!showReactions)}
            className="flex items-center space-x-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
          >
            <span className="text-xl">😊</span>
            <span className="text-sm font-medium">React</span>
          </button>

          {/* Reaction counts */}
          {content.reactions && content.reactions.length > 0 && (
            <div className="flex items-center space-x-2">
              {Object.entries(
                content.reactions.reduce((acc, reaction) => {
                  acc[reaction.reaction_type] = (acc[reaction.reaction_type] || 0) + 1;
                  return acc;
                }, {})
              ).map(([type, count]) => (
                <span
                  key={type}
                  className="text-sm text-gray-600 dark:text-gray-400"
                >
                  {getReactionEmoji(type)} {count}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Reaction buttons */}
        {showReactions && (
          <div className="mt-3">
            <FanCamReactions
              contentId={content.id}
              onReact={(reactionType) => {
                onReact(content.id, reactionType);
                setShowReactions(false);
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
};

const getReactionEmoji = (type) => {
  const emojis = {
    fire: '🔥',
    heart: '❤️',
    laugh: '😂',
    wow: '😮',
    sad: '😢',
  };
  return emojis[type] || '👍';
};

export default FanCamCard;
