import { useState, useEffect } from 'react';

export type Breakpoint = 'mobile' | 'desktop';

export interface UseResponsiveReturn {
  isMobile: boolean;
  isDesktop: boolean;
  breakpoint: Breakpoint;
}

const MOBILE_BREAKPOINT = 768;

export function useResponsive(): UseResponsiveReturn {
  const [width, setWidth] = useState<number>(
    typeof window !== 'undefined' ? window.innerWidth : 1200,
  );

  useEffect(() => {
    const handleResize = (): void => {
      setWidth(window.innerWidth);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isMobile = width <= MOBILE_BREAKPOINT;
  const isDesktop = !isMobile;

  return {
    isMobile,
    isDesktop,
    breakpoint: isMobile ? 'mobile' : 'desktop',
  };
}
