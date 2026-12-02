import {createRoot} from 'react-dom/client';
import {ThemeProvider} from 'src/components/provider/theme-provider';
import App from './App';
import Storefront from './Storefront';
import './css/globals.css';
createRoot(document.getElementById('root')!).render(<ThemeProvider defaultTheme="light" storageKey="magies-theme">{location.pathname.startsWith('/admin')?<App/>:<Storefront/>}</ThemeProvider>);
