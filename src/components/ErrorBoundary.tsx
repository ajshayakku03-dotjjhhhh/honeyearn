import { Component, ErrorInfo, ReactNode } from 'react';
import { APP_LOGO_SRC, APP_NAME } from '../types/app';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let display = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(display) as { error?: string };
      if (parsed && typeof parsed.error === 'string') {
        display = parsed.error;
      }
    } catch {
      // plain error string
    }
    return { hasError: true, message: display };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application error boundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] w-full flex items-center justify-center bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface px-gutter-md">
          <div className="w-full max-w-md rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-lg flex flex-col items-center text-center gap-4">
            <span className="w-14 h-14 rounded-full overflow-hidden shrink-0">
              <img
                src={APP_LOGO_SRC}
                alt={`${APP_NAME} logo`}
                className="w-full h-full object-cover scale-[1.19]"
              />
            </span>
            <h1 className="font-headline text-title-lg font-bold">
              Something went wrong
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant break-words w-full">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] px-5 py-2 rounded bg-light-primary-container dark:bg-dark-primary text-light-on-primary-container dark:text-dark-on-primary font-label text-label-md cursor-pointer"
            >
              Reload {APP_NAME}
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
