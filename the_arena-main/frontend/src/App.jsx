import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import { FeedProvider } from "./contexts/FeedContext";
import { PredictionProvider } from "./contexts/PredictionContext";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import RoleProtectedRoute from "./components/auth/RoleProtectedRoute";
import SuspenseLoader from "./components/shared/SuspenseLoader";
import CelebrationManager from "./components/notifications/CelebrationManager";

// Lazy load pages for code splitting
const LoginPage = lazy(() => import("./pages/LoginPage"));
const RegisterPage = lazy(() => import("./pages/RegisterPage"));
const EmailVerificationPage = lazy(() => import("./pages/EmailVerificationPage"));
const VerifyEmailCallback = lazy(() => import("./pages/VerifyEmailCallback"));
const PasswordResetPage = lazy(() => import("./pages/PasswordResetPage"));
const PasswordResetConfirmPage = lazy(() =>
  import("./pages/PasswordResetConfirmPage")
);
const DashboardPage = lazy(() => import("./pages/DashboardPage"));
const CommunitiesPage = lazy(() => import("./pages/CommunitiesPage"));
const CommunityPage = lazy(() => import("./pages/CommunityPage"));
const PredictionsPage = lazy(() => import("./pages/PredictionsPage"));
const ProfilePage = lazy(() => import("./pages/ProfilePage"));
const LeaderboardPage = lazy(() => import("./pages/LeaderboardPage"));
const FanCamPage = lazy(() => import("./pages/FanCamPage"));
const FeedbackPage = lazy(() => import("./pages/FeedbackPage"));
const PostDetailPage = lazy(() => import("./pages/PostDetailPage"));
const FeedPage = lazy(() => import("./pages/FeedPage"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));
const SearchPage = lazy(() => import("./pages/SearchPage"));
const CommunityManagementPage = lazy(() =>
  import("./pages/CommunityManagementPage")
);
const CommunityInvitesPage = lazy(() => import("./pages/CommunityInvitesPage"));
const JoinViaLinkPage = lazy(() => import("./pages/JoinViaLinkPage"));
const AcceptInvitePage = lazy(() => import("./pages/AcceptInvitePage"));
const PredictionsManagementPage = lazy(() =>
  import("./pages/PredictionsManagementPage")
);
const StatsOverviewPage = lazy(() => import("./pages/stats/StatsOverviewPage"));
const StatsAnalyticsPage = lazy(() =>
  import("./pages/stats/StatsAnalyticsPage")
);
const StatsGameWeeksPage = lazy(() =>
  import("./pages/stats/StatsGameWeeksPage")
);
const NotificationsPage = lazy(() => import("./pages/NotificationsPage"));
const OnboardingPage = lazy(() => import("./pages/OnboardingPage"));
const MiniLeaguesPage = lazy(() => import("./pages/MiniLeaguesPage"));
const CreateMiniLeaguePage = lazy(() => import("./pages/CreateMiniLeaguePage"));
const JoinMiniLeaguePage = lazy(() => import("./pages/JoinMiniLeaguePage"));
const MiniLeagueDetailPage = lazy(() => import("./pages/MiniLeagueDetailPage"));
const PageDetailPage = lazy(() => import("./pages/PageDetailPage"));
const PagesListPage = lazy(() => import("./pages/PagesListPage"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));

function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <FeedProvider>
            <PredictionProvider>
              <CelebrationManager />
              <Suspense fallback={<SuspenseLoader />}>
                <Routes>
                  {/* Auth routes */}
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route
                    path="/email-verification"
                    element={<EmailVerificationPage />}
                  />
                  <Route
                    path="/verify-email"
                    element={<VerifyEmailCallback />}
                  />
                  <Route
                    path="/password-reset"
                    element={<PasswordResetPage />}
                  />
                  <Route
                    path="/password-reset-confirm"
                    element={<PasswordResetConfirmPage />}
                  />

                  {/* Onboarding route - Protected */}
                  <Route
                    path="/onboarding"
                    element={
                      <ProtectedRoute>
                        <OnboardingPage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Public routes - No authentication required */}
                  <Route path="/" element={<FeedPage />} />
                  <Route path="/feed" element={<FeedPage />} />
                  <Route path="/posts/:postId" element={<PostDetailPage />} />
                  <Route path="/communities" element={<CommunitiesPage />} />
                  <Route
                    path="/communities/:slug"
                    element={<CommunityPage />}
                  />
                  <Route path="/leaderboard" element={<LeaderboardPage />} />
                  <Route path="/search" element={<SearchPage />} />
                  <Route path="/pages" element={<PagesListPage />} />
                  <Route path="/pages/:slug" element={<PageDetailPage />} />

                  {/* Protected routes - Authentication required */}
                  <Route
                    path="/dashboard"
                    element={
                      <ProtectedRoute>
                        <DashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/predictions"
                    element={
                      <ProtectedRoute>
                        <PredictionsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/fancam"
                    element={
                      <ProtectedRoute>
                        <FanCamPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/fancam/:gameId"
                    element={
                      <ProtectedRoute>
                        <FanCamPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="/feedback" element={<FeedbackPage />} />
                  <Route
                    path="/profile"
                    element={
                      <ProtectedRoute>
                        <ProfilePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/profile/:userId"
                    element={
                      <ProtectedRoute>
                        <ProfilePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/settings"
                    element={
                      <ProtectedRoute>
                        <SettingsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/notifications"
                    element={
                      <ProtectedRoute>
                        <NotificationsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/mini-leagues"
                    element={
                      <ProtectedRoute>
                        <MiniLeaguesPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/mini-leagues/create"
                    element={
                      <ProtectedRoute>
                        <CreateMiniLeaguePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/mini-leagues/join"
                    element={
                      <ProtectedRoute>
                        <JoinMiniLeaguePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/mini-leagues/:id"
                    element={
                      <ProtectedRoute>
                        <MiniLeagueDetailPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/stats"
                    element={
                      <ProtectedRoute>
                        <StatsOverviewPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/stats/analytics"
                    element={
                      <ProtectedRoute>
                        <StatsAnalyticsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/stats/gameweeks"
                    element={
                      <ProtectedRoute>
                        <StatsGameWeeksPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/stats/:userId"
                    element={
                      <ProtectedRoute>
                        <StatsOverviewPage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Management routes */}
                  <Route
                    path="/manage/communities"
                    element={
                      <ProtectedRoute>
                        <RoleProtectedRoute requiredRole="community_manager">
                          <CommunityManagementPage />
                        </RoleProtectedRoute>
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/communities/invites"
                    element={
                      <ProtectedRoute>
                        <CommunityInvitesPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/communities/join/:token"
                    element={
                      <ProtectedRoute>
                        <JoinViaLinkPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/communities/invite/:token"
                    element={
                      <ProtectedRoute>
                        <AcceptInvitePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/manage/predictions"
                    element={
                      <ProtectedRoute>
                        <RoleProtectedRoute requiredRole="staff">
                          <PredictionsManagementPage />
                        </RoleProtectedRoute>
                      </ProtectedRoute>
                    }
                  />

                  {/* 404 route */}
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
            </PredictionProvider>
          </FeedProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;
