'use client';

import { ReactNode, CSSProperties, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface PreviewIframeProps {
  dir: 'rtl' | 'ltr';
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

const COPY_ATTR = 'data-preview-style-copy';

/**
 * Same-origin iframe that hosts the live preview via a React portal.
 * Media queries inside resolve against the iframe's own width, so the
 * 375px device preview gets real mobile styles (a plain scaled div would
 * keep desktop md:/lg: styles and overlap text). Parent stylesheets are
 * cloned into the iframe head and kept in sync (dev HMR injects styles).
 */
export default function PreviewIframe({ dir, className, style, children }: PreviewIframeProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [mountNode, setMountNode] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const doc = iframeRef.current?.contentDocument;
    if (!doc) return;

    doc.documentElement.setAttribute('dir', dir);
    doc.documentElement.setAttribute('lang', dir === 'rtl' ? 'ar' : 'en');
    doc.body.style.margin = '0';

    const syncStyles = () => {
      doc.head.querySelectorAll(`[${COPY_ATTR}]`).forEach((n) => n.remove());
      document.head.querySelectorAll('style, link[rel="stylesheet"]').forEach((node) => {
        const clone = node.cloneNode(true) as HTMLElement;
        clone.setAttribute(COPY_ATTR, '');
        doc.head.appendChild(clone);
      });
    };
    syncStyles();

    const observer = new MutationObserver(syncStyles);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });

    setMountNode(doc.body);
    return () => observer.disconnect();
  }, [dir]);

  return (
    <>
      <iframe ref={iframeRef} className={className} style={style} title="Live preview" />
      {mountNode && createPortal(children, mountNode)}
    </>
  );
}
