import { Link } from 'react-router-dom';
import ResponsiveImage from '../shared/ResponsiveImage';

/**
 * EmbeddedPost Component
 *
 * Displays an embedded post preview within a quote post.
 * Requirements: 2.5, 2.6, 2.7
 */
const EmbeddedPost = ({ post, onClick }) => {
  // Handle deleted posts
  if (!post) {
    return (
      <div
        className="border-2 border-gray-300 dark:border-gray-600 rounded-lg p-4
                   bg-gray-100 dark:bg-gray-800/50"
        role="article"
        aria-label="Deleted post"
      >
        <div className="flex items-center justify-center py-8">
          <div className="text-center">
            <svg
              className="w-12 h-12 mx-auto mb-3 text-gray-400 dark:text-gray-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <p className="text-gray-600 dark:text-gray-400 font-medium">
              Post no longer available
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-500 mt-1">
              This post has been deleted by the author
            </p>
          </div>
        </div>
      </div>
    );
  }

  const handleClick = (e) => {
    if (onClick) {
      e.stopPropagation();
      onClick();
    }
  };

  return (
    <Link
      to={`/posts/${post.id}`}
      onClick={handleClick}
      className="block border-2 border-gray-300 dark:border-gray-600 rounded-lg p-4
                 bg-gray-50 dark:bg-gray-800/50 hover:bg-gray-100 dark:hover:bg-gray-800
                 transition-colors cursor-pointer"
      role="article"
      aria-label={`Embedded post by ${post.author?.username || 'Unknown User'}`}
    >
      {/* Author Info */}
      <div className="flex items-center gap-3 mb-3">
        {post.author?.optimized_profile_picture || post.author?.profile_picture ? (
          <ResponsiveImage
            src={post.author.profile_picture}
            sizes={post.author.optimized_profile_picture}
            alt={`${post.author.username}'s profile`}
            className="w-8 h-8 rounded-full flex-shrink-0"
            aspectRatio="1"
            objectFit="cover"
            lazy={true}
          />
        ) : (
          <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-900/30
                        flex items-center justify-center flex-shrink-0">
            <span className="text-primary-600 dark:text-primary-400 font-semibold text-sm">
              {post.author?.username?.[0]?.toUpperCase() || 'U'}
            </span>
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-gray-900 dark:text-gray-100 truncate">
            {post.author?.username || 'Unknown User'}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {new Date(post.created_at).toLocaleDateString()}
          </p>
        </div>
      </div>

      {/* Post Content */}
      <div className="text-gray-700 dark:text-gray-300 text-sm mb-2 line-clamp-4 whitespace-pre-wrap break-words">
        {post.content}
      </div>

      {/* Post Image (thumbnail) */}
      {(post.optimized_image || post.image) && (
        <div className="mt-2 group">
          <ResponsiveImage
            src={post.image}
            sizes={post.optimized_image}
            alt="Post content"
            className="rounded-lg w-full max-h-48"
            objectFit="cover"
            lazy={true}
            clickToView={true}
          />
        </div>
      )}

      {/* Post Video Indicator */}
      {post.video_url && (
        <div className="mt-2 flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path d="M2 6a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14.553 7.106A1 1 0 0014 8v4a1 1 0 00.553.894l2 1A1 1 0 0018 13V7a1 1 0 00-1.447-.894l-2 1z" />
          </svg>
          <span>Video post</span>
        </div>
      )}

      {/* Engagement Stats */}
      {(post.like_count > 0 || post.comment_count > 0) && (
        <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700 flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
          {post.like_count > 0 && (
            <span className="flex items-center gap-1">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 64 64">
                <path d="M32,0C14.355,0,0,14.355,0,32s14.355,32,32,32c17.645,0,32-14.355,32-32S49.645,0,32,0z M61.624,36.731 l-3.885-6.439l2.681-7.88C61.439,25.425,62,28.647,62,32C62,33.61,61.869,35.189,61.624,36.731z M54.066,52.298 c-0.129-0.033-0.267-0.043-0.408-0.02L43.98,53.83c-0.021-0.118-0.057-0.236-0.123-0.345l-5.502-9.17l8.896-13.7h8.428 c0.023,0.108,0.047,0.215,0.105,0.312l5.236,8.678C59.761,44.41,57.335,48.748,54.066,52.298z M43.981,55.855l7.688-1.232 c-3.338,2.906-7.321,5.087-11.706,6.296L43.981,55.855z M12.65,9.1c5.056-4.279,11.541-6.913,18.628-7.082 c0.052,0.138,0.126,0.268,0.24,0.376l5.525,5.214l-2.185,8.156l-14.237,5.465c-0.052-0.042-0.093-0.094-0.154-0.126l-8.87-4.701 L12.65,9.1z M38.386,6.124l-4.283-4.042c3.916,0.273,7.628,1.293,10.989,2.931L38.386,6.124z M21.93,38.737l-0.816-15.554 L35.655,17.6l9.803,12.106l-8.483,13.063L21.93,38.737z M59.305,19.596c-0.031,0.054-0.072,0.098-0.093,0.159l-3.015,8.86h-9.048 L36.882,15.937l2.113-7.887l8.27-1.371c0.176-0.029,0.323-0.114,0.453-0.218C52.768,9.581,56.823,14.156,59.305,19.596z M10.311,11.307l-0.802,5.561L4.16,20.843C5.595,17.274,7.696,14.045,10.311,11.307z M3.056,24.127 c0.044-0.023,0.09-0.037,0.131-0.068l7.737-5.751l8.158,4.323l0.888,16.936c0.002,0.025,0.013,0.048,0.016,0.073l-7.71,7.629 c-0.066,0.065-0.105,0.145-0.149,0.222L4.734,44.32c-0.028-0.012-0.057-0.009-0.085-0.018C2.953,40.545,2,36.383,2,32 C2,29.275,2.372,26.638,3.056,24.127z M6.078,47.072l5.415,2.322l4.141,7.729C11.72,54.564,8.44,51.119,6.078,47.072z M18.837,58.951c-0.019-0.064-0.025-0.131-0.058-0.192l-5.317-9.924c0.076-0.043,0.155-0.08,0.22-0.145l8.027-7.942l14.507,3.888 l5.927,9.879c0.05,0.083,0.11,0.154,0.178,0.217l-5.449,6.867C35.285,61.859,33.659,62,32,62C27.28,62,22.814,60.901,18.837,58.951z" />
              </svg>
              {post.like_count}
            </span>
          )}
          {post.comment_count > 0 && (
            <span className="flex items-center gap-1">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z" clipRule="evenodd" />
              </svg>
              {post.comment_count}
            </span>
          )}
        </div>
      )}
    </Link>
  );
};

export default EmbeddedPost;
