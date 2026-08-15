'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import Script from 'next/script';

interface TrackingScriptsProps {
  pixelIds: string[];
  googleAnalyticsId?: string;
}

// Survives client-side navigation, resets on full page load. The pixel bootstrap
// snippet fires the initial PageView; this guard makes the route tracker skip it.
let lastTrackedPath: string | null = null;

/**
 * Fires Meta PageView on client-side route changes (SPA navigation).
 * GA4 page_views on route changes are handled by GA4 Enhanced Measurement
 * (history events, on by default) — firing them manually would double-count.
 */
function MetaRouteTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (lastTrackedPath === null || lastTrackedPath === pathname) {
      lastTrackedPath = pathname;
      return;
    }
    lastTrackedPath = pathname;
    const fbq = (window as unknown as { fbq?: (...args: unknown[]) => void }).fbq;
    fbq?.('track', 'PageView');
  }, [pathname]);

  return null;
}

/**
 * Seller-configured tracking scripts (Meta Pixel + GA4) for public pages.
 * Rendered by StorefrontLayout and LandingPageRenderer so storefronts and
 * AI landing pages share the exact same tracking setup.
 */
export default function TrackingScripts({ pixelIds, googleAnalyticsId }: TrackingScriptsProps) {
  // A malformed GA ID would silently break the gtag loader — only inject valid ones.
  const gaId =
    googleAnalyticsId && /^G-[A-Z0-9]{4,}$/i.test(googleAnalyticsId.trim())
      ? googleAnalyticsId.trim().toUpperCase()
      : null;

  return (
    <>
      {/* Meta Pixel — initializes every configured pixel; events fan out to all */}
      {pixelIds.length > 0 && (
        <>
          <Script
            id="meta-pixel"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `
                try{
                  !function(f,b,e,v,n,t,s)
                  {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
                  n.callMethod.apply(n,arguments):n.queue.push(arguments)};
                  if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
                  n.queue=[];t=b.createElement(e);t.async=!0;
                  t.src=v;t.onerror=function(){};
                  b.head.appendChild(t)}(window, document,'script',
                  'https://connect.facebook.net/en_US/fbevents.js');
                  ${pixelIds.map((id) => `fbq('init', ${JSON.stringify(id)});`).join('\n                  ')}
                  fbq('track', 'PageView');
                }catch(e){}
              `,
            }}
          />
          <MetaRouteTracker />
        </>
      )}

      {/* Google Analytics 4 (gtag.js) — seller's own GA4 property */}
      {gaId && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
            strategy="afterInteractive"
          />
          <Script
            id="ga4-storefront"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', ${JSON.stringify(gaId)});
              `,
            }}
          />
        </>
      )}
    </>
  );
}
