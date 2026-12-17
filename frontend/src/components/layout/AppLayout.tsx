/**
 * Primary application shell with sticky role-aware header, theme toggle,
 * responsive mobile navigation drawer, main viewport, and footer.
 */

import {
  CalendarPlus,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  Ticket,
  UserCircle,
  X,
} from 'lucide-react';
import * as React from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/features/auth/useAuth';
import { useTheme } from '@/hooks/useTheme';
import { cn } from '@/lib/utils';

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  end?: boolean;
}

/** Responsive navigation layout wrapping all Eventra pages. */
export function AppLayout() {
  const { user, isAuthenticated, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const isOrganiser = user?.role === 'organiser' || user?.role === 'admin';
  const isAdmin = user?.role === 'admin';

  const navItems: NavItem[] = [
    { to: '/', label: 'Discover', icon: <Ticket className="size-4" />, end: true },
    ...(isAuthenticated
      ? [{ to: '/bookings', label: 'My Bookings', icon: <Ticket className="size-4" /> }]
      : []),
    ...(isOrganiser
      ? [
          {
            to: '/organiser',
            label: 'Organiser',
            icon: <LayoutDashboard className="size-4" />,
          },
        ]
      : []),
    ...(isAdmin
      ? [{ to: '/admin', label: 'Admin', icon: <ShieldCheck className="size-4" /> }]
      : []),
  ];

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    navigate('/');
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border bg-card/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link
              to="/"
              className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-foreground"
            >
              <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
                <Ticket className="size-4" />
              </span>
              <span className="font-serif text-xl">Eventra</span>
            </Link>

            <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-accent text-accent-foreground'
                        : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground',
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {isOrganiser ? (
              <Button asChild size="sm" className="hidden sm:inline-flex">
                <Link to="/organiser/events/new">
                  <CalendarPlus className="size-4" />
                  Create Event
                </Link>
              </Button>
            ) : null}

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </Button>

            {isAuthenticated && user ? (
              <div className="hidden items-center gap-2 md:flex">
                <Button asChild variant="outline" size="sm">
                  <Link to="/account" className="flex items-center gap-2">
                    <UserCircle className="size-4 text-primary" />
                    <span className="max-w-[130px] truncate">{user.fullName}</span>
                    <Badge variant="accent" className="capitalize">
                      {user.role}
                    </Badge>
                  </Link>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={handleLogout}
                  aria-label="Sign out"
                  title="Sign out"
                >
                  <LogOut className="size-4" />
                </Button>
              </div>
            ) : (
              <div className="hidden items-center gap-2 md:flex">
                <Button asChild variant="ghost" size="sm">
                  <Link to="/login">Sign in</Link>
                </Button>
                <Button asChild size="sm">
                  <Link to="/register">Get started</Link>
                </Button>
              </div>
            )}

            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setMobileMenuOpen((open) => !open)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </Button>
          </div>
        </div>

        {/* Responsive mobile drawer */}
        {mobileMenuOpen ? (
          <div className="border-t border-border bg-card px-4 py-4 md:hidden">
            <nav className="flex flex-col gap-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm font-medium',
                      isActive
                        ? 'bg-accent text-accent-foreground'
                        : 'text-foreground hover:bg-accent/60',
                    )
                  }
                >
                  {item.icon}
                  {item.label}
                </NavLink>
              ))}
              {isOrganiser ? (
                <Link
                  to="/organiser/events/new"
                  onClick={() => setMobileMenuOpen(false)}
                  className="mt-1 flex items-center gap-2.5 rounded-md bg-primary px-3 py-2.5 text-sm font-medium text-primary-foreground"
                >
                  <CalendarPlus className="size-4" />
                  Create Event
                </Link>
              ) : null}
            </nav>

            <div className="mt-4 border-t border-border pt-4">
              {isAuthenticated && user ? (
                <div className="flex flex-col gap-2">
                  <Link
                    to="/account"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-sm"
                  >
                    <span className="font-medium">{user.fullName}</span>
                    <Badge variant="accent" className="capitalize">
                      {user.role}
                    </Badge>
                  </Link>
                  <Button type="button" variant="outline" size="sm" onClick={handleLogout}>
                    <LogOut className="size-4" />
                    Sign out
                  </Button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Link to="/login">Sign in</Link>
                  </Button>
                  <Button asChild size="sm" onClick={() => setMobileMenuOpen(false)}>
                    <Link to="/register">Get started</Link>
                  </Button>
                </div>
              )}
            </div>
          </div>
        ) : null}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="mt-16 border-t border-border bg-card">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm text-muted-foreground sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <span className="font-serif font-semibold text-foreground">Eventra</span>
            <span>· Event Management &amp; Ticket Booking</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/" className="hover:text-foreground">
              Explore Events
            </Link>
            {isAuthenticated ? (
              <Link to="/bookings" className="hover:text-foreground">
                My Bookings
              </Link>
            ) : (
              <Link to="/register" className="hover:text-foreground">
                Host an Event
              </Link>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
