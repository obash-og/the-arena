import { useEffect } from 'react';

/**
 * Custom hook to manage SEO meta tags for pages
 * @param {Object} seoData - SEO configuration object
 * @param {string} seoData.title - Page title
 * @param {string} seoData.description - Page description
 * @param {string} seoData.image - Open Graph image URL
 * @param {string} seoData.url - Canonical URL
 * @param {string} seoData.type - Open Graph type (website, article, etc.)
 * @param {Object} seoData.structuredData - JSON-LD structured data
 * @param {string} seoData.twitterCard - Twitter card type (summary, summary_large_image)
 */
const useSEO = ({
  title,
  description,
  image,
  url,
  type = 'website',
  structuredData,
  twitterCard = 'summary_large_image'
}) => {
  useEffect(() => {
    const arenaIcon = '⚽';
    const defaultTitle = `${arenaIcon} The Arena Hive`;
    const defaultDescription = 'Join The Arena Hive - The ultimate sports prediction and community platform. Make predictions, compete on leaderboards, and connect with fellow sports fans.';
    const defaultImage = `${window.location.origin}/og-image.png`;
    
    // Set page title
    const pageTitle = title ? `${arenaIcon} ${title}` : defaultTitle;
    document.title = pageTitle;

    // Helper function to set or update meta tag
    const setMetaTag = (selector, attribute, content) => {
      if (!content) return;
      
      let element = document.querySelector(selector);
      if (!element) {
        element = document.createElement('meta');
        if (selector.includes('property=')) {
          element.setAttribute('property', selector.match(/property="([^"]+)"/)[1]);
        } else if (selector.includes('name=')) {
          element.setAttribute('name', selector.match(/name="([^"]+)"/)[1]);
        }
        document.head.appendChild(element);
      }
      element.setAttribute('content', content);
    };

    // Helper function to set or update link tag
    const setLinkTag = (rel, href) => {
      if (!href) return;
      
      let element = document.querySelector(`link[rel="${rel}"]`);
      if (!element) {
        element = document.createElement('link');
        element.setAttribute('rel', rel);
        document.head.appendChild(element);
      }
      element.setAttribute('href', href);
    };

    // Set basic meta tags
    setMetaTag('meta[name="description"]', 'content', description || defaultDescription);

    // Set Open Graph tags
    setMetaTag('meta[property="og:title"]', 'content', title || 'The Arena Hive');
    setMetaTag('meta[property="og:description"]', 'content', description || defaultDescription);
    setMetaTag('meta[property="og:image"]', 'content', image || defaultImage);
    setMetaTag('meta[property="og:url"]', 'content', url || window.location.href);
    setMetaTag('meta[property="og:type"]', 'content', type);
    setMetaTag('meta[property="og:site_name"]', 'content', 'The Arena Hive');

    // Set Twitter Card tags
    setMetaTag('meta[name="twitter:card"]', 'content', twitterCard);
    setMetaTag('meta[name="twitter:title"]', 'content', title || 'The Arena Hive');
    setMetaTag('meta[name="twitter:description"]', 'content', description || defaultDescription);
    setMetaTag('meta[name="twitter:image"]', 'content', image || defaultImage);

    // Set canonical URL
    setLinkTag('canonical', url || window.location.href);

    // Set structured data (JSON-LD)
    if (structuredData) {
      let scriptElement = document.querySelector('script[type="application/ld+json"]');
      if (!scriptElement) {
        scriptElement = document.createElement('script');
        scriptElement.setAttribute('type', 'application/ld+json');
        document.head.appendChild(scriptElement);
      }
      scriptElement.textContent = JSON.stringify(structuredData);
    }

    // Cleanup function
    return () => {
      document.title = defaultTitle;
    };
  }, [title, description, image, url, type, structuredData, twitterCard]);
};

export default useSEO;
