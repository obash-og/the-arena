import { Link } from 'react-router-dom';
import PredictionTag from './PredictionTag';
import ResponsiveImage from '../shared/ResponsiveImage';

const PostBody = ({ post }) => {
  // Extract hashtags and convert to links
  const renderContentWithHashtags = (text) => {
    if (!text) return null;

    const parts = text.split(/(#\w+)/g);
    
    return parts.map((part, index) => {
      if (part.startsWith('#')) {
        const hashtag = part.substring(1);
        return (
          <Link
            key={index}
            to={`/feed?hashtag=${hashtag}`}
            className="text-primary-600 dark:text-primary-400 hover:underline font-medium"
            onClick={(e) => e.stopPropagation()}
          >
            {part}
          </Link>
        );
      }
      return <span key={index}>{part}</span>;
    });
  };

  // Render video embed
  const renderVideoEmbed = (url) => {
    if (!url) return null;

    // YouTube embed
    if (url.includes('youtube.com') || url.includes('youtu.be')) {
      let videoId = '';
      
      if (url.includes('youtu.be/')) {
        videoId = url.split('youtu.be/')[1]?.split('?')[0];
      } else if (url.includes('youtube.com/watch')) {
        const urlParams = new URLSearchParams(url.split('?')[1]);
        videoId = urlParams.get('v');
      }

      if (videoId) {
        return (
          <div className="relative w-full pt-[56.25%] bg-gray-900">
            <iframe
              className="absolute top-0 left-0 w-full h-full"
              src={`https://www.youtube.com/embed/${videoId}`}
              title="YouTube video"
              frameBorder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        );
      }
    }

    // Vimeo embed
    if (url.includes('vimeo.com')) {
      const videoId = url.split('vimeo.com/')[1]?.split('?')[0];
      
      if (videoId) {
        return (
          <div className="relative w-full pt-[56.25%] bg-gray-900">
            <iframe
              className="absolute top-0 left-0 w-full h-full"
              src={`https://player.vimeo.com/video/${videoId}`}
              title="Vimeo video"
              frameBorder="0"
              allow="autoplay; fullscreen; picture-in-picture"
              allowFullScreen
            />
          </div>
        );
      }
    }

    // Fallback: show link
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="text-primary-600 dark:text-primary-400 hover:underline"
        onClick={(e) => e.stopPropagation()}
      >
        {url}
      </a>
    );
  };

  return (
    <div className="px-4 pb-3">
      {/* Prediction Tag */}
      {post.prediction && (
        <div className="mb-3">
          <PredictionTag prediction={post.prediction} />
        </div>
      )}

      {/* League Tags */}
      {post.league_tags && post.league_tags.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-3">
          {post.league_tags.map((league) => (
            <span
              key={league.code}
              className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-100 text-primary-800 dark:bg-primary-900/30 dark:text-primary-300"
            >
              {league.name}
            </span>
          ))}
        </div>
      )}

      {/* Text Content */}
      {post.content && (
        <p className="text-gray-900 dark:text-gray-100 whitespace-pre-wrap break-words mb-3">
          {renderContentWithHashtags(post.content)}
        </p>
      )}

      {/* Image Content */}
      {post.post_type === 'image' && (post.optimized_image || post.image) && (
        <div className="group">
          <ResponsiveImage
            src={post.image}
            sizes={post.optimized_image}
            alt="Post content"
            className="rounded-lg w-full"
            objectFit="cover"
            lazy={true}
            clickToView={true}
          />
        </div>
      )}

      {/* Video Content */}
      {post.post_type === 'video' && post.video_url && (
        <div className="rounded-lg overflow-hidden">
          {renderVideoEmbed(post.video_url)}
        </div>
      )}
    </div>
  );
};

export default PostBody;
