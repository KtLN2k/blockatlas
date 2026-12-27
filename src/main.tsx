import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { MeProvider } from './lib/me';
import { ProjectsProvider } from './lib/projects';
import { upgradeOldLink } from './lib/router';
import { watchErrors } from './lib/pulse';
import './styles.css';

watchErrors();
// A tab that was open during an update asks for files that are gone. Load the new version, once.
window.addEventListener('vite:preloadError', (e) => {
  try {
    if (Date.now() - Number(sessionStorage.getItem('atlas.updated')) < 60_000) return;
    sessionStorage.setItem('atlas.updated', String(Date.now()));
  } catch { return; }
  e.preventDefault();
  window.location.reload();
});
upgradeOldLink();
createRoot(document.getElementById('root')!).render(<StrictMode><MeProvider><ProjectsProvider><App /></ProjectsProvider></MeProvider></StrictMode>);
