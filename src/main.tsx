import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

// The page swaps between the landing scroll and room scroll tracks; the browser restoring
// an old scroll position after reload would drop the visitor on the wrong card.
history.scrollRestoration = 'manual';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
