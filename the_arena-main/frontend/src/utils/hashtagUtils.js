/**
 * Extract hashtags from text content
 * @param {string} text - The text to extract hashtags from
 * @returns {string[]} - Array of hashtags (without # symbol)
 */
export const extractHashtags = (text) => {
  if (!text) return [];
  
  // Match hashtags: # followed by alphanumeric characters and underscores
  const hashtagRegex = /#([a-zA-Z0-9_]+)/g;
  const matches = text.match(hashtagRegex);
  
  if (!matches) return [];
  
  // Remove # symbol and remove duplicates
  const hashtags = matches.map(tag => tag.slice(1));
  return [...new Set(hashtags)];
};

/**
 * Highlight hashtags in text by wrapping them in span elements
 * @param {string} text - The text to highlight hashtags in
 * @returns {string} - HTML string with highlighted hashtags
 */
export const highlightHashtags = (text) => {
  if (!text) return '';
  
  // Replace hashtags with styled spans
  return text.replace(
    /#([a-zA-Z0-9_]+)/g,
    '<span class="text-primary-600 dark:text-primary-400 font-medium">#$1</span>'
  );
};

/**
 * Convert text with hashtags to React elements
 * @param {string} text - The text to process
 * @param {function} onHashtagClick - Optional callback when hashtag is clicked
 * @returns {Array} - Array of React elements
 */
export const renderTextWithHashtags = (text, onHashtagClick = null) => {
  if (!text) return [];
  
  const parts = [];
  let lastIndex = 0;
  const hashtagRegex = /#([a-zA-Z0-9_]+)/g;
  let match;
  
  while ((match = hashtagRegex.exec(text)) !== null) {
    // Add text before hashtag
    if (match.index > lastIndex) {
      parts.push({
        type: 'text',
        content: text.slice(lastIndex, match.index),
      });
    }
    
    // Add hashtag
    parts.push({
      type: 'hashtag',
      content: match[0],
      tag: match[1],
    });
    
    lastIndex = match.index + match[0].length;
  }
  
  // Add remaining text
  if (lastIndex < text.length) {
    parts.push({
      type: 'text',
      content: text.slice(lastIndex),
    });
  }
  
  return parts;
};

/**
 * Validate hashtag format
 * @param {string} hashtag - The hashtag to validate (with or without #)
 * @returns {boolean} - Whether the hashtag is valid
 */
export const isValidHashtag = (hashtag) => {
  const tag = hashtag.startsWith('#') ? hashtag.slice(1) : hashtag;
  return /^[a-zA-Z0-9_]+$/.test(tag) && tag.length > 0 && tag.length <= 50;
};

/**
 * Format hashtag for display
 * @param {string} hashtag - The hashtag to format
 * @returns {string} - Formatted hashtag with # symbol
 */
export const formatHashtag = (hashtag) => {
  const tag = hashtag.startsWith('#') ? hashtag : `#${hashtag}`;
  return tag;
};
