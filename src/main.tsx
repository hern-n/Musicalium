import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles/app.css';
import { locale } from './i18n/i18n';
document.documentElement.lang = locale;
createRoot(document.getElementById('root')!).render(<App />);
