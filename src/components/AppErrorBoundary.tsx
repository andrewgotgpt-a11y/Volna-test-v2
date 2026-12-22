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
        <div className="flex min-h-dvh items-center justify-center bg-[var(--bg-canvas)] px-4 py-8 text-[var(--ink-primary)]">
          <div className="w-full max-w-md rounded-2xl border border-[var(--border-accent)] bg-[var(--bg-surface)] p-6 text-center shadow-[var(--shadow-elevated)]">
            <h1 className="font-display text-2xl font-bold text-[var(--accent-gold-strong)]">
              Не удалось загрузить экран
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
              Возможно, обновилась версия приложения или прервалось соединение.
              Нажмите кнопку ниже, чтобы открыть страницу заново.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="lounge-gold-cta mt-5 inline-flex min-h-[44px] w-full items-center justify-center rounded-xl px-4 text-sm font-semibold transition-opacity hover:opacity-95"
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
