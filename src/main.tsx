import './compat';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'motion/react';
import App from './App';
import './index.css';

// One listener feeds the pointer position to every glass panel, for the moving rim light.
let frame = 0;
addEventListener('pointermove', (e) => {
  if (e.pointerType === 'touch') return;
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(() => {
    let el = (e.target as Element | null)?.closest?.<HTMLElement>('.glass');
    while (el) {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
      el = el.parentElement?.closest<HTMLElement>('.glass');
    }
  });
}, { passive: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <App />
    </MotionConfig>
  </StrictMode>,
);
