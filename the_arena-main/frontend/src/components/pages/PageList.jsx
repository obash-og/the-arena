import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { fetchPages } from '../../services/apiHelpers';
import Loader from '../shared/Loader';
import ErrorDisplay from '../shared/ErrorDisplay';
import Button from '../shared/Button';

/**
 * PageList Component
 *
 * Displays a list of available pages with pagination.
 * Shows page titles, excerpts, and links to individual pages.
 *
 * Requirements: 4.4, 5.2, 5.4
 */
const PageList = () => {
  const [pages, setPages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrevious, setHasPrevious] = useState(false);
  const pageSize = 20;

  const fetchPagesData = async (page = 1) => {
    try {
      setLoading(true);
      setError(null);

      const data = await fetchPages(page, pageSize);

      // Handle both paginated and non-paginated responses
      if (data.results) {
        // Paginated response
        setPages(data.results);
        setHasNext(!!data.next);
        setHasPrevious(!!data.previous);
      } else if (Array.isArray(data)) {
        // Non-paginated response
        setPages(data);
        setHasNext(false);
        setHasPrevious(false);
      } else {
        setPages([]);
        setHasNext(false);
        setHasPrevious(false);
      }
    } catch (err) {
      console.error('Error fetching pages:', err);
      setError(err.message || 'Failed to load pages. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPagesData(currentPage);
  }, [currentPage]);

  const handlePreviousPage = () => {
    if (hasPrevious) {
      setCurrentPage(prev => prev - 1);
    }
  };

  const handleNextPage = () => {
    if (hasNext) {
      setCurrentPage(prev => prev + 1);
    }
  };

  // Loading state
  if (loading && pages.length === 0) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <Loader size="lg" text="Loading pages..." />
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <ErrorDisplay
          error={error}
          title="Unable to Load Pages"
          onRetry={() => fetchPagesData(currentPage)}
          retryLabel="Retry"
        />
      </div>
    );
  }

  // Empty state
  if (pages.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="text-center py-12">
          <svg
            className="mx-auto h-12 w-12 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          <h3 className="mt-2 text-lg font-medium text-gray-900 dark:text-gray-100">
            No pages available
          </h3>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            There are currently no pages to display.
          </p>
        </div>
      </div>
    );
  }

  // Render page list
  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <header className="mb-8">
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          Browse our collection of informational pages
        </p>
      </header>

      {/* Page List */}
      <div className="space-y-6">
        {pages.map((page) => (
          <article
            key={page.id}
            className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 hover:shadow-md transition-shadow"
          >
            <Link
              to={`/pages/${page.slug}`}
              className="block group"
            >
              {/* Page Title */}
              <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors mb-2">
                {page.title}
              </h2>

              {/* Page Excerpt */}
              {page.excerpt && (
                <p className="text-gray-600 dark:text-gray-400 line-clamp-3 mb-3">
                  {page.excerpt}
                </p>
              )}

              {/* Metadata */}
              <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-500">
                {page.updated_at && (
                  <time dateTime={page.updated_at}>
                    Updated {new Date(page.updated_at).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric'
                    })}
                  </time>
                )}
                <span className="text-primary-600 dark:text-primary-400 group-hover:underline">
                  Read more →
                </span>
              </div>
            </Link>
          </article>
        ))}
      </div>

      {/* Pagination */}
      {(hasNext || hasPrevious) && (
        <div className="flex justify-center items-center gap-3 mt-8">
          <Button
            variant="secondary"
            size="sm"
            onClick={handlePreviousPage}
            disabled={!hasPrevious || loading}
          >
            Previous
          </Button>
          <span className="text-sm text-gray-600 dark:text-gray-400">
            Page {currentPage}
          </span>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleNextPage}
            disabled={!hasNext || loading}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
};

export default PageList;
