import React, { useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';

interface NavbarProps {
  onStartDemo: () => void;
  isLoading?: boolean;
}

const NAV_ITEMS = [
  { to: '/', label: 'Analyzer', end: true },
  { to: '/how-it-works', label: 'How It Works', end: false },
  { to: '/sample-briefs', label: 'Sample Briefs', end: false },
  { to: '/accuracy', label: 'Accuracy', end: false },
];

export const Navbar: React.FC<NavbarProps> = ({ onStartDemo, isLoading = false }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  React.useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[#0B2A5B]/15 bg-[#FAFAF7]/95 backdrop-blur-sm dark:border-[#8FA3BF]/20 dark:bg-[#07162E]/95">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:gap-8 lg:px-8">
        {/* Zone 1: Exact BriefReady logo (~32px mobile, ~40px desktop) */}
        <Link
          to="/"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="BriefReady home"
          className="inline-flex items-center shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#07A99C] dark:bg-[#FAFAF7] dark:px-2 dark:py-0.5"
        >
          <img
            src="/assets/briefready-logo.png"
            alt="BriefReady — Ask before you assume."
            className="h-8 w-auto sm:h-10 mix-blend-multiply dark:mix-blend-normal"
          />
        </Link>

        {/* Zone 2: Desktop single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#0B2A5B]/75 dark:text-slate-300"
        >
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 rounded px-1 py-1 transition-colors hover:text-[#0B2A5B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#07A99C] dark:hover:text-white ${
                  isActive
                    ? 'border-b-2 border-[#07A99C] font-semibold text-[#0B2A5B] dark:text-white'
                    : 'border-b-2 border-transparent'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: Teal Judge Demo CTA + mobile menu toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={isLoading}
            onClick={() => {
              setMobileMenuOpen(false);
              onStartDemo();
            }}
            className="min-h-[40px] rounded-lg bg-[#07A99C] px-4 py-2 text-xs font-bold text-[#0B2A5B] transition-colors hover:bg-[#06968A] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B2A5B] dark:focus-visible:outline-white"
          >
            Judge Demo
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-menu"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex min-h-[44px] min-w-[44px] md:hidden items-center justify-center rounded-lg border border-[#8FA3BF]/60 bg-white p-2 text-[#0B2A5B] hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#07A99C] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile collapsible menu */}
      {mobileMenuOpen && (
        <nav
          id="mobile-nav-menu"
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#0B2A5B]/15 bg-[#FAFAF7] px-4 py-3 dark:border-[#8FA3BF]/20 dark:bg-[#07162E]"
        >
          <div className="flex flex-col space-y-1">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `min-h-[44px] flex items-center rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#07A99C] ${
                    isActive
                      ? 'bg-[#07A99C]/15 font-semibold text-[#0B2A5B] dark:bg-[#07A99C]/20 dark:text-white'
                      : 'text-[#0B2A5B]/80 hover:bg-[#0B2A5B]/5 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
};

interface ThemeToggleProps {
  theme: 'light' | 'dark';
  onToggle: () => void;
  variant?: 'hero' | 'surface';
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  theme,
  onToggle,
}) => {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      className="inline-flex items-center gap-2 rounded-lg border border-[#8FA3BF]/60 bg-white px-3 py-1.5 text-xs font-medium text-[#0B2A5B] transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#07A99C] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
    >
      {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
      <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
    </button>
  );
};
