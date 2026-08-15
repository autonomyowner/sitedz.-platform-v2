'use client'

import { useEffect, useState } from 'react'

export default function Stats() {
  const logos = [
    { src: '/logos/yalidine.png', alt: 'Yalidine Express' },
    { src: '/logos/algerie-poste.svg', alt: 'Algérie Poste' },
    { src: '/logos/satim.png', alt: 'SATIM CIB' },
    { src: '/logos/algerie-telecom.png', alt: 'Algérie Télécom' },
    { src: '/logos/maystro.svg', alt: 'Maystro Delivery' },
    { src: '/logos/ecotrack.png', alt: 'Ecotrack' },
    { src: '/logos/cloudflare.svg', alt: 'Cloudflare' },
    { src: '/logos/anthropic.svg', alt: 'Anthropic AI' },
  ]

  const [activeIndex, setActiveIndex] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % logos.length)
    }, 500)
    return () => clearInterval(interval)
  }, [logos.length])

  return (
    <section className="py-4 md:py-8 bg-white border-y border-slate-100">
      <div className="max-w-5xl mx-auto px-4 lg:px-8">
        <div className="grid grid-cols-4 md:flex md:items-center md:justify-center gap-x-6 gap-y-3 md:gap-16">
          {logos.map((logo, i) => (
            <img
              key={logo.alt}
              src={logo.src}
              alt={logo.alt}
              className={`h-6 md:h-10 mx-auto object-contain transition-all duration-500 ${
                i === activeIndex
                  ? 'grayscale-0 opacity-100 scale-110'
                  : 'grayscale opacity-40'
              }`}
              style={{
                mixBlendMode: 'multiply',
                filter: i === activeIndex
                  ? 'grayscale(0) drop-shadow(0 0 8px rgba(0, 84, 166, 0.3))'
                  : undefined,
              }}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
