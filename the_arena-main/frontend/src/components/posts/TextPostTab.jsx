import { useMemo } from 'react';
import LeagueTagSelector from './LeagueTagSelector';
import { extractHashtags } from '../../utils/hashtagUtils';

const TextPostTab = ({ content, setContent, selectedLeagues, setSelectedLeagues }) => {
  const MAX_CHARACTERS = 5000;

  // Compute these directly instead of storing in state to prevent re-renders
  const charCount = content.length;
  const hashtags = useMemo(() => extractHashtags(content), [content]);


  const handleContentChange = (e) => {
    const newContent = e.target.value;
    if (newContent.length <= MAX_CHARACTERS) {
      setContent(newContent);
    }
  };

  const isNearLimit = charCount > MAX_CHARACTERS * 0.9;
  const isAtLimit = charCount >= MAX_CHARACTERS;

  return (
    <div className="space-y-4">
      <div>
        <label
          htmlFor="post-content"
          className="block text-sm font-medium mb-2 text-text-light dark:text-text-dark"
        >
          What's on your mind?
        </label>
        <textarea
          id="post-content"
          value={content}
          onChange={handleContentChange}
          placeholder="Share your thoughts, predictions, or reactions... Use #hashtags to join conversations!"
          className="w-full px-4 py-3 rounded-lg border border-border-light dark:border-border-dark bg-white dark:bg-background-dark-secondary text-text-light dark:text-text-dark focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 resize-none"
          rows={8}
        />
        <div className="flex justify-between items-center mt-2">
          <div className="flex items-center gap-2">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Tip: Use # to create hashtags
            </p>
            {hashtags.length > 0 && (
              <div className="flex items-center gap-1">
                <span className="text-xs text-gray-500 dark:text-gray-400">•</span>
                <span className="text-xs text-primary-600 dark:text-primary-400 font-medium">
                  {hashtags.length} hashtag{hashtags.length !== 1 ? 's' : ''} detected
                </span>
              </div>
            )}
          </div>
          <p
            className={`text-sm ${
              isAtLimit
                ? 'text-error-light dark:text-error-dark font-semibold'
                : isNearLimit
                ? 'text-yellow-600 dark:text-yellow-500'
                : 'text-gray-500 dark:text-gray-400'
            }`}
          >
            {charCount} / {MAX_CHARACTERS}
          </p>
        </div>

        {/* Display detected hashtags */}
        {hashtags.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2">
            {hashtags.map((tag, index) => (
              <span
                key={index}
                className="px-2 py-1 text-xs rounded-full bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>

      <LeagueTagSelector
        selectedLeagues={selectedLeagues}
        onChange={setSelectedLeagues}
      />
    </div>
  );
};

export default TextPostTab;
