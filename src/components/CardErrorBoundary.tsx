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

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('⚠️ CardErrorBoundary caught error in child component:');
    console.error('Message:', error.message);
    console.error('Stack:', error.stack);
    console.error('Component Stack:', errorInfo.componentStack);
  }

  private handleRetry = () => {
    this.setState({ hasError: false, error: null, showDetails: false });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  public render() {
    if (this.state.hasError) {
      const isTa = this.props.isTamil ?? false;
      const defaultMsg = isTa
        ? 'இந்த அட்டையை ஏற்றுவதில் தற்காலிகக் கோளாறு ஏற்பட்டது.'
        : 'Could not display this content.';
      const message = isTa
        ? this.props.fallbackMessageTa || defaultMsg
        : this.props.fallbackMessage || defaultMsg;

      return (
        <div
          className={`rounded-2xl border-2 border-amber-300/80 bg-amber-50/80 p-4 text-slate-800 shadow-xs transition-all my-2 ${
            this.props.className || ''
          }`}
        >
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
              <span className="text-xs sm:text-sm font-bold text-amber-950">
                {message}
              </span>
            </div>

            <button
              type="button"
              onClick={this.handleRetry}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-all cursor-pointer shadow-2xs active:scale-95"
            >
              <RefreshCw className="h-3 w-3" />
              <span>{isTa ? 'மீண்டும் முயற்சிக்க' : 'Try Again'}</span>
            </button>
          </div>

          {/* Collapsible Error Message */}
          {this.state.error && (
            <div className="mt-2 pt-2 border-t border-amber-200/60 text-[11px]">
              <button
                type="button"
                onClick={() => this.setState({ showDetails: !this.state.showDetails })}
                className="text-amber-800/90 font-medium hover:text-amber-950 flex items-center gap-1 cursor-pointer"
              >
                {this.state.showDetails ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                <span>{isTa ? 'தொழில்நுட்ப விவரங்கள்' : 'Technical Details'}</span>
              </button>

              {this.state.showDetails && (
                <div className="mt-1.5 p-2 rounded-lg bg-white/90 border border-amber-200 font-mono text-[10px] text-amber-900 break-all leading-normal">
                  <p className="font-bold">{this.state.error.name}: {this.state.error.message}</p>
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
