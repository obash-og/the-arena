import { useState, useEffect } from 'react';
import Input from '../shared/Input';
import LeagueTagSelector from './LeagueTagSelector';

const VideoPostTab = ({ 
  videoUrl, 
  setVideoUrl, 
  caption, 
  setCaption, 
  selectedLeagues, 
  setSelectedLeagues 
}) => {
  const [error, setError] = useState('');
  const [videoId, setVideoId] = useState('');
  const [platform, setPlatform] = useState('');

  // Validate and extract video ID
  useEffect(() => {
    if (!videoUrl) {
      setError('');
      setVideoId('');
      setPlatform('');
      return;
    }

    // YouTube patterns
    const youtubePatterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/,
      /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
    ];

    // Vimeo patterns
    const vimeoPatterns = [
      /vimeo\.com\/(\d+)/,
      /player\.vimeo\.com\/video\/(\d+)/,
    ];

    // Check YouTube
    for (const pattern of youtubePatterns) {
      const match = videoUrl.match(pattern);
      if (match) {
        setVideoId(match[1]);
        setPlatform('youtube');
        setError('');
        return;
      }
    }

    // Check Vimeo
    for (const pattern of vimeoPatterns) {
      const match = videoUrl.match(pattern);
      if (match) {
        setVideoId(match[1]);
        setPlatform('vimeo');
        setError('');
        return;
      }
    }

    // Invalid URL
    setError('Please enter a valid YouTube or Vimeo URL');
    setVideoId('');
    setPlatform('');
  }, [videoUrl]);

  const handleCaptionChange = (e) => {
    const newCaption = e.target.value;
    if (newCaption.length <= 5000) {
      setCaption(newCaption);
    }
  };

  const getEmbedUrl = () => {
    if (!videoId) return '';
    
    if (platform === 'youtube') {
      return `https://www.youtube.com/embed/${videoId}`;
    } else if (platform === 'vimeo') {
      return `https://player.vimeo.com/video/${videoId}`;
    }
    return '';
  };

  return (
    <div className="space-y-4">
      {/* Video URL Input */}
      <div>
        <Input
          label="Video URL"
          type="url"
          name="video-url"
          value={videoUrl}
          onChange={(e) => setVideoUrl(e.target.value)}
          placeholder="https://www.youtube.com/watch?v=... or https://vimeo.com/..."
          error={error}
        />
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Supported platforms: YouTube, Vimeo
        </p>
      </div>

      {/* Video Preview */}
      {videoId && platform && (
        <div className="relative w-full" style={{ paddingBottom: '56.25%' }}>
          <iframe
            src={getEmbedUrl()}
            className="absolute top-0 left-0 w-full h-full rounded-lg"
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            title="Video preview"
          />
        </div>
      )}

      {/* Caption */}
      <div>
        <label 
          htmlFor="video-caption" 
          className="block text-sm font-medium mb-2 text-text-light dark:text-text-dark"
        >
          Caption (Optional)
        </label>
        <textarea
          id="video-caption"
          value={caption}
          onChange={handleCaptionChange}
          placeholder="Add a caption to your video... Use #hashtags!"
          className="w-full px-4 py-3 rounded-lg border border-border-light dark:border-border-dark bg-white dark:bg-background-dark-secondary text-text-light dark:text-text-dark focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 resize-none"
          rows={4}
        />
        <p className="mt-1 text-xs text-right text-gray-500 dark:text-gray-400">
          {caption.length} / 5000
        </p>
      </div>

      <LeagueTagSelector 
        selectedLeagues={selectedLeagues}
        onChange={setSelectedLeagues}
      />
    </div>
  );
};

export default VideoPostTab;
