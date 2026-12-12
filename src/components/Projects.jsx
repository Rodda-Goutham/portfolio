import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const ProjectCard = ({ project, number }) => (
  <article className="group relative flex h-full min-h-[330px] flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#141414]/95 p-6 shadow-[0_25px_50px_rgba(0,0,0,0.7)] transition-colors hover:border-red-500/70 md:p-7">
    {project.imageUrl && (
      <img src={project.imageUrl} alt={`${project.title} website preview`} loading="lazy" className="-mx-6 -mt-6 mb-6 h-40 w-[calc(100%+3rem)] border-b border-white/10 bg-black/40 object-cover md:-mx-7 md:-mt-7 md:w-[calc(100%+3.5rem)]" />
    )}
    <div className="flex items-center justify-between gap-3">
      <span className="rounded border border-red-500/25 bg-red-600/10 px-2.5 py-1 text-[10px] font-mono font-bold uppercase tracking-widest text-red-300">
        {project.category}
      </span>
      <span className="text-[10px] font-mono tracking-widest text-white/55">{String(number).padStart(2, '0')}</span>
    </div>

    <div className="my-auto py-5">
      <h3 className="text-xl font-black tracking-tight text-white transition-colors group-hover:text-red-300 md:text-2xl">{project.title}</h3>
      <p className="mt-3 line-clamp-4 text-sm font-light leading-relaxed text-white/80">{project.description}</p>
    </div>

    {project.highlights.length > 0 && (
      <ul className="flex flex-wrap gap-2 border-t border-white/10 pt-4">
        {project.highlights.slice(0, 5).map((highlight) => (
          <li key={highlight} className="rounded-full bg-white/[0.06] px-2.5 py-1 text-[10px] text-white/75">{highlight}</li>
        ))}
      </ul>
    )}

    {project.websiteUrl && (
      <a href={project.websiteUrl} target="_blank" rel="noreferrer" className="relative z-10 mt-4 inline-flex w-fit items-center gap-2 text-sm font-semibold text-red-300 transition-colors hover:text-white pointer-events-auto">
        Visit website <span aria-hidden="true">↗</span>
      </a>
    )}
    <span aria-hidden="true" className="pointer-events-none absolute bottom-4 right-4 h-2 w-2 rounded-full bg-red-600 shadow-[0_0_12px_#E50914]" />
  </article>
);

const Projects = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const sectionRef = useRef(null);
  const desktopStageRef = useRef(null);
  const desktopCardsRef = useRef([]);
  const mobileCardsRef = useRef([]);
  const desktopFolderFrontRef = useRef(null);
  const mobileFolderFrontRef = useRef(null);
  const mobileCarouselRef = useRef(null);

  const loadProjects = async (signal) => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/projects', { signal });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Projects could not be loaded.');
      setProjects(result.projects);
    } catch (requestError) {
      if (requestError.name !== 'AbortError') setError(requestError.message);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/projects', { signal: controller.signal })
      .then(async (response) => ({ response, result: await response.json() }))
      .then(({ response, result }) => {
        if (!response.ok) throw new Error(result.error || 'Projects could not be loaded.');
        setProjects(result.projects);
      })
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(requestError.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (loading || error || projects.length === 0) return undefined;

    let floatTween;
    const media = gsap.matchMedia();
    const context = gsap.context(() => {
      media.add('(min-width: 768px)', () => {
        const stage = desktopStageRef.current;
        const cards = desktopCardsRef.current.filter(Boolean);
        const folder = desktopFolderFrontRef.current;
        if (!stage || !folder || !cards.length) return undefined;

        const stageBounds = stage.getBoundingClientRect();
        const centerX = stageBounds.left + stageBounds.width / 2;
        const centerY = stageBounds.top + stageBounds.height / 2;
        cards.forEach((card, index) => {
          const bounds = card.getBoundingClientRect();
          gsap.set(card, {
            x: centerX - (bounds.left + bounds.width / 2),
            y: centerY - (bounds.top + bounds.height / 2),
            scale: 0.42,
            rotation: gsap.utils.random(-8, 8),
            opacity: 0,
            zIndex: index + 1,
          });
        });
        gsap.set(folder, { rotationX: 0, transformOrigin: 'bottom center' });

        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 55%',
            end: 'bottom 50%',
            toggleActions: 'play reverse play reverse',
            onEnter: () => floatTween?.kill(),
            onEnterBack: () => floatTween?.kill(),
            onLeave: () => floatTween?.kill(),
            onLeaveBack: () => floatTween?.kill(),
          },
          onComplete: () => {
            floatTween = gsap.to(cards, {
              y: '+=8',
              rotation: '+=0.5',
              duration: 3.2,
              yoyo: true,
              repeat: -1,
              stagger: { amount: 1.2, from: 'random' },
              ease: 'sine.inOut',
            });
          },
        });

        timeline
          .to(folder, { rotationX: -130, duration: 1, ease: 'power3.inOut' })
          .to(cards, { opacity: 1, scale: 0.78, y: '-=55', duration: 0.55, stagger: 0.045, ease: 'back.out(1.2)' }, '-=0.35')
          .to(cards, { x: 0, y: 0, rotation: 0, scale: 1, duration: 1.2, stagger: { amount: 0.35, from: 'center' }, ease: 'expo.out' }, '-=0.1');
        return () => timeline.kill();
      });

      media.add('(max-width: 767px)', () => {
        const cards = mobileCardsRef.current.filter(Boolean);
        const folder = mobileFolderFrontRef.current;
        if (!folder || !cards.length) return undefined;

        const cardStep = Math.min(window.innerWidth * 0.82, 390) + 20;
        cards.forEach((card, index) => {
          gsap.set(card, { x: -index * cardStep, y: 35, scale: 0.65, rotation: gsap.utils.random(-8, 8), opacity: 0 });
        });
        gsap.set(folder, { rotationX: 0, transformOrigin: 'bottom center' });

        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 60%',
            toggleActions: 'play none none reverse',
          },
          onComplete: () => {
            if (mobileCarouselRef.current) mobileCarouselRef.current.style.pointerEvents = 'auto';
          },
        });

        timeline
          .to(folder, { rotationX: -130, duration: 0.8, ease: 'power3.inOut' })
          .to(cards, { opacity: 1, y: -35, scale: 0.84, duration: 0.55, stagger: 0.05, ease: 'back.out(1.2)' }, '-=0.3')
          .to(cards, { x: 0, y: 0, rotation: 0, scale: 1, duration: 0.8, stagger: 0.07, ease: 'expo.out' }, '-=0.15');
        return () => timeline.kill();
      });
    }, sectionRef);

    return () => {
      floatTween?.kill();
      context.revert();
      media.revert();
    };
  }, [error, loading, projects]);

  return (
    <section ref={sectionRef} id="projects" className="relative min-h-screen overflow-hidden bg-[#0b0b0b] px-6 py-24 text-white md:px-12 md:py-32">
      <div className="pointer-events-none absolute -right-24 top-12 h-80 w-80 rounded-full bg-red-600/10 blur-[120px]" />
      <div className="relative z-20 mx-auto max-w-7xl">
        <p className="text-xs font-mono uppercase tracking-[0.25em] text-red-400">Work delivered</p>
        <h2 className="mt-3 text-3xl font-black tracking-tight md:text-5xl">Projects shipped</h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/80 md:text-base">
          A selection of websites built for real businesses and the people they serve.
        </p>

        {loading ? (
          <p className="mt-10 text-sm text-white/80" role="status">Loading projects…</p>
        ) : error ? (
          <div className="mt-10 rounded-2xl border border-white/10 bg-white/[0.03] p-6" role="status">
            <p className="text-sm text-white/85">{error}</p>
            <button type="button" onClick={() => loadProjects()} className="mt-4 text-sm font-semibold text-red-300 hover:text-white">Try again</button>
          </div>
        ) : projects.length ? (
          <>
            <div ref={desktopStageRef} className="relative mx-auto mt-12 hidden max-w-7xl px-2 md:block md:min-h-[720px]">
              <div className="grid grid-cols-2 items-stretch gap-6 lg:grid-cols-3">
                {projects.map((project, index) => (
                  <div key={project.id} ref={(element) => { desktopCardsRef.current[index] = element; }} className="relative min-w-0 will-change-transform">
                    <ProjectCard project={project} number={index + 1} />
                  </div>
                ))}
              </div>

              <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 aspect-video w-[min(75vw,380px)] -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-red-500/35 bg-[#141414] shadow-[0_20px_50px_rgba(229,9,20,0.22)]">
                <div className="absolute -top-5 left-6 h-7 w-32 rounded-t-xl border-t border-red-500/30 bg-[#1f1f1f]" />
                <div className="absolute inset-0 flex items-center justify-center text-xl font-black tracking-[0.25em] text-red-500/70">SHIPPED WORK</div>
              </div>
              <div ref={desktopFolderFrontRef} className="pointer-events-none absolute left-1/2 top-1/2 z-30 aspect-video w-[min(75vw,380px)] -translate-x-1/2 -translate-y-1/2 rounded-3xl border-t border-red-500/40 bg-[#1c1c1c] shadow-[0_-8px_24px_rgba(0,0,0,0.8)] [backface-visibility:hidden]">
                <div className="absolute bottom-0 left-0 h-[82%] w-full rounded-b-3xl bg-[#1c1c1c]" />
                <div className="absolute bottom-5 left-1/2 h-1.5 w-20 -translate-x-1/2 rounded-full bg-white/20" />
              </div>
            </div>

            <div className="relative mt-10 h-[470px] overflow-hidden md:hidden">
              <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 aspect-video w-[min(80vw,360px)] -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-red-500/35 bg-[#141414] shadow-[0_20px_45px_rgba(229,9,20,0.2)]">
                <div className="absolute -top-5 left-6 h-7 w-28 rounded-t-xl border-t border-red-500/30 bg-[#1f1f1f]" />
                <div className="absolute inset-0 flex items-center justify-center text-lg font-black tracking-[0.2em] text-red-500/70">SHIPPED WORK</div>
              </div>
              <div ref={mobileCarouselRef} className="absolute inset-x-0 top-1/2 z-20 flex -translate-y-1/2 snap-x snap-mandatory gap-5 overflow-x-auto px-[9vw] pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" style={{ pointerEvents: 'none' }}>
                {projects.map((project, index) => (
                  <div key={`mobile-${project.id}`} ref={(element) => { mobileCardsRef.current[index] = element; }} className="w-[82vw] max-w-[390px] shrink-0 snap-center will-change-transform">
                    <ProjectCard project={project} number={index + 1} />
                  </div>
                ))}
              </div>
              <div ref={mobileFolderFrontRef} className="pointer-events-none absolute left-1/2 top-1/2 z-30 aspect-video w-[min(80vw,360px)] -translate-x-1/2 -translate-y-1/2 rounded-3xl border-t border-red-500/40 bg-[#1c1c1c] shadow-[0_-8px_24px_rgba(0,0,0,0.8)] [backface-visibility:hidden]">
                <div className="absolute bottom-0 left-0 h-[82%] w-full rounded-b-3xl bg-[#1c1c1c]" />
                <div className="absolute bottom-5 left-1/2 h-1.5 w-20 -translate-x-1/2 rounded-full bg-white/20" />
              </div>
            </div>
          </>
        ) : (
          <p className="mt-10 rounded-2xl border border-dashed border-white/15 bg-white/[0.03] p-6 text-sm text-white/80">
            Completed websites will be added here as projects are ready to share.
          </p>
        )}
      </div>
    </section>
  );
};

export default Projects;
