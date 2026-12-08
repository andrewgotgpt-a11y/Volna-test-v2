import { Component, type ErrorInfo, type ReactNode } from 'react';

interface AppErrorBoundaryProps {
  children: ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
}

export class AppErrorBoundary extends Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _errorInfo: ErrorInfo): void {
    // Error is caught and presented via clean recovery UI
  }

  private handleReload = () => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-dvh items-center justify-center bg-[#111317] px-4 py-8 text-white">
          <div className="w-full max-w-md rounded-2xl border border-[#c5a059]/35 bg-[#171b22] p-6 text-center shadow-xl">
            <h1 className="font-display text-2xl font-bold text-[#f3e1b9]">
              Не удалось загрузить экран
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-white/70">
              Возможно, обновилась версия приложения или прервалось соединение.
              Нажмите кнопку ниже, чтобы открыть страницу заново.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-gradient-to-b from-[#c5a059] to-[#9a7432] px-4 text-sm font-semibold text-[#111317] transition-opacity hover:opacity-95"
            >
              Обновить страницу
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
