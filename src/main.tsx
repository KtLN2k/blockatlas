import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { MeProvider } from './lib/me';
import { ProjectsProvider } from './lib/projects';
import { upgradeOldLink } from './lib/router';
import { watchErrors } from './lib/pulse';
import './styles.css';

watchErrors();
upgradeOldLink();
createRoot(document.getElementById('root')!).render(<StrictMode><MeProvider><ProjectsProvider><App /></ProjectsProvider></MeProvider></StrictMode>);
