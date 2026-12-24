import { createContext, useContext, useMemo } from 'react';
import type { DemoState } from './DemoProvider';

export const DemoContext = createContext<DemoState | null>(null);
export function useDemo() {
  const value = useContext(DemoContext);
  if (!value) throw new Error('useDemo needs DemoProvider');
  return value;
}

export function useReducedMotionFlag() {
  return useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, []);
}
export const goTo = (id: string) => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.getElementById(id)?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
};
