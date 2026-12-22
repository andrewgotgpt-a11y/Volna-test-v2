import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { AppErrorBoundary } from './components/AppErrorBoundary';
import { initVkBridgeEarly } from './hooks/useVkMiniApp';
import './index.css';

// Signal readiness to VK Mini Apps host immediately before React mounts
initVkBridgeEarly();

// Register Workbox offline service worker only in production builds.
// In dev/preview mode, clean up any previously-installed dev-sw.js so it never triggers auto-reloads.
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  if (import.meta.env.PROD) {
    try {
      registerSW({ immediate: true });
    } catch {
      // Ignore SW registration restrictions in sandboxed WebViews
    }
  } else {
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) => {
        for (const registration of registrations) {
          void registration.unregister();
        }
      })
      .catch(() => {
        // Ignore restrictions in sandboxed WebViews
      });
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>,
);
