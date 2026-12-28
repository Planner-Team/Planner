import { useEffect, useRef } from 'react';

export function useScrollIntoView<T extends HTMLElement>(active: boolean) {
  const ref = useRef<T>(null);

  useEffect(() => {
    if (!active) return;

    ref.current?.scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
      behavior: 'auto',
      
    });
  }, [active]);

  return ref;
}
