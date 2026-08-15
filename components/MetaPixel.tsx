'use client'

import Script from 'next/script'
import { useEffect, useState } from 'react'
import { META_PIXEL_ID } from '@/lib/meta-pixel'

// Top-level paths owned by SiteDZ (NOT seller storefront slugs).
// Storefront slugs are validated against reserved words, so they never
// collide with these. Anything else at the path root is a storefront.
const SITEDZ_PATHS = new Set([
  'admin',
  'api',
  'dashboard',
  'login',
  'offer',
  'onboarding',
  'signup',
  'test-auth',
  'ticket', // (public-tools)
  'hasba', // (public-tools)
])

/**
 * Returns true when the current request is a seller storefront, where
 * SiteDZ's own pixel must NOT load (it would pollute SiteDZ's audience
 * and collect the seller's storefront conversions).
 *
 * Covers all three storefront access modes:
 *  - subdomain (slug.sitedz.com) and custom domains → host isn't SiteDZ's own
 *  - path on the main site (www.sitedz.com/slug) → first segment isn't a SiteDZ route
 */
function isStorefrontContext(): boolean {
  if (typeof window === 'undefined') return true
  const host = window.location.hostname
  if (host !== 'www.sitedz.com' && host !== 'sitedz.com' && host !== 'localhost') {
    return true
  }
  const firstSegment = window.location.pathname.split('/').filter(Boolean)[0]
  if (!firstSegment) return false // home page = marketing
  return !SITEDZ_PATHS.has(firstSegment)
}

export function MetaPixel() {
  // Decide on the client only, after mount, to avoid hydration mismatch and
  // to read the actual host/path. The pixel loads afterInteractive anyway.
  const [allowed, setAllowed] = useState(false)

  useEffect(() => {
    setAllowed(!isStorefrontContext())
  }, [])

  // No pixel configured (fresh fork) → render nothing rather than firing
  // events at an inherited pixel id.
  if (!allowed || !META_PIXEL_ID) return null

  return (
    <Script
      id="meta-pixel-global"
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
            fbq('init', '${META_PIXEL_ID}');
            fbq('track', 'PageView');
          }catch(e){}
        `,
      }}
    />
  )
}
