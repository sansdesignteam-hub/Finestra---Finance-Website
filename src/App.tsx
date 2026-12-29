import { lazy, Suspense } from 'react'
import { Preloader } from './components/preloader/Preloader'
import { HeroSection } from './components/hero/HeroSection'
import { ManageSection } from './components/manage/ManageSection'
// The lazy sections' styles belong to the main stylesheet, and mobile.css overrides
// them, so it has to stay last.
import './components/why/WhySection.css'
import './components/products/ProductCard.css'
import './components/services/ServicesSection.css'
import './components/testimonials/TestimonialSection.css'
import './components/closing/ClosingSection.css'
import './mobile.css'

// Below the first screen: their markup is prerendered, but each one's script is
// loaded and hydrated on its own (Suspense), after the hero, so the hero never waits for them.
const WhySection = lazy(() => import('./components/why/WhySection').then((m) => ({ default: m.WhySection })))
const ServicesSection = lazy(() => import('./components/services/ServicesSection').then((m) => ({ default: m.ServicesSection })))
const TestimonialSection = lazy(() => import('./components/testimonials/TestimonialSection').then((m) => ({ default: m.TestimonialSection })))
const ClosingSection = lazy(() => import('./components/closing/ClosingSection').then((m) => ({ default: m.ClosingSection })))

export default function App() {
  return (
    <>
      <Preloader />
      <main>
      <HeroSection />
      <Suspense>
        <ManageSection />
      </Suspense>
      <Suspense>
        <WhySection />
      </Suspense>
      <Suspense>
        <ServicesSection />
      </Suspense>
      <Suspense>
        <TestimonialSection />
      </Suspense>
      <Suspense>
        <ClosingSection />
      </Suspense>
      </main>
    </>
  )
}
