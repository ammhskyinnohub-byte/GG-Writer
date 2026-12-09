import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught application error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center px-6 py-12">
          <div className="max-w-lg w-full bg-white border border-zinc-200 rounded-xl p-8">
            <p className="text-xs font-medium text-[#C83E2B] tracking-wide mb-2">
              System Notice
            </p>
            <h1 className="text-xl font-semibold text-zinc-900 mb-3">
              လုပ်ဆောင်ချက်တစ်ခု ယာယီအခက်အခဲ ဖြစ်ပေါ်နေပါသည်
            </h1>
            <p className="text-sm text-zinc-600 mb-6 leading-relaxed">
              စာမျက်နှာကို ပြန်လည်စတင်ပေးပါ (သို့မဟုတ်) အကောင့်ပြန်ဝင်၍ ထပ်မံကြိုးစားကြည့်ပါ။
            </p>
            <pre className="text-xs font-mono bg-zinc-50 border border-zinc-200 rounded-lg p-3 text-zinc-600 overflow-x-auto mb-6">
              {this.state.errorMessage}
            </pre>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 text-sm font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              စာမျက်နှာ ပြန်ဖွင့်မည်
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
