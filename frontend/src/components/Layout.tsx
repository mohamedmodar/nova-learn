import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { LogOut, Menu, LogIn } from 'lucide-react';
import { Chatbot } from './shared/Chatbot';
import Logo from './shared/Logo';

interface LayoutProps {
  children: React.ReactNode;
}

const initials = (name?: string) =>
  (name || '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('') || 'N';

export const Wordmark: React.FC<{ className?: string; tone?: 'dark' | 'light' }> = ({ className = '', tone = 'dark' }) => (
  <span className={`flex items-center gap-2 ${className}`}>
    <Logo className="h-8 w-8 shrink-0" />
    <span className={`font-display text-lg font-bold tracking-tight ${tone === 'light' ? 'text-fog' : 'text-gray-900'}`}>
      NovaLearn
    </span>
  </span>
);

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navigationItems = [
    { path: '/home', label: 'Home', auth: true },
    { path: '/courses', label: 'Courses', auth: false },
    //{ path: '/search', label: 'Search', auth: true },
    { path: '/progress', label: 'Progress', auth: true },
    { path: '/about-us', label: 'About Us', auth: false },
  ];

  const publicNavItems = navigationItems.filter((item) => !item.auth);
  const visibleItems = user ? navigationItems : publicNavItems;

  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-fog"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-40 border-b border-gray-200/70 bg-background/80 backdrop-blur-md supports-[backdrop-filter]:bg-background/70">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-6 px-4 md:px-6 lg:px-8">
          <Link to="/home" aria-label="NovaLearn home" className="shrink-0 rounded-md">
            <Wordmark />
          </Link>

          <nav aria-label="Main" className="hidden md:block">
            <ul className="flex items-center gap-1">
              {visibleItems.map((item) => (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    aria-current={isActive(item.path) ? 'page' : undefined}
                    className={`rounded-full px-3.5 py-2 text-[0.94rem] font-medium transition-colors ${
                      isActive(item.path)
                        ? 'bg-ink text-fog'
                        : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="ml-auto flex items-center gap-2">
            {user ? (
              <>
                <Link
                  to="/profile"
                  title="Profile settings"
                  aria-label="Profile settings"
                  className="hidden h-9 w-9 items-center justify-center rounded-full bg-blue-100 font-display text-sm font-bold text-blue-800 ring-offset-2 transition hover:ring-2 hover:ring-blue-300 sm:flex"
                >
                  {initials(user.full_name)}
                </Link>
                <Button onClick={handleLogout} variant="ghost" className="hidden rounded-full text-gray-600 md:inline-flex">
                  <LogOut className="h-4 w-4" />
                  Log out
                </Button>
              </>
            ) : (
              <Button asChild className="hidden rounded-full px-5 md:inline-flex">
                <Link to="/login">
                  <LogIn className="h-4 w-4" />
                  Log in
                </Link>
              </Button>
            )}

            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-full md:hidden" aria-label="Open menu">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="flex w-[18rem] flex-col">
                <SheetHeader className="text-left">
                  <SheetTitle>
                    <Wordmark />
                  </SheetTitle>
                </SheetHeader>
                <nav aria-label="Mobile" className="mt-6">
                  <ul className="flex flex-col gap-1">
                    {visibleItems.map((item) => (
                      <li key={item.path}>
                        <Link
                          to={item.path}
                          onClick={() => setMenuOpen(false)}
                          aria-current={isActive(item.path) ? 'page' : undefined}
                          className={`block rounded-xl px-4 py-3 font-display text-lg font-semibold ${
                            isActive(item.path) ? 'bg-ink text-fog' : 'text-gray-800 hover:bg-gray-100'
                          }`}
                        >
                          {item.label}
                        </Link>
                      </li>
                    ))}
                    {user && (
                      <li>
                        <Link
                          to="/profile"
                          onClick={() => setMenuOpen(false)}
                          className={`block rounded-xl px-4 py-3 font-display text-lg font-semibold ${
                            isActive('/profile') ? 'bg-ink text-fog' : 'text-gray-800 hover:bg-gray-100'
                          }`}
                        >
                          Profile
                        </Link>
                      </li>
                    )}
                  </ul>
                </nav>
                <div className="mt-auto pt-6">
                  {user ? (
                    <Button
                      onClick={() => {
                        setMenuOpen(false);
                        handleLogout();
                      }}
                      variant="outline"
                      className="w-full rounded-full"
                    >
                      <LogOut className="h-4 w-4" />
                      Log out
                    </Button>
                  ) : (
                    <Button asChild className="w-full rounded-full">
                      <Link to="/login" onClick={() => setMenuOpen(false)}>
                        <LogIn className="h-4 w-4" />
                        Log in
                      </Link>
                    </Button>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 md:px-6 md:py-8 lg:px-8 lg:py-10">
        {children}
      </main>

      <footer className="border-t border-gray-200 bg-card">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-10 md:flex-row md:items-start md:justify-between md:px-6 lg:px-8">
          <div className="max-w-sm">
            <Wordmark />
            <p className="mt-3 text-sm leading-relaxed text-gray-600">
              Course recommendations shaped by your goals, your skills and the feedback you give.
            </p>
          </div>
          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
              {visibleItems.map((item) => (
                <li key={item.path}>
                  <Link to={item.path} className="text-gray-600 underline-offset-4 hover:text-gray-900 hover:underline">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="mx-auto w-full max-w-7xl px-4 pb-8 text-xs text-gray-500 md:px-6 lg:px-8">
          © {new Date().getFullYear()} NovaLearn
        </div>
      </footer>

      <Chatbot />
    </div>
  );
};

export default Layout;
