import { Component, type ErrorInfo, type ReactNode } from "react";
import { profile } from "@/content/profile";

interface State {
  failed: boolean;
}

/**
 * Last line of defence for render errors and failed lazy chunks: shows a
 * recoverable message with direct links instead of a blank page.
 */
/** `fallback` replaces the full-page message, for boundaries around one widget. */
export class ErrorBoundary extends Component<{ children: ReactNode; fallback?: ReactNode }, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    if (this.props.fallback !== undefined) return this.props.fallback;
    return (
      <section role="alert" className="container grid min-h-[70vh] content-center gap-6 pt-[var(--header-h)]">
        <p className="label text-danger">Something went wrong</p>
        <h1 className="text-display-md">This page failed to load.</h1>
        <p className="max-w-[48ch] text-muted">
          It may have been updated since you opened it. Reloading usually fixes it. You can also reach me on{" "}
          <a className="link" href={profile.links.github}>
            GitHub
          </a>{" "}
          or download my{" "}
          <a className="link" href={profile.cvPath}>
            CV
          </a>
          .
        </p>
        <div>
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
            Reload <span className="arrow">→</span>
          </button>
        </div>
      </section>
    );
  }
}
