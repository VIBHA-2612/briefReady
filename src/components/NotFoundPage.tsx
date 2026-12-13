import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export const NotFoundPage: React.FC = () => {
  return (
    <main className="paper-grain mx-auto flex min-h-[65vh] max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-[12px] border border-[#0B2A5B]/20 bg-white p-2 shadow-xs dark:bg-[#FAFAF7]">
        <img
          src="/assets/briefready-icon.png"
          alt=""
          className="h-12 w-12 object-contain"
        />
      </div>
      <p className="font-mono mt-4 text-xs font-bold uppercase tracking-wider text-[#06756C] dark:text-[#07A99C]">
        404 · Route missing
      </p>
      <h1 className="font-display mt-1 text-3xl font-bold text-[#0B2A5B] dark:text-white">
        Page not found
      </h1>
      <p className="mt-2 text-sm text-[#0B2A5B]/75 dark:text-slate-300">
        That route doesn&apos;t exist in BriefReady—unlike unconfirmed requirements, we won&apos;t make it up.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#07A99C] px-5 py-2.5 text-xs font-bold text-[#0B2A5B] transition-colors hover:bg-[#06968A]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Return to Analyzer</span>
      </Link>
    </main>
  );
};
