import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Erro inesperado na aplicação.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.errorMessage;
      try {
        const parsed = JSON.parse(this.state.errorMessage);
        if (parsed?.error) {
          friendly = `Permissão ou sincronização Firestore (${parsed.operationType} em ${parsed.path}): ${parsed.error}`;
        }
      } catch {
        // plain string message
      }

      return (
        <div className="min-h-screen bg-[#E6E9F0] dark:bg-[#060B26] flex items-center justify-center p-6">
          <div className="bento-card max-w-md w-full p-6 space-y-4">
            <div className="text-xl font-black tracking-tight text-[#0E1A59] dark:text-[#F8FAFC]">
              faltei<span className="text-[#EC1580]">.</span>
            </div>
            <h1 className="text-lg font-extrabold text-[#0E1A59] dark:text-[#F8FAFC]">
              Ops, algo saiu do roteiro
            </h1>
            <p className="text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed break-words">
              {friendly}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[44px] rounded-xl bg-[#0E1A59] dark:bg-[#2563EB] text-white text-sm font-extrabold hover:bg-[#14267D] dark:hover:bg-[#3B82F6] transition-colors"
            >
              Recarregar aplicativo
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
