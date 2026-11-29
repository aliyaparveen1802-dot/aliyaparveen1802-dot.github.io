import { useEffect, useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ArrowUpRight } from "lucide-react";
import ToolsMarquee from "./ToolsMarquee";
import { links } from "../data/content";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";

interface HeroProps {
  ready: boolean;
}

const HEADLINE: { text: string; bright: boolean }[][] = [
  [
    { text: "UX/UI", bright: true },
    { text: "Designer", bright: true },
    { text: "Crafting", bright: false },
  ],
  [
    { text: "Clean", bright: false },
    { text: "&", bright: false },
    { text: "Modern", bright: false },
    { text: "Designs", bright: false },
  ],
];

export default function Hero({ ready }: HeroProps) {
  const rootRef = useRef<HTMLElement>(null);
  const reduced = usePrefersReducedMotion();
  const played = useRef(false);

  const hidden = !ready && !reduced;

  useLayoutEffect(() => {
    if (!ready || reduced || played.current) return;
    played.current = true;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.fromTo(
        ".hero-pill",
        { y: 16, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.7 },
        0
      )
        .fromTo(
          ".hero-word",
          { yPercent: 115, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 0.85, stagger: 0.06 },
          0.25
        )
        .fromTo(
          ".hero-cta",
          { y: 20, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.6 },
          1.35
        )
        .fromTo(
          ".hero-marquee",
          { y: 30, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.7 },
          1.6
        );
    }, rootRef);

    return () => ctx.revert();
  }, [ready, reduced]);

  useEffect(() => {
    if (!ready || reduced) return;
    const ctx = gsap.context(() => {
      gsap.to(".hero-inner", {
        yPercent: 6,
        ease: "none",
        scrollTrigger: {
          trigger: rootRef.current,
          start: "top top",
          end: "bottom top",
          scrub: 0.6,
        },
      });
    }, rootRef);
    return () => ctx.revert();
  }, [ready, reduced]);

  return (
    <section
      id="hero"
      ref={rootRef}
      className="relative px-5 pb-14 pt-[130px] md:px-8 md:pt-[200px] xl:px-[100px] xl:pt-[clamp(220px,31vh,292px)]"
    >
      <div className="hero-inner mx-auto flex w-full max-w-[1200px] flex-col items-center gap-10 text-center">
        <span
          className="hero-pill inline-flex items-center rounded-full border border-[color:var(--border-card)] bg-[color:var(--chip-bg)] px-4 py-1.5 text-[13px] font-medium tracking-[0.01em] text-[color:var(--text-strong)] md:px-5 md:py-2 md:text-[14px]"
          style={hidden ? { opacity: 0 } : undefined}
        >
          Hello, I&apos;m Aliya 👋
        </span>

        <h1
          className="mx-auto w-full max-w-[1160px] text-center text-[clamp(40px,7.6vw,100px)] font-normal leading-[1.12] tracking-[-0.02em]"
          style={{ fontFamily: "var(--font-inter)", opacity: hidden ? 0 : undefined }}
        >
          {HEADLINE.map((line, li) => (
            <span key={li} className="block">
              {line.map((w, wi) => (
                <span key={`${w.text}-${wi}`}>
                  <span className="inline-block overflow-hidden align-bottom">
                    <span
                      className={`hero-word inline-block pb-[0.14em] -mb-[0.14em] ${
                        w.bright
                          ? "text-[color:var(--text-strong)]"
                          : "text-[color-mix(in_srgb,var(--text-strong)_50%,var(--bg))]"
                      }`}
                      style={hidden ? { opacity: 0 } : undefined}
                    >
                      {w.text}
                    </span>
                  </span>
                  {wi < line.length - 1 ? " " : null}
                </span>
              ))}
            </span>
          ))}
        </h1>

        <a
          href={links.email}
          className="hero-cta group inline-flex items-center gap-2 rounded-full border border-[color:var(--border-soft)] px-8 py-4 text-[17px] font-medium text-[color:var(--text-strong)] transition-all duration-300 hover:border-[color:var(--grad-from)] hover:text-[color:var(--text-strong)]"
          style={hidden ? { opacity: 0 } : undefined}
        >
          Email me
          <ArrowUpRight
            size={15}
            className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        </a>

        <div className="hero-marquee mt-2 w-full" style={hidden ? { opacity: 0 } : undefined}>
          <ToolsMarquee />
        </div>
      </div>
    </section>
  );
}
