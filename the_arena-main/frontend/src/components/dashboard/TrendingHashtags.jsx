import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../services/api";
import { useFeed } from "../../contexts/FeedContext";

const LEAGUE_NAMES = {
  EPL: "Premier League",
  LAL: "La Liga",
  SA: "Serie A",
  BL: "Bundesliga",
  L1: "Ligue 1",
};

const TrendingHashtags = () => {
  const [hashtags, setHashtags] = useState({});
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { filters } = useFeed();

  useEffect(() => {
    fetchTrendingHashtags();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.leagues]);

  const fetchTrendingHashtags = async () => {
    try {
      const response = await api.get("/hashtags/trending/");
      setHashtags(response.data);
    } catch (error) {
      console.error("Failed to fetch trending hashtags:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleHashtagClick = (tag) => {
    navigate(`/search?hashtag=${encodeURIComponent(tag)}`);
  };

  // Determine which hashtags to display based on selected leagues
  const getDisplayHashtags = () => {
    if (!hashtags.global) return {};

    // If no leagues are selected, show only global hashtags
    if (filters.leagues.length === 0) {
      return { global: hashtags.global };
    }

    // If leagues are selected, show global + selected league hashtags
    const displayHashtags = { global: hashtags.global };
    filters.leagues.forEach((leagueCode) => {
      if (hashtags[leagueCode] && hashtags[leagueCode].length > 0) {
        displayHashtags[leagueCode] = hashtags[leagueCode];
      }
    });

    return displayHashtags;
  };

  const displayHashtags = getDisplayHashtags();

  // Don't render if loading is complete and there are no hashtags
  if (!loading && Object.keys(displayHashtags).length === 0) {
    return null;
  }

  // Don't render if there are no hashtags with actual data
  const hasHashtags = Object.values(displayHashtags).some(tags => tags && tags.length > 0);
  if (!loading && !hasHashtags) {
    return null;
  }

  return (
    <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-800">
        <h3 className="font-semibold text-gray-900 dark:text-white">
          Trending Hashtags
        </h3>
      </div>

      <div className="p-4">
        {loading ? (
          <div className="text-center text-sm text-gray-500 dark:text-gray-400">
            Loading...
          </div>
        ) : (
          <div className="space-y-4">
            {Object.entries(displayHashtags)
              .filter(([league, tags]) => tags && tags.length > 0)
              .map(([league, tags]) => (
                <div key={league}>
                  <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase mb-2">
                    {league === "global"
                      ? "Global"
                      : LEAGUE_NAMES[league] || league}
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {tags.slice(0, 5).map((hashtag) => (
                      <button
                        key={hashtag.tag}
                        onClick={() => handleHashtagClick(hashtag.tag)}
                        className="px-3 py-1 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-full text-sm hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors"
                      >
                        #{hashtag.tag}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default TrendingHashtags;
