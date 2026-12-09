import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw, Home } from 'lucide-react';
import { Link } from 'react-router-dom';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[ZK Voice Hub Error Boundary Captured]:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#07090e] text-white flex items-center justify-center p-4 relative overflow-hidden">
          <div className="absolute top-1/4 -left-20 w-96 h-96 bg-red-600/15 rounded-full blur-[140px] pointer-events-none" />
          <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-[#00e5ff]/10 rounded-full blur-[140px] pointer-events-none" />

          <div className="w-full max-w-lg bg-black/80 border border-red-500/30 rounded-3xl p-8 backdrop-blur-2xl shadow-[0_0_60px_rgba(239,68,68,0.25)] relative z-10 text-center space-y-6">
            <div className="w-20 h-20 mx-auto rounded-2xl bg-gradient-to-tr from-red-500 to-rose-600 p-0.5 shadow-[0_0_30px_rgba(239,68,68,0.4)]">
              <div className="w-full h-full bg-[#0a0c14] rounded-2xl flex items-center justify-center">
                <AlertTriangle className="w-10 h-10 text-red-400" />
              </div>
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                System Runtime Exception
              </h1>
              <p className="text-xs uppercase tracking-widest text-red-400 font-bold">
                ZK Voice Hub Error Interceptor
              </p>
            </div>

            <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl text-left space-y-2">
              <p className="text-xs font-mono text-red-300 break-words">
                {this.state.error?.message || 'An unexpected rendering or application error occurred.'}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
              <button
                onClick={() => window.location.reload()}
                className="w-full sm:flex-1 py-3 px-4 bg-gradient-to-r from-[#00e5ff] to-[#00b4d8] text-black font-extrabold text-xs uppercase tracking-wider rounded-xl hover:shadow-[0_0_20px_rgba(0,229,255,0.4)] transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reload Application</span>
              </button>

              <Link
                to="/"
                onClick={() => this.setState({ hasError: false, error: null })}
                className="w-full sm:flex-1 py-3 px-4 bg-white/5 hover:bg-white/10 text-white border border-white/10 font-bold text-xs uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>Return Home</span>
              </Link>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
