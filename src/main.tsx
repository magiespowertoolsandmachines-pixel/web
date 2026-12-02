import {createRoot} from 'react-dom/client';
import {ThemeProvider} from 'src/components/provider/theme-provider';
import App from './App';
import './css/globals.css';
createRoot(document.getElementById('root')!).render(<ThemeProvider defaultTheme="light" storageKey="magies-theme"><App/></ThemeProvider>);
