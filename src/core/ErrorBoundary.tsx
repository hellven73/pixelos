import { Component, type ReactNode } from "react";
export class ErrorBoundary extends Component<
  { children: ReactNode },
  { error: boolean }
> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? (
      <div className="empty">
        <h2>This app needs a fresh start.</h2>
        <p>Your saved data is still in this browser.</p>
        <button onClick={() => this.setState({ error: false })}>
          Try again
        </button>
      </div>
    ) : (
      this.props.children
    );
  }
}
