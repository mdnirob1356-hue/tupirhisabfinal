import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { isNativeCapacitor } from './utils/platform';

// Register the PWA service worker only on web browsers.
// Native Capacitor APKs already bundle assets locally; registering a SW inside
// Android WebView can serve stale HTML/JS after an APK upgrade.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    if (isNativeCapacitor()) {
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => Promise.all(regs.map((r) => r.unregister())))
        .catch(() => {});
    } else {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
    }
  });
}

createRoot(document.getElementById('root')!).render(<App />);
