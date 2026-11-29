import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertCircle, RefreshCw, ChevronDown, ChevronUp } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallbackMessage?: string;
  fallbackMessageTa?: string;
  isTamil?: boolean;
  onReset?: () => void;
  className?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
  showDetails: boolean;
}

export class CardErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    showDetails: false,
  };

  public static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  private isChunkError(error: Error | null): boolean {
    if (!error) return false;
    const msg = String(error.message || '').toLowerCase();
    return (
      error.name === 'ChunkLoadError' ||
      msg.includes('failed to fetch dynamically imported module') ||
      msg.includes('loading chunk') ||
      msg.includes('importing a module script failed') ||
      msg.includes('error loading dynamically imported module')
    );
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('⚠️ CardErrorBoundary caught error in section:', error.message);

    // If this is a chunk load error (new deploy with different hashes), trigger silent reload
    if (this.isChunkError(error)) {
      const guardKey = 'edumind_card_chunk_guard';
      const last = parseInt(sessionStorage.getItem(guardKey) || '0', 10);
      if (Date.now() - last > 30000) {
        sessionStorage.setItem(guardKey, String(Date.now()));
        if ('caches' in window) {
          caches.keys().then((names) => {
            for (const n of names) void caches.delete(n);
          }).catch(() => {});
        }
        window.location.reload();
      }
      return;
    }

    // Report non-chunk error telemetry to backend
    try {
      const backendUrl = (import.meta as any).env?.VITE_BACKEND_URL || 'https://edumind-backend-ropy.onrender.com';
      void fetch(`${backendUrl}/api/error-log`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          error: error.message,
          stack: error.stack,
          componentStack: errorInfo.componentStack,
          url: window.location.href,
          timestamp: new Date().toISOString(),
          userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : ''
        }),
        keepalive: true
      }).catch(() => {});
    } catch {}
  }

  private handleRetry = () => {
    this.setState({ hasError: false, error: null, showDetails: false });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  public render() {
    if (this.state.hasError) {
      // Chunk-load errors → never shown to user, display small spinner while reloading
      if (this.isChunkError(this.state.error)) {
        return (
          <div className="flex items-center justify-center p-4 space-x-2 text-slate-500">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
            <span className="text-xs font-semibold">
              {this.props.isTamil ? 'ஏற்றுகிறது…' : 'Loading…'}
            </span>
          </div>
        );
      }

      const isTa = this.props.isTamil ?? false;
      const defaultMsg = isTa
        ? 'இப்பகுதியை ஏற்றுவதில் சிக்கல் ஏற்பட்டது'
        : "Couldn't load this section";
      const message = isTa
        ? this.props.fallbackMessageTa || defaultMsg
        : this.props.fallbackMessage || defaultMsg;

      return (
        <div
          className={`rounded-xl border border-indigo-200/80 bg-white/90 p-3.5 text-slate-800 shadow-xs transition-all my-2 ${
            this.props.className || ''
          }`}
        >
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-indigo-500 shrink-0" />
              <span className="text-xs sm:text-sm font-semibold text-slate-900">
                {message}
              </span>
            </div>

            <button
              type="button"
              onClick={this.handleRetry}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-95"
            >
              <RefreshCw className="h-3 w-3" />
              <span>{isTa ? 'மீண்டும் முயற்சிக்க' : 'Tap to retry'}</span>
            </button>
          </div>

          {/* Collapsible Technical Details */}
          {this.state.error && (
            <div className="mt-2 pt-2 border-t border-slate-100 text-[11px]">
              <button
                type="button"
                onClick={() => this.setState({ showDetails: !this.state.showDetails })}
                className="text-slate-500 font-medium hover:text-slate-800 flex items-center gap-1 cursor-pointer"
              >
                {this.state.showDetails ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                <span>{isTa ? 'விவரங்கள்' : 'Details'}</span>
              </button>

              {this.state.showDetails && (
                <div className="mt-1.5 rounded-lg bg-slate-900/95 p-2 font-mono text-[10px] text-slate-200 select-all overflow-x-auto max-h-36">
                  {this.state.error.message}
                </div>
              )}
            </div>
          )}
        </div>
      );
    }

    return this.props.children;
  }
}
