/**
 * Root React application wiring QueryClientProvider, AuthProvider, BrowserRouter,
 * responsive AppLayout, and the full Gate 5 sitemap & route guards (ADR-018, ADR-020).
 */

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { NotFoundPage } from '@/components/layout/NotFoundPage';
import { ScrollToTop } from '@/components/layout/ScrollToTop';
import { AdminConsolePage } from '@/features/admin/AdminConsolePage';
import { AccountPage } from '@/features/auth/AccountPage';
import { AuthProvider } from '@/features/auth/AuthContext';
import { LoginPage } from '@/features/auth/LoginPage';
import { RegisterPage } from '@/features/auth/RegisterPage';
import { GuestOnly, RequireAuth, RequireRole } from '@/features/auth/RouteGuards';
import { EventDetailPage } from '@/features/events/EventDetailPage';
import { EventDiscoveryPage } from '@/features/events/EventDiscoveryPage';
import { CreateEventPage } from '@/features/organiser/CreateEventPage';
import { EditEventPage } from '@/features/organiser/EditEventPage';
import { EventAttendeesPage } from '@/features/organiser/EventAttendeesPage';
import { OrganiserDashboardPage } from '@/features/organiser/OrganiserDashboardPage';
import { OrganiserProfilePage } from '@/features/organiser/OrganiserProfilePage';
import { PublicOrganiserPage } from '@/features/organiser/PublicOrganiserPage';
import { MyBookingsPage } from '@/features/reservations/MyBookingsPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

/** Top-level Eventra application mounted into #root. */
export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            <Route element={<AppLayout />}>
              {/* Public discovery & viewing routes */}
              <Route path="/" element={<EventDiscoveryPage />} />
              <Route path="/events/:id" element={<EventDetailPage />} />
              <Route path="/organisers/:id" element={<PublicOrganiserPage />} />

              {/* Guest-only auth routes */}
              <Route
                path="/login"
                element={
                  <GuestOnly>
                    <LoginPage />
                  </GuestOnly>
                }
              />
              <Route
                path="/register"
                element={
                  <GuestOnly>
                    <RegisterPage />
                  </GuestOnly>
                }
              />

              {/* Authenticated attendee & account routes */}
              <Route
                path="/bookings"
                element={
                  <RequireAuth>
                    <MyBookingsPage />
                  </RequireAuth>
                }
              />
              <Route
                path="/account"
                element={
                  <RequireAuth>
                    <AccountPage />
                  </RequireAuth>
                }
              />

              {/* Organiser workspace routes */}
              <Route
                path="/organiser"
                element={
                  <RequireRole roles={['organiser', 'admin']}>
                    <OrganiserDashboardPage />
                  </RequireRole>
                }
              />
              <Route
                path="/organiser/events/new"
                element={
                  <RequireRole roles={['organiser', 'admin']}>
                    <CreateEventPage />
                  </RequireRole>
                }
              />
              <Route
                path="/organiser/events/:id/edit"
                element={
                  <RequireRole roles={['organiser', 'admin']}>
                    <EditEventPage />
                  </RequireRole>
                }
              />
              <Route
                path="/organiser/events/:id/attendees"
                element={
                  <RequireRole roles={['organiser', 'admin']}>
                    <EventAttendeesPage />
                  </RequireRole>
                }
              />
              <Route
                path="/organiser/profile"
                element={
                  <RequireRole roles={['organiser', 'admin']}>
                    <OrganiserProfilePage />
                  </RequireRole>
                }
              />

              {/* Admin console */}
              <Route
                path="/admin"
                element={
                  <RequireRole roles={['admin']}>
                    <AdminConsolePage />
                  </RequireRole>
                }
              />

              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
