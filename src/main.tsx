import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { MeProvider } from './lib/me';
import { ProjectsProvider } from './lib/projects';
import { upgradeOldLink } from './lib/router';
import './styles.css';

upgradeOldLink();
createRoot(document.getElementById('root')!).render(<StrictMode><MeProvider><ProjectsProvider><App /></ProjectsProvider></MeProvider></StrictMode>);
