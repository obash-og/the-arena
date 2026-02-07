import DashboardLayout from '../components/layout/DashboardLayout';
import LeftSidebar from '../components/dashboard/LeftSidebar';
import RightSidebar from '../components/dashboard/RightSidebar';
import CenterFeed from '../components/dashboard/CenterFeed';
import { useFeed } from '../contexts/FeedContext';
import usePageTitle from '../hooks/usePageTitle';

function DashboardPage() {
  usePageTitle('Dashboard');
  const { 
    filters, 
    toggleLeagueFilter, 
    toggleNetworkFilter
  } = useFeed();

  return (
    <DashboardLayout
      leftSidebar={
        <LeftSidebar
          isNetworkFilterActive={filters.network}
          onNetworkFilterToggle={toggleNetworkFilter}
          selectedLeagues={filters.leagues}
          onLeagueToggle={toggleLeagueFilter}
        />
      }
      rightSidebar={<RightSidebar />}
    >
      <CenterFeed />
    </DashboardLayout>
  );
}

export default DashboardPage;
