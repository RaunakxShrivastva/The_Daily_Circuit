import { useState, useEffect, useCallback, useRef, lazy, Suspense } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { LiquidGlassNavbar } from "./components/navigation/LiquidGlassNavbar";
import { CinematicIntroOverlay } from "./components/motion/CinematicIntroOverlay";
import { HomePageStage } from "./components/home/HomePageStage";

gsap.registerPlugin(ScrollTrigger);

const MirandaNewspaper = lazy(() =>
  import("./components/MirandaNewspaper").then((m) => ({
    default: m.MirandaNewspaper,
  }))
);
const CursorAssemblyEngine = lazy(() =>
  import("./components/motion/CursorAssemblyEngine").then((m) => ({
    default: m.CursorAssemblyEngine,
  }))
);
const InkyMascot = lazy(() =>
  import("./components/InkyMascot").then((m) => ({ default: m.InkyMascot }))
);
const InkyLiquidGlassChat = lazy(() =>
  import("./components/chat/InkyLiquidGlassChat").then((m) => ({
    default: m.InkyLiquidGlassChat,
  }))
);
const TechReelsStage = lazy(() =>
  import("./components/reels/TechReelsStage").then((m) => ({
    default: m.TechReelsStage,
  }))
);
const ResearchStage = lazy(() =>
  import("./components/research/ResearchStage").then((m) => ({
    default: m.ResearchStage,
  }))
);
const ScrollCircuitPath = lazy(() =>
  import("./components/motion/ScrollCircuitPath").then((m) => ({
    default: m.ScrollCircuitPath,
  }))
);

export default function App() {
  const [viewMode, setViewMode] = useState<"3d" | "miranda" | "reels" | "research">(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("mode") === "3d") return "3d";
      if (params.get("mode") === "2d") return "miranda";
      if (params.get("mode") === "reels") return "reels";
      if (params.get("mode") === "research") return "research";
    }
    return "miranda";
  });
  const [introDone, setIntroDone] = useState(false);
  const [extrasReady, setExtrasReady] = useState(false);
  const [broadsheetReady, setBroadsheetReady] = useState(false);
  const spotlightRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);

  // Unified 60/120fps Lenis Smooth Scroll driven by GSAP Ticker (per gsap-web skill)
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    const lenis = new Lenis({
      lerp: 0.32,
      smoothWheel: true,
      wheelMultiplier: 1.1,
      touchMultiplier: 1.4,
    });
    lenisRef.current = lenis;

    lenis.on("scroll", ScrollTrigger.update);

    const tickerCb = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tickerCb);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tickerCb);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Pause Lenis during full-viewport Reels & Research modes so internal scroll containers stay snappy
  useEffect(() => {
    if (!lenisRef.current) return;
    if (viewMode === "reels" || viewMode === "research") {
      lenisRef.current.stop();
    } else {
      lenisRef.current.start();
    }
  }, [viewMode]);

  // Activate broadsheet & overlays immediately on real user interaction (scroll/pointer/keys) or 6.5s idle
  useEffect(() => {
    let activated = false;
    const activateAll = () => {
      if (activated) return;
      activated = true;
      setBroadsheetReady(true);
      setExtrasReady(true);
      window.removeEventListener("scroll", activateAll);
      window.removeEventListener("pointerdown", activateAll);
      window.removeEventListener("mousemove", activateAll);
      window.removeEventListener("keydown", activateAll);
    };

    window.addEventListener("scroll", activateAll, { passive: true, once: true });
    window.addEventListener("pointerdown", activateAll, { passive: true, once: true });
    window.addEventListener("mousemove", activateAll, { passive: true, once: true });
    window.addEventListener("keydown", activateAll, { passive: true, once: true });
    const timer = window.setTimeout(activateAll, 800);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", activateAll);
      window.removeEventListener("pointerdown", activateAll);
      window.removeEventListener("mousemove", activateAll);
      window.removeEventListener("keydown", activateAll);
    };
  }, []);

  // Always reset and start from the top of the Home page on refresh/reload
  useEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);

  const handleViewChange = useCallback((mode: "3d" | "miranda" | "reels" | "research") => {
    setBroadsheetReady(true);
    setViewMode(mode);
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);

  const handleIntroComplete = useCallback(() => {
    setIntroDone(true);
  }, []);

  const handleScrollToNewspaper = useCallback(() => {
    setBroadsheetReady(true);
    setTimeout(() => {
      if (viewMode === "3d") {
        const el = document.getElementById("broadsheet-3d-section");
        if (el) {
          if (lenisRef.current) {
            lenisRef.current.scrollTo(el, { duration: 1.2 });
          } else {
            el.scrollIntoView({ behavior: "smooth" });
          }
          return;
        }
      }
      const homeHeight = window.innerHeight || 850;
      const targetY = homeHeight * 0.45 + 1650;
      if (lenisRef.current) {
        lenisRef.current.scrollTo(targetY, { duration: 1.3 });
      } else {
        window.scrollTo({ top: targetY, behavior: "smooth" });
      }
    }, 60);
  }, [viewMode]);

  // Zero-re-render ambient desk spotlight tracking mouse via rAF + direct DOM style
  useEffect(() => {
    let rafId = 0;
    let latestX = -1000;
    let latestY = -1000;

    const updateSpotlight = () => {
      rafId = 0;
      if (spotlightRef.current) {
        spotlightRef.current.style.transform = `translate3d(${latestX - 750}px, ${latestY - 750}px, 0)`;
      }
    };

    const handleMove = (e: MouseEvent) => {
      latestX = e.clientX;
      latestY = e.clientY;
      if (!rafId) {
        rafId = requestAnimationFrame(updateSpotlight);
      }
    };

    window.addEventListener("mousemove", handleMove, { passive: true });
    return () => {
      window.removeEventListener("mousemove", handleMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      style={{
        position: "relative",
        width: "100vw",
        height: "auto",
        minHeight: "100vh",
        overflowX: "clip",
        backgroundColor: "#0d0b09",
      }}
    >
      {/* Cinematic Linotype Stamp Awakening on Initial Landing */}
      <CinematicIntroOverlay onComplete={handleIntroComplete} />

      {/* 5 Autonomous AI Editors Multiplayer Cursor Assembly Engine (Starts right when intro unveils) */}
      {introDone && viewMode !== "reels" && viewMode !== "research" && (
        <Suspense fallback={null}>
          <CursorAssemblyEngine active={introDone} />
        </Suspense>
      )}

      {/* Impressionist Botanical Oil Painting Background - WebP GPU-composited fixed layer */}
      <div
        className="fixed inset-0 z-0 pointer-events-none bg-cover bg-center bg-no-repeat transition-opacity duration-500 will-change-transform"
        style={{
          backgroundImage: "url('/images/main_bg.webp')",
          opacity: 0.88,
        }}
      />

      {/* Soft Vignette Overlay for Depth & High-Contrast Reading */}
      <div
        className="fixed inset-0 z-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 50% 25%, rgba(13, 11, 9, 0.2) 0%, rgba(13, 11, 9, 0.55) 60%, rgba(13, 11, 9, 0.85) 100%)",
        }}
      />

      {/* Interactive Ambient Desk Lamp (GPU transform rAF update — zero repaints) */}
      <div
        ref={spotlightRef}
        className="pointer-events-none fixed top-0 left-0 z-0 will-change-transform"
        style={{
          width: 1500,
          height: 1500,
          transform: "translate3d(-1500px, -1500px, 0)",
          background:
            "radial-gradient(circle, rgba(255, 230, 180, 0.08) 0%, transparent 70%)",
        }}
      />

      {/* Dynamic Mac Notch / Apple Liquid Glass Floating Capsule Navbar */}
      <LiquidGlassNavbar
        viewMode={viewMode}
        onViewChange={handleViewChange}
        startExpandedTrigger={introDone}
      />

      {/* Autonomous Editorial Inky Mascot & Liquid Glass Chatbot (Active on all tabs) */}
      {extrasReady && (
        <Suspense fallback={null}>
          <InkyMascot defaultTheme="obsidian" />
          <InkyLiquidGlassChat />
        </Suspense>
      )}

      {/* Real-time Smooth Scroll SVG Circuit Path Draw Animation (2D Miranda Mode only) */}
      {viewMode === "miranda" && broadsheetReady && (
        <Suspense fallback={null}>
          <ScrollCircuitPath />
        </Suspense>
      )}

      {/* Main Experience View: Reels / Research / HomePageStage + Broadsheet */}
      <main className="relative z-10">
        {viewMode === "reels" ? (
          <Suspense fallback={<div className="min-h-screen flex items-center justify-center font-mono text-xs text-zinc-400">Loading Tech &amp; AI Reels...</div>}>
            <TechReelsStage onBackToHome={() => handleViewChange("miranda")} onViewChange={handleViewChange} />
          </Suspense>
        ) : viewMode === "research" ? (
          <Suspense fallback={<div className="min-h-screen flex items-center justify-center font-mono text-xs text-zinc-400">Loading Research Anatomy...</div>}>
            <ResearchStage onBackToHome={() => handleViewChange("miranda")} />
          </Suspense>
        ) : (
          <>
            <HomePageStage 
              onScrollToNewspaper={handleScrollToNewspaper} 
              alreadyAssembled={introDone}
            />
            {(broadsheetReady || viewMode === "3d") && (
              <Suspense fallback={null}>
                <MirandaNewspaper viewMode={viewMode} />
              </Suspense>
            )}
          </>
        )}
      </main>
    </div>
  );
}
