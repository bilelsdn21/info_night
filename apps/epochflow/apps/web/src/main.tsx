import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
// Polices auto-hébergées (@fontsource) : aucun appel à un CDN tiers (RGPD).
import '@fontsource-variable/inter';
import '@fontsource-variable/space-grotesk';
import './i18n';
import './demo/serveur';
import './index.css';
import './demo/mondes.css';
import { App } from './App';
import { DemoAuth as AuthProvider } from './demo/Demo';
import { AnnouncerProvider } from './components/Announcer';

const container = document.getElementById('root');
if (!container) {
  throw new Error('Élément #root introuvable dans index.html');
}

createRoot(container).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <AuthProvider>
        <AnnouncerProvider>
          <App />
        </AnnouncerProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
