import './native';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { initInsets } from './utils/widget';

initInsets();

createRoot(document.getElementById('root')!).render(<App />);
