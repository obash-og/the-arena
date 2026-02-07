import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { fetchPage } from "../../services/apiHelpers";
import Loader from "../shared/Loader";
import ErrorDisplay from "../shared/ErrorDisplay";

/**
 * PageDisplay Component
 *
 * Displays a single page by slug with title, content, and metadata.
 * Handles loading and error states.
 * Renders HTML content safely using dangerouslySetInnerHTML.
 *
 * Requirements: 4.1, 5.1, 5.3
 */
const PageDisplay = ({ slug: propSlug, onPageLoad }) => {
  const { slug: paramSlug } = useParams();
  const slug = propSlug || paramSlug;

  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchPageData = async () => {
    if (!slug) {
      setError("No page slug provided");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const data = await fetchPage(slug);
      setPage(data);
      
      // Notify parent component that page has loaded
      if (onPageLoad && data) {
        onPageLoad(data);
      }
    } catch (err) {
      console.error("Error fetching page:", err);

      if (err.status === 404) {
        setError("Page not found");
      } else {
        setError(err.message || "Failed to load page. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPageData();
  }, [slug]);

  // Loading state
  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <Loader size="lg" text="Loading page..." />
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <ErrorDisplay
          error={error}
          title="Unable to Load Page"
          onRetry={fetchPageData}
          retryLabel="Retry"
        />
      </div>
    );
  }

  // No page found
  if (!page) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <ErrorDisplay
          error="Page not found"
          title="Page Not Found"
          variant="warning"
        />
      </div>
    );
  }

  // Render page content
  return (
    <article className="max-w-4xl mx-auto px-4 py-8">
      {/* Page Header */}
      <header className="mb-8">
        <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 dark:text-gray-100 mb-4">
          {page.title}
        </h1>

        {/* Metadata */}
        <div className="flex flex-wrap gap-4 text-sm text-gray-600 dark:text-gray-400">
          {page.updated_at && (
            <time dateTime={page.updated_at}>
              Last updated:{" "}
              {new Date(page.updated_at).toLocaleDateString("en-US", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </time>
          )}
        </div>
      </header>

      {/* Page Content */}
      <div
        className="prose prose-lg dark:prose-invert max-w-none
          prose-headings:text-gray-900 dark:prose-headings:text-gray-100
          prose-p:text-gray-700 dark:prose-p:text-gray-300
          prose-a:text-primary-600 dark:prose-a:text-primary-400
          prose-strong:text-gray-900 dark:prose-strong:text-gray-100
          prose-ul:text-gray-700 dark:prose-ul:text-gray-300
          prose-ol:text-gray-700 dark:prose-ol:text-gray-300
          prose-li:text-gray-700 dark:prose-li:text-gray-300
          prose-code:text-gray-900 dark:prose-code:text-gray-100
          prose-pre:bg-gray-100 dark:prose-pre:bg-gray-800
          prose-blockquote:text-gray-700 dark:prose-blockquote:text-gray-300
          prose-hr:border-gray-300 dark:prose-hr:border-gray-700
          [&_*]:!text-inherit [&_h1]:!text-gray-900 [&_h1]:dark:!text-gray-100
          [&_h2]:!text-gray-900 [&_h2]:dark:!text-gray-100
          [&_h3]:!text-gray-900 [&_h3]:dark:!text-gray-100
          [&_h4]:!text-gray-900 [&_h4]:dark:!text-gray-100
          [&_h5]:!text-gray-900 [&_h5]:dark:!text-gray-100
          [&_h6]:!text-gray-900 [&_h6]:dark:!text-gray-100
          [&_p]:!text-gray-700 [&_p]:dark:!text-gray-300
          [&_li]:!text-gray-700 [&_li]:dark:!text-gray-300
          [&_span]:!text-gray-700 [&_span]:dark:!text-gray-300
          [&_div]:!text-gray-700 [&_div]:dark:!text-gray-300"
        dangerouslySetInnerHTML={{ __html: page.content }}
      />
    </article>
  );
};

export default PageDisplay;
