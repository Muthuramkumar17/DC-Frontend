/**
 * @file main.jsx
 * @description Application bootstrap: router, theme, auth, and notifier providers.
 */
import { Component, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import ThemeModeProvider from "./context/ThemeModeContext.jsx";
import AuthProvider from "./context/AuthContext.jsx";
import NotifierProvider from "./context/NotifierContext.jsx";
import App from "./App.jsx";

class AppErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Application render error:", error, errorInfo);
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div style={{ padding: 32, fontFamily: "Arial, sans-serif", color: "#1f2937" }}>
        <h1>Unable to load the application</h1>
        <p>{this.state.error.message || "An unexpected error occurred."}</p>
        <button type="button" onClick={() => window.location.reload()}>
          Reload
        </button>
      </div>
    );
  }
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <AppErrorBoundary>
      <BrowserRouter>
        <ThemeModeProvider>
          <AuthProvider>
            <NotifierProvider>
              <App />
            </NotifierProvider>
          </AuthProvider>
        </ThemeModeProvider>
      </BrowserRouter>
    </AppErrorBoundary>
  </StrictMode>
);
