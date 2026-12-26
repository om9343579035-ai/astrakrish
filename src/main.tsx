import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { API_BASE_URL } from './services/apiConfig';

// Silent non-blocking backend cold-start warm-up (Render free-tier wake-up)
if (typeof window !== 'undefined') {
  void fetch(`${API_BASE_URL}/api/health`, { method: 'GET' }).catch(() => undefined);

  // Register safe static-shell Service Worker for PWA installability
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    window.addEventListener('load', () => {
      void navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    });
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
