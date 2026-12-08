import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RotateCcw, ShieldAlert } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Unexpected rendering error in Detective Office viewport.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[PROJECT CID ErrorBoundary]', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 bg-[#070605] text-[#f3ead8] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-xl bg-[#13100c] border border-amber-600/45 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2 font-mono-noir text-xs uppercase tracking-widest text-amber-400">
              <ShieldAlert className="w-4 h-4" />
              <span>Maharashtra CID · Graphics / Session Recovery</span>
            </div>
            <h1 className="font-serif-noir text-2xl text-[#f5ecdc]">
              Office Session Interrupted
            </h1>
            <p className="text-xs text-stone-300 leading-relaxed font-mono-noir">
              {this.state.message}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="w-full py-2.5 rounded bg-amber-600/30 hover:bg-amber-600/45 border border-amber-400 font-mono-noir text-xs uppercase tracking-widest text-amber-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reload Bureau Office</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
