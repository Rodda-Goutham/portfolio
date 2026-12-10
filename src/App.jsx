import { useState } from 'react';
import Preloader from './components/Preloader';
import CustomCursor from './components/CustomCursor';
import Hero from './components/Hero';
import About from './components/About';
import Expertise from './components/Expertise';
import Projects from './components/Projects';
import ClientReviews from './components/ClientReviews';
import ReviewAdmin from './components/ReviewAdmin';
import ProjectAdmin from './components/ProjectAdmin';
import Contact from './components/Contact';
import Footer from './components/Footer';

function App() {
  const [loading, setLoading] = useState(true);

  if (window.location.pathname === '/admin/reviews') {
    return <ReviewAdmin />;
  }
  if (window.location.pathname === '/admin/projects') {
    return <ProjectAdmin />;
  }

  return (
    <main className="bg-[#050505] min-h-screen text-white relative cursor-none selection:bg-red-600 selection:text-white">
      {/* Cinematic Preloader */}
      {loading && <Preloader onComplete={() => setLoading(false)} />}

      {/* Global Mouse Hover Effects & Spotlight across ALL sections */}
      <CustomCursor />

      {/* Portfolio Sections */}
      <Hero />
      <About />
      <Expertise />
      <Projects />
      <ClientReviews />
      <Contact />
      <Footer />
    </main>
  );
}

export default App;
