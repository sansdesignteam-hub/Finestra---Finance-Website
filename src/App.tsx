import { Preloader } from './components/preloader/Preloader'
import { HeroSection } from './components/hero/HeroSection'
import { ManageSection } from './components/manage/ManageSection'
import { ServicesSection } from './components/services/ServicesSection'
import { ClosingSection } from './components/closing/ClosingSection'
import { TestimonialSection } from './components/testimonials/TestimonialSection'
import { WhySection } from './components/why/WhySection'
import './mobile.css'

export default function App() {
  return (
    <>
      <Preloader />
      <main>
      <HeroSection />
      <ManageSection />
      <WhySection />
      <ServicesSection />
      <TestimonialSection />
      <ClosingSection />
      </main>
    </>
  )
}
