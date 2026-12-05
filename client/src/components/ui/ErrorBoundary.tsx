import { Component, type ErrorInfo, type ReactNode } from 'react';
import Button from './Button';

export default class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error: Error, info: ErrorInfo) { console.error(error, info.componentStack); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="grid min-h-screen place-items-center bg-canvas p-6 text-center">
        <div className="space-y-3">
          <h1 className="text-xl font-semibold">Something went wrong</h1>
          <p className="text-sm text-ink-muted">Reload the page. If it keeps happening, contact the owner.</p>
          <Button onClick={() => window.location.assign('/')}>Reload</Button>
        </div>
      </div>
    );
  }
}