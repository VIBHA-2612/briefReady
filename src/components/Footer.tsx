import React from 'react';
import { Link } from 'react-router-dom';

export const Footer: React.FC = () => {
  return (
    <footer className="no-print border-t border-[#0B2A5B]/15 bg-[#FAFAF7] py-8 text-xs text-[#0B2A5B]/75 dark:border-[#8FA3BF]/20 dark:bg-[#07162E] dark:text-slate-300">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/"
            aria-label="BriefReady home"
            className="inline-flex items-center rounded dark:bg-[#FAFAF7] dark:px-1.5 dark:py-0.5"
          >
            <img
              src="/assets/briefready-logo.png"
              alt="BriefReady"
              className="h-7 w-auto mix-blend-multiply dark:mix-blend-normal"
            />
          </Link>
          <span aria-hidden="true" className="text-[#8FA3BF]">·</span>
          <span className="font-medium text-[#0B2A5B] dark:text-slate-200">
            Ask before you assume.
          </span>
          <span aria-hidden="true" className="text-[#8FA3BF]">·</span>
          <span>Results must be reviewed. Everything is editable.</span>
        </div>

        <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-4 sm:gap-6 font-medium">
          <Link to="/" className="rounded px-1 py-1.5 hover:text-[#0B2A5B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#07A99C] dark:hover:text-white whitespace-nowrap">
            Analyzer
          </Link>
          <Link to="/how-it-works" className="rounded px-1 py-1.5 hover:text-[#0B2A5B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#07A99C] dark:hover:text-white whitespace-nowrap">
            How It Works
          </Link>
          <Link to="/sample-briefs" className="rounded px-1 py-1.5 hover:text-[#0B2A5B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#07A99C] dark:hover:text-white whitespace-nowrap">
            Sample Briefs
          </Link>
          <Link to="/accuracy" className="rounded px-1 py-1.5 hover:text-[#0B2A5B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#07A99C] dark:hover:text-white whitespace-nowrap">
            Accuracy
          </Link>
        </nav>
      </div>
    </footer>
  );
};
