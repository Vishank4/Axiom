import { useEffect, useRef, useState } from "react";

/**
 * Global cinematic layer:
 * 1. Dual-square mix-blend-difference reticle cursor (desktop fine pointer only)
 * 2. Subtle analog SVG fractal film-grain overlay
 */
export default function CinematicOverlay() {
  const coreRef = useRef<HTMLDivElement>(null);
  const outerRef = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const isFinePointer = window.matchMedia("(pointer: fine)").matches;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!isFinePointer || reducedMotion) return;

    setEnabled(true);

    let mouseX = -100;
    let mouseY = -100;
    let outerX = -100;
    let outerY = -100;
    let targetScale = 1;
    let currentScale = 1;
    let isPressed = false;
    let rafId = 0;

    const handleMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (coreRef.current) {
        coreRef.current.style.opacity = "1";
        coreRef.current.style.transform = `translate3d(${mouseX - 3}px, ${mouseY - 3}px, 0) scale(${isPressed ? 0.7 : 1})`;
      }
      if (outerRef.current) {
        outerRef.current.style.opacity = "1";
      }

      const target = e.target as HTMLElement | null;
      const interactive = target?.closest(
        'a, button, [role="button"], input, select, textarea, label'
      );
      targetScale = interactive ? 1.4 : 1;
    };

    const handleDown = () => {
      isPressed = true;
      if (coreRef.current) {
        coreRef.current.style.transform = `translate3d(${mouseX - 3}px, ${mouseY - 3}px, 0) scale(0.7)`;
      }
    };

    const handleUp = () => {
      isPressed = false;
    };

    const tick = () => {
      outerX += (mouseX - outerX) * 0.18;
      outerY += (mouseY - outerY) * 0.18;
      currentScale += (targetScale - currentScale) * 0.2;

      if (outerRef.current) {
        outerRef.current.style.transform = `translate3d(${outerX - 18}px, ${outerY - 18}px, 0) scale(${
          isPressed ? currentScale * 0.85 : currentScale
        })`;
      }
      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener("mousemove", handleMove, { passive: true });
    window.addEventListener("mousedown", handleDown, { passive: true });
    window.addEventListener("mouseup", handleUp, { passive: true });
    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mousedown", handleDown);
      window.removeEventListener("mouseup", handleUp);
      cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <>
      {/* Subtle analog SVG fractal noise film-grain */}
      <svg
        className="pointer-events-none fixed inset-0 z-[90] h-full w-full opacity-[0.14] mix-blend-overlay"
        aria-hidden="true"
      >
        <filter id="axiom-film-grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.68"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
        <rect width="100%" height="100%" filter="url(#axiom-film-grain)" />
      </svg>

      {/* Trailing architectural reticle (keeps native OS cursor visible & usable) */}
      {enabled && (
        <>
          <div
            ref={coreRef}
            className="pointer-events-none fixed left-0 top-0 z-[200] h-[6px] w-[6px] bg-vermilion opacity-0 transition-opacity duration-150 will-change-transform"
            style={{ transform: "translate3d(-100px, -100px, 0)" }}
            aria-hidden="true"
          />
          <div
            ref={outerRef}
            className="pointer-events-none fixed left-0 top-0 z-[199] h-[36px] w-[36px] border border-white/75 mix-blend-difference opacity-0 transition-opacity duration-150 will-change-transform"
            style={{ transform: "translate3d(-100px, -100px, 0)" }}
            aria-hidden="true"
          />
        </>
      )}
    </>
  );
}
