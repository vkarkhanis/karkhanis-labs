import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';

export function render(content: ReactNode): void {
  createRoot(document.getElementById('root') as HTMLElement).render(
    <StrictMode>{content}</StrictMode>,
  );
}
