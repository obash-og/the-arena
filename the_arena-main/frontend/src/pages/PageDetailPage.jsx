import { useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import BasicLayout from '../components/layout/BasicLayout';
import PageDisplay from '../components/pages/PageDisplay';
import useSEO from '../hooks/useSEO';

/**
 * PageDetailPage
 * 
 * Displays a single page by slug with SEO metadata.
 * Uses BasicLayout for consistent navigation and PageDisplay for content.
 * Dynamically updates page title and meta tags based on page content.
 * 
 * Requirements: 5.1, 5.3
 */
const PageDetailPage = () => {
  const { slug } = useParams();
  const [pageData, setPageData] = useState(null);

  // Helper function to extract plain text from HTML for meta description
  const extractPlainText = (html) => {
    if (!html) return '';
    
    // Create a temporary div to parse HTML
    const temp = document.createElement('div');
    temp.innerHTML = html;
    
    // Get text content and clean it up
    const text = temp.textContent || temp.innerText || '';
    return text.trim().substring(0, 160); // Limit to 160 characters for meta description
  };

  // Callback to handle page load and update SEO
  const handlePageLoad = useCallback((page) => {
    setPageData(page);
  }, []);

  // Set up SEO metadata
  useSEO({
    title: pageData?.title || 'Page',
    description: pageData?.meta_description || (pageData?.content ? extractPlainText(pageData.content) : 'View page content on The Arena Hive'),
    url: `${window.location.origin}/pages/${slug}`,
    type: 'article',
  });

  return (
    <BasicLayout>
      <PageDisplay slug={slug} onPageLoad={handlePageLoad} />
    </BasicLayout>
  );
};

export default PageDetailPage;
