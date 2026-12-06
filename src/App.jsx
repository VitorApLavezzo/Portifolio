import { useRef } from 'react';
import './App.css';
import Navbar from './components/Navbar/Navbar';
import Hero from './components/Hero/Hero';
import Marquee from './components/Marquee/Marquee';
import Skills from './components/Skills/Skills';
import Projects from './components/Projects/Projects';
import Experience from './components/Experience/Experience';
import Education from './components/Education/Education';
import Contact from './components/Contact/Contact';
import Footer from './components/Footer/Footer';
import Pipeline from './components/Pipeline/Pipeline';
import BotCursors from './components/BotCursors/BotCursors';

function App() {
  const mainRef = useRef(null);

  return (
    <div className="app-wrapper">
      <Navbar />
      <main ref={mainRef}>
        <Pipeline containerRef={mainRef} />
        <Hero />
        <Marquee />
        <Skills />
        <Projects />
        <Experience />
        <Education />
        <Contact />
      </main>
      <Footer />
      <BotCursors />
    </div>
  );
}

export default App;
