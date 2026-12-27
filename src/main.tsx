import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { MeProvider } from './lib/me';
import { ProjectsProvider } from './lib/projects';
import { upgradeOldLink } from './lib/router';
import { watchErrors } from './lib/pulse';
import './styles.css';

watchErrors();
// A tab that was open during an update asks for files that are gone. Load the new
// version, once. Safari also reports files as missing when somebody leaves the page
// while they load; pulling that person back would be wrong, so leaving comes first.
let leaving = 0;
window.addEventListener('beforeunload', () => { leaving = Date.now(); });
window.addEventListener('pagehide', () => { leaving = Date.now(); });
window.addEventListener('vite:preloadError', (e) => {
  try {
    if (Date.now() - Number(sessionStorage.getItem('atlas.updated')) < 60_000) return;
  } catch { return; }
  e.preventDefault();
  setTimeout(() => {
    if (Date.now() - leaving < 5000) return;
    try { sessionStorage.setItem('atlas.updated', String(Date.now())); } catch { return; }
    window.location.reload();
  }, 300);
});
upgradeOldLink();
createRoot(document.getElementById('root')!).render(<StrictMode><MeProvider><ProjectsProvider><App /></ProjectsProvider></MeProvider></StrictMode>);
