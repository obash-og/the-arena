import { useState, useEffect } from 'react';
import FanCamCard from './FanCamCard';
import Loader from '../shared/Loader';
import useFanCam from '../../hooks/useFanCam';

const FanCamFeed = ({ gameId, isLive = false, onReact }) => {
  const [content, setContent] = useState([]);
  const { fetchGameContent, fetchLiveFeed, loading, error: apiError } = useFanCam();
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchFanCamContent();
    
    // If live, poll for new content every 10 seconds
    let interval;
    if (isLive) {
      interval = setInterval(fetchFanCamContent, 10000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [gameId, isLive]);

  useEffect(() => {
    if (apiError) {
      setError(apiError);
    }
  }, [apiError]);

  const fetchFanCamContent = async () => {
    try {
      let data;
      if (isLive) {
        data = await fetchLiveFeed();
      } else if (gameId) {
        data = await fetchGameContent(gameId);
      }
      
      if (data) {
        setContent(Array.isArray(data) ? data : data.results || []);
        setError(null); // Clear any previous errors on success
      }
    } catch (err) {
      // Provide fallback messages for missing availability data
      const errorMessage = err.message || 'Failed to load Fan-Cam content';
      setError(errorMessage);
      // Don't show content if there's an error
      setContent([]);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <Loader />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-6 text-center">
        <div className="text-yellow-800 dark:text-yellow-200">
          <p className="font-medium mb-2">Content Not Available</p>
          <p className="text-sm">{error}</p>
        </div>
      </div>
    );
  }

  if (content.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600 dark:text-gray-400">
          {isLive
            ? 'No fan-cam content yet. Be the first to share!'
            : 'No fan-cam content available for this match.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {isLive && (
        <div className="bg-red-100 dark:bg-red-900 border border-red-400 dark:border-red-700 rounded-lg p-3 flex items-center space-x-2">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
          </span>
          <span className="text-red-800 dark:text-red-200 font-semibold">
            LIVE - New content appears automatically
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {content.map((item) => (
          <FanCamCard key={item.id} content={item} onReact={onReact} />
        ))}
      </div>
    </div>
  );
};

export default FanCamFeed;
