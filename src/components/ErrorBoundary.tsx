import React from 'react';
import { AlertTriangle, RotateCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'An unexpected interface error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[BriefReady ErrorBoundary]', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="paper-grain flex min-h-screen items-center justify-center px-4 py-12 text-[#0B2A5B]">
          <div className="w-full max-w-md rounded-[12px] border border-[#0B2A5B]/25 bg-white p-6 text-center shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[10px] border border-[#EF4444]/40 bg-[#EF4444]/10 text-[#EF4444]">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h1 className="font-display mt-4 text-2xl font-bold text-[#0B2A5B]">
              Something went wrong.
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#0B2A5B]/75">
              BriefReady hit an unexpected error while rendering this view. Your browser state was safely cleared—please reload to continue.
            </p>
            {this.state.message && (
              <p className="font-mono mt-3 rounded-[8px] border border-[#8FA3BF]/40 bg-[#FAFAF7] px-3 py-2 text-xs text-[#0B2A5B]/75">
                {this.state.message}
              </p>
            )}
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[8px] bg-[#07A99C] px-5 py-2.5 text-sm font-bold text-[#0B2A5B] transition-colors hover:bg-[#06968A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B2A5B]"
            >
              <RotateCw className="h-4 w-4" />
              <span>Reload</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
