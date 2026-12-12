import FeatureSection from '../components/FeatureSection.jsx'
import Footer from '../components/Footer.jsx'
import Hero from '../components/Hero.jsx'
import HowItWorks from '../components/HowItWorks.jsx'
import Navbar from '../components/Navbar.jsx'

function LandingPage() {
  return (
    <div className="min-h-screen overflow-hidden bg-[#090a0f] text-zinc-100">
      <Navbar />
      <main>
        <Hero />
        <FeatureSection />
        <HowItWorks />
      </main>
      <Footer />
    </div>
  )
}

export default LandingPage
