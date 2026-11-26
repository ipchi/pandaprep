import React from "react";
import ReactDOM from "react-dom/client";
import "./styles.css";
import "./theme.css";
import App from "./App";
import "./dark-tokens.css";
import "./brand-palette.css";
if ('serviceWorker' in navigator && window.isSecureContext) {
  window.addEventListener('load', () => { void navigator.serviceWorker.register('/pwa-sw.js', {scope: '/'}).catch(() => {}) });
}
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
