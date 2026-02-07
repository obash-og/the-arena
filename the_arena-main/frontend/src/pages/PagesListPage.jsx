import BasicLayout from '../components/layout/BasicLayout';
import PageList from '../components/pages/PageList';
import usePageTitle from '../hooks/usePageTitle';

/**
 * PagesListPage
 * 
 * Displays a list of all available pages.
 * Uses BasicLayout for consistent navigation and PageList for content.
 * 
 * Requirements: 5.2
 */
const PagesListPage = () => {
  // Set page title
  usePageTitle('Pages');

  return (
    <BasicLayout>
      <PageList />
    </BasicLayout>
  );
};

export default PagesListPage;
