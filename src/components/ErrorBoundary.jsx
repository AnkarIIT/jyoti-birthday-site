import React from "react";

/**
 * Last line of defence: if a section throws, show something friendly instead
 * of a blank white page. Reload rebuilds from persisted state.
 */
class ErrorBoundary extends React.Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error, info) {
    // Surface real failures in dev; production keeps the friendly fallback.
    console.error("Jyoti.exe crashed:", error, info);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="error-boundary" style={{ padding: "15vh 8vw", textAlign: "center" }}>
        <h1>This page tripped over its own feet.</h1>
        <p>The confetti is fine. Everything else needs a reload.</p>
        <button className="primary-btn" type="button" onClick={() => window.location.reload()}>
          Reload
        </button>
      </div>
    );
  }
}

export default ErrorBoundary;
