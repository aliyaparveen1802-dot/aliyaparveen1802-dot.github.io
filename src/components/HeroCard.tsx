import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";

gsap.registerPlugin(ScrollTrigger);

interface HeroCardProps {
  ready: boolean;
}

const WORDS = [
  { text: "Ship", mod: "ship" },
  { text: "Design", mod: "design" },
  { text: "Build", mod: "build" },
];

export default function HeroCard({ ready }: HeroCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const played = useRef(false);

  useLayoutEffect(() => {
    if (!ready || reduced || played.current || !cardRef.current) return;
    played.current = true;
    const el = cardRef.current;

    const ctx = gsap.context(() => {
      const inViewAtLoad =
        el.getBoundingClientRect().top < window.innerHeight * 0.92;
      const tl = gsap.timeline({
        delay: inViewAtLoad ? 1.5 : 0.1,
        scrollTrigger: { trigger: el, start: "top 92%", once: true },
      });
      tl.fromTo(
        el,
        { y: 40, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.9, ease: "power3.out" }
      ).fromTo(
        [".hero-card-l1", ".hero-card-l2", ".hero-card-desc"],
        { y: 22, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.7, stagger: 0.12, ease: "power3.out" },
        0.14
      );
    }, cardRef);

    return () => ctx.revert();
  }, [ready, reduced]);

  const hidden = !ready && !reduced;

  return (
    <div
      id="hero-card"
      ref={cardRef}
      className="hero-card"
      style={hidden ? { opacity: 0 } : undefined}
    >
      <div className="hero-card-bg" aria-hidden="true">
        <span className="hero-card-blob hero-card-blob--peach" />
        <span className="hero-card-blob hero-card-blob--white" />
        <span className="hero-card-blob hero-card-blob--pink" />
        <span className="hero-card-blob hero-card-blob--lav" />
        <span className="hero-card-blob hero-card-blob--blue" />
      </div>
      <div className="hero-card-content">
        <span className="hero-card-l1">
          <span className="hero-card-i">I</span>
          <span className="hero-card-slot">
            {WORDS.map((w, i) => (
              <span
                key={w.text}
                className={`hero-card-label hero-card-label--${w.mod}`}
                style={{ animationDelay: `${i * 1.1}s` }}
              >
                {w.text}
              </span>
            ))}
          </span>
        </span>
        <span className="hero-card-l2">Ideas into intuitive experiences</span>
        <p className="hero-card-desc">
          UI/UX Designer creating clean, user-centered interfaces that connect
          people with products in simple and meaningful ways.
        </p>
      </div>
    </div>
  );
}
