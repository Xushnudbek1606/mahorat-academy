import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/space-grotesk/wght.css';
import '@fontsource-variable/plus-jakarta-sans/wght.css';
import '@fontsource-variable/manrope/wght.css';
import './index.css';
import App from './App';
import { ScriptProvider } from './lib/script';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ScriptProvider>
      <App />
    </ScriptProvider>
  </StrictMode>,
);
