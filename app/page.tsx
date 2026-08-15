import Navbar from '@/components/landing/Navbar'
import Hero from '@/components/landing/Hero'
import Stats from '@/components/landing/Stats'
import Features from '@/components/landing/Features'
import HowItWorks from '@/components/landing/HowItWorks'
import Pricing from '@/components/landing/Pricing'
import SmartTools from '@/components/landing/SmartTools'
import FreeTools from '@/components/landing/FreeTools'
import MobileApp from '@/components/landing/MobileApp'
import AgencySection from '@/components/landing/AgencySection'
import CTA from '@/components/landing/CTA'
import Footer from '@/components/landing/Footer'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  alternates: { canonical: '/' },
}

export default function Home() {
  return (
    <main>
      <Navbar />
      <Hero />
      <Stats />
      <Features />
      <HowItWorks />
      <Pricing />
      <SmartTools />
      <FreeTools />
      <MobileApp />
      <AgencySection />
      <CTA />
      <Footer />
    </main>
  )
}
