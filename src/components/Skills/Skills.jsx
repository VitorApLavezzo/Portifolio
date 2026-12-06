import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import Reveal from '../Reveal/Reveal';
import stagger from '../../utils/stagger';
import SectionLabel from '../SectionLabel/SectionLabel';
import DecodeTitle from '../DecodeTitle/DecodeTitle';
import useMediaQuery, { FINE_POINTER_DESKTOP } from '../../hooks/useMediaQuery';
import './Skills.css';

// matter-js only ships to visitors who get the physics box, and only once
// they scroll near it.
const SkillsPhysics = lazy(() => import('./SkillsPhysics'));

const CATEGORIES = [
  { id: 'backend', label: 'back-end', skills: ['Python', 'Golang'] },
  { id: 'data', label: 'dados', skills: ['SQL Server', 'PostgreSQL', 'MongoDB', 'Oracle', 'Firebird', 'MySQL'] },
  { id: 'frontend', label: 'front-end', skills: ['React', 'HTML', 'CSS'] },
  { id: 'tools', label: 'ferramentas', skills: ['Git', 'Web Scraping', 'Web Services', 'POO'] },
];

const EmptyBox = () => <div className="skills-box" aria-hidden="true" />;

const Skills = () => {
  const physics = useMediaQuery(FINE_POINTER_DESKTOP);
  const [near, setNear] = useState(false);
  const sectionRef = useRef(null);

  useEffect(() => {
    if (!physics || near || !sectionRef.current) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setNear(true);
      },
      { rootMargin: '600px 0px' }
    );
    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, [physics, near]);

  return (
    <section id="skills" className="section" ref={sectionRef}>
      <div className="section-inner section-split">
        <div>
          <SectionLabel text="01 / SKILLS" />
          <DecodeTitle text="Stack" className="section-title" />
          {physics && (
            <p className="skills-hint">
              arraste, arremesse
              <br />e bagunce a stack →
            </p>
          )}
        </div>

        {physics ? (
          <Reveal className="skills-physics" data-bot="skills">
            {/* The box is decorative; this is what assistive tech reads. */}
            <ul className="sr-only">
              {CATEGORIES.map((category) => (
                <li key={category.id}>
                  {category.label}: {category.skills.join(', ')}
                </li>
              ))}
            </ul>
            <Suspense fallback={<EmptyBox />}>
              {near ? <SkillsPhysics categories={CATEGORIES} /> : <EmptyBox />}
            </Suspense>
          </Reveal>
        ) : (
          <div className="skills-rows">
            {CATEGORIES.map((category, i) => (
              <Reveal key={category.id} className="skills-row" delay={stagger(i)}>
                <span className="skills-row-label">{category.label}</span>
                <div className="skills-row-text">{category.skills.join(' · ')}</div>
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default Skills;
