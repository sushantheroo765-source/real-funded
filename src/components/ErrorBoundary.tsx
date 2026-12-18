import React from 'react';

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
      message: error.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#070A11] text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#0E131F] border border-slate-800 rounded-xl p-6 space-y-4">
            <h2 className="text-xl font-semibold text-white">Application Error</h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Something went wrong while syncing your trading workspace. Reload to recover safely.
            </p>
            <pre className="text-xs font-mono text-rose-300 bg-black/40 border border-slate-800 rounded-lg p-3 overflow-x-auto">
              {this.state.message}
            </pre>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-medium bg-emerald-500 text-slate-950 rounded-lg hover:bg-emerald-400 transition-colors"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
