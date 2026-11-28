import React, { useEffect, useRef } from 'react';

interface TurnstileWidgetProps {
  siteKey?: string;
  onVerify: (token: string) => void;
  onExpire?: () => void;
  onError?: () => void;
}

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement | string,
        options: {
          sitekey: string;
          theme?: 'light' | 'dark' | 'auto';
          size?: 'normal' | 'compact' | 'flexible';
          callback?: (token: string) => void;
          'expired-callback'?: () => void;
          'error-callback'?: () => void;
        }
      ) => string;
      reset: (widgetId: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

export const TurnstileWidget: React.FC<TurnstileWidgetProps> = ({
  siteKey = '0x4AAAAAAGVhDFeoBm-VYx_T',
  onVerify,
  onExpire,
  onError,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);

  // Keep latest callbacks in ref to prevent infinite re-initialization loops when parent re-renders
  const callbacksRef = useRef({ onVerify, onExpire, onError });
  useEffect(() => {
    callbacksRef.current = { onVerify, onExpire, onError };
  });

  useEffect(() => {
    let isMounted = true;

    const renderWidget = () => {
      if (!isMounted || !containerRef.current || !window.turnstile) return;
      if (widgetIdRef.current) return;

      if (containerRef.current.hasChildNodes()) {
        containerRef.current.innerHTML = '';
      }

      try {
        widgetIdRef.current = window.turnstile.render(containerRef.current, {
          sitekey: siteKey,
          theme: 'light',
          size: 'normal',
          callback: (token) => {
            if (isMounted) {
              callbacksRef.current.onVerify?.(token);
            }
          },
          'expired-callback': () => {
            if (isMounted) {
              callbacksRef.current.onExpire?.();
            }
          },
          'error-callback': () => {
            if (isMounted) {
              callbacksRef.current.onError?.();
            }
          },
        });
      } catch (err) {
        console.error('Turnstile render error:', err);
      }
    };

    if (window.turnstile) {
      renderWidget();
    } else {
      const checkInterval = setInterval(() => {
        if (window.turnstile) {
          clearInterval(checkInterval);
          renderWidget();
        }
      }, 150);

      return () => {
        isMounted = false;
        clearInterval(checkInterval);
      };
    }

    return () => {
      isMounted = false;
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // ignore
        }
        widgetIdRef.current = null;
      }
    };
  }, [siteKey]);

  return (
    <div className="flex justify-center my-2 pointer-events-auto">
      <div ref={containerRef} className="turnstile-container" />
    </div>
  );
};
