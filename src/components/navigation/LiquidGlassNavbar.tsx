import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { askInkyWithLiveEdition, generateLiveSpokenBrief } from "../../lib/editionContext";
import { BROADSHEET_EDITION } from "../../data/broadsheetPages";
import { CURATED_STUDIO_PAPERS } from "../../data/researchStudioPapers";
import { speakText, stopSpeaking, unlockVoiceAudio, type VoiceStateDetail } from "../../lib/voice";
import { Watcher } from "./Watcher";

interface LiquidGlassNavbarProps {
  viewMode: "3d" | "miranda" | "reels" | "research";
  onViewChange: (mode: "3d" | "miranda" | "reels" | "research") => void;
  startExpandedTrigger?: boolean;
}

export function LiquidGlassNavbar({ viewMode, onViewChange }: LiquidGlassNavbarProps) {
  const [activeState, setActiveState] = useState<"collapsed" | "idle" | "search" | "audio">("collapsed");
  const [activeSection, setActiveSection] = useState("home");
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [briefSubtitle, setBriefSubtitle] = useState("Live Daily Edition · Spoken by Inky");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchMode, setSearchMode] = useState<"search" | "ai">("search");
  const [aiAnswer, setAiAnswer] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [readerState, setReaderState] = useState<{
    open: boolean;
    tabs: { id: string; label: string }[];
    activeTab: string;
    sourceUrl: string | null;
  }>({ open: false, tabs: [], activeTab: "article", sourceUrl: null });
  const readerOpenRef = useRef(false);

  const notchRef = useRef<HTMLElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const clipPathRef = useRef<SVGPathElement>(null);
  const rimPathRef = useRef<SVGPathElement>(null);
  const progressPathRef = useRef<SVGPathElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // MacBook Notch Geometry Constants
  const EAR = 22;
  const RADIUS = 24;

  const STATES: Record<string, { w: number; h: number }> = useMemo(
    () => ({
      collapsed: { w: 180, h: 34 },
      idle: { w: 546, h: 46 },
      search: { w: 580, h: 312 },
      audio: { w: 480, h: 122 },
    }),
    []
  );

  // Start in collapsed state initially
  const currentRef = useRef({ w: 180, h: 34 });
  const targetRef = useRef({ ...STATES.collapsed });
  const velRef = useRef({ w: 0, h: 0 });

  // 1. Sync Global AI Voice Playback State
  useEffect(() => {
    const onVoiceState = (e: Event) => {
      const detail = (e as CustomEvent<VoiceStateDetail>).detail;
      if (!detail) return;
      setIsPlayingAudio(detail.speaking);
      setIsLoadingAudio(detail.loading);
    };
    window.addEventListener("daily-circuit:voice-state", onVoiceState);
    return () => {
      window.removeEventListener("daily-circuit:voice-state", onVoiceState);
    };
  }, []);

  // 2. Optical Refraction Normal Map for Liquid Glass
  useEffect(() => {
    const mapCanvas = document.createElement("canvas");
    mapCanvas.width = 256;
    mapCanvas.height = 128;
    const ctx = mapCanvas.getContext("2d");
    if (ctx) {
      const img = ctx.createImageData(256, 128);
      for (let y = 0; y < 128; y++) {
        for (let x = 0; x < 256; x++) {
          const nx = (x / 255) * 2 - 1;
          const ny = (y / 127) * 2 - 1;
          const edgeX = Math.pow(Math.abs(nx), 3) * Math.sign(nx);
          const edgeY = Math.pow(Math.abs(ny), 3) * Math.sign(ny);
          const i = (y * 256 + x) * 4;
          img.data[i] = Math.round(128 + edgeX * 127); // R = X refraction
          img.data[i + 1] = Math.round(128 + edgeY * 127); // G = Y refraction
          img.data[i + 2] = 255;
          img.data[i + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      const normalMapEl = document.getElementById("notch-normal-map");
      if (normalMapEl) {
        normalMapEl.setAttribute("href", mapCanvas.toDataURL());
      }
    }
  }, []);

  // 4. Build MacBook Notch SVG Path (Concave ears at top + rounded bottom)
  const buildNotchPath = useCallback(
    (bodyW: number, bodyH: number, close: boolean) => {
      const totalW = bodyW + EAR * 2;
      const r = Math.min(RADIUS, bodyH / 2);
      const d = [
        `M 0 0`,
        `Q ${EAR} 0 ${EAR} ${EAR}`,
        `L ${EAR} ${bodyH - r}`,
        `Q ${EAR} ${bodyH} ${EAR + r} ${bodyH}`,
        `L ${EAR + bodyW - r} ${bodyH}`,
        `Q ${EAR + bodyW} ${bodyH} ${EAR + bodyW} ${bodyH - r}`,
        `L ${EAR + bodyW} ${EAR}`,
        `Q ${EAR + bodyW} 0 ${totalW} 0`,
      ].join(" ");
      return close ? `${d} Z` : d;
    },
    [EAR, RADIUS]
  );

  // 5. Spring Physics 60 FPS Animation Loop (zero DOM writes when settled & idle)
  useEffect(() => {
    let animId: number;
    let lastW = -1;
    let lastH = -1;
    let lastPct = -1;
    let cachedMaxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

    const updateMaxScroll = () => {
      cachedMaxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    };
    window.addEventListener("resize", updateMaxScroll, { passive: true });
    const settleTimer = window.setInterval(updateMaxScroll, 2000);

    const tick = () => {
      const stiffness = 0.16;
      const damping = 0.72;

      velRef.current.w = (velRef.current.w + (targetRef.current.w - currentRef.current.w) * stiffness) * damping;
      velRef.current.h = (velRef.current.h + (targetRef.current.h - currentRef.current.h) * stiffness) * damping;
      currentRef.current.w += velRef.current.w;
      currentRef.current.h += velRef.current.h;

      const curW = Math.round(currentRef.current.w * 10) / 10;
      const curH = Math.round(currentRef.current.h * 10) / 10;
      const sizeChanged = Math.abs(curW - lastW) > 0.05 || Math.abs(curH - lastH) > 0.05;

      const shell = shellRef.current;
      const clipPathEl = clipPathRef.current;
      const rimPathEl = rimPathRef.current;
      const progressPathEl = progressPathRef.current;

      if (sizeChanged) {
        lastW = curW;
        lastH = curH;
        const totalW = curW + EAR * 2;
        if (shell) {
          shell.style.width = `${totalW.toFixed(1)}px`;
          shell.style.height = `${curH.toFixed(1)}px`;
        }
        if (clipPathEl) {
          clipPathEl.setAttribute("d", buildNotchPath(curW, curH, true));
        }
        if (rimPathEl) {
          rimPathEl.setAttribute("d", buildNotchPath(curW, curH, false));
        }
      }

      // Reading Progress Line along Bottom Horizontal Lip
      if (progressPathEl) {
        const pct = Math.min(1, Math.max(0, window.scrollY / cachedMaxScroll));
        if (sizeChanged || Math.abs(pct - lastPct) > 0.001) {
          lastPct = pct;
          const x1 = EAR + RADIUS;
          const x2 = EAR + curW - RADIUS;
          const len = Math.max(0, x2 - x1);
          if (sizeChanged) {
            progressPathEl.setAttribute("d", `M ${x1} ${curH - 1} L ${x2} ${curH - 1}`);
            progressPathEl.style.strokeDasharray = `${len}`;
          }
          progressPathEl.style.strokeDashoffset = `${len * (1 - pct)}`;
          progressPathEl.style.opacity = curW > 300 && pct > 0.01 ? "1" : "0";
        }
      }

      const settled =
        !sizeChanged &&
        Math.abs(velRef.current.w) < 0.02 &&
        Math.abs(velRef.current.h) < 0.02 &&
        Math.abs(targetRef.current.w - currentRef.current.w) < 0.1 &&
        Math.abs(targetRef.current.h - currentRef.current.h) < 0.1;

      if (settled) {
        animId = window.setTimeout(() => {
          animId = requestAnimationFrame(tick);
        }, 64);
      } else {
        animId = requestAnimationFrame(tick);
      }
    };

    animId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(animId);
      window.clearTimeout(animId);
      window.removeEventListener("resize", updateMaxScroll);
      window.clearInterval(settleTimer);
    };
  }, [buildNotchPath, EAR, RADIUS]);

  // Sync StoryReader inside the unified MacBook Notch
  useEffect(() => {
    const handleReaderState = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.open) {
        readerOpenRef.current = true;
        setReaderState(detail);
        setActiveState("idle");
        const w = typeof window !== "undefined" ? Math.min(820, window.innerWidth - 56) : 760;
        targetRef.current = { w: Math.max(460, w), h: 48 };
      } else {
        readerOpenRef.current = false;
        setReaderState((prev) => ({ ...prev, open: false }));
        if (typeof window !== "undefined" && window.scrollY > 30) {
          setActiveState("idle");
          targetRef.current = { ...STATES.idle };
        } else {
          setActiveState("collapsed");
          targetRef.current = { ...STATES.collapsed };
        }
      }
    };
    window.addEventListener("daily-circuit:reader-state", handleReaderState);
    return () => window.removeEventListener("daily-circuit:reader-state", handleReaderState);
  }, []);

  // 6. Scroll Tracking: At top -> Collapsed Notch; When scrolled -> Expands into Notch Navbar
  useEffect(() => {
    const handleScroll = () => {
      if (readerOpenRef.current) return;
      const scrollY = window.scrollY;

      if (scrollY > 30) {
        // Expand into full notch navbar when scrolled
        setActiveState((prev) => {
          if (prev === "collapsed") {
            targetRef.current = { ...STATES.idle };
            return "idle";
          }
          return prev;
        });
      } else if (scrollY <= 12) {
        // Automatically collapse back into compact notch when at the top
        setActiveState((prev) => {
          if (prev === "idle") {
            targetRef.current = { ...STATES.collapsed };
            return "collapsed";
          }
          return prev;
        });
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [STATES]);

  // Handle Specular Sheen Tracking
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const shell = shellRef.current;
    if (!shell) return;
    const rect = shell.getBoundingClientRect();
    shell.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    shell.style.setProperty("--my", `${e.clientY - rect.top}px`);
  };

  // State Transition Morph
  const setNotchState = useCallback((next: "collapsed" | "idle" | "search" | "audio") => {
    setActiveState((prev) => {
      const state = prev === next ? "idle" : next;
      targetRef.current = { ...STATES[state] };
      if (state === "search") {
        setTimeout(() => searchInputRef.current?.focus(), 80);
      }
      return state;
    });
  }, [STATES]);

  // Expand when clicked in collapsed mode
  const handleShellClick = () => {
    if (activeState === "collapsed") {
      setNotchState("idle");
    }
  };

  // Global Keyboard Shortcuts (⌘K / Ctrl+K & Escape)
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setActiveState("search");
        targetRef.current = { ...STATES.search };
        setTimeout(() => searchInputRef.current?.focus(), 60);
      } else if (e.key === "Escape") {
        if (activeState === "search" || activeState === "audio") {
          setNotchState("idle");
        } else if (activeState === "idle" && window.scrollY <= 30) {
          setNotchState("collapsed");
        }
      }
    };
    window.addEventListener("keydown", handleKey, true);
    return () => window.removeEventListener("keydown", handleKey, true);
  }, [activeState, setNotchState, STATES]);

  // Section Scrolling
  const scrollToSection = (id: string, sectionKey: string) => {
    setActiveSection(sectionKey);
    if (viewMode === "reels" || viewMode === "research") {
      onViewChange("miranda");
      setTimeout(() => {
        if (id === "home-stage" || id === "home") {
          window.scrollTo({ top: 0, behavior: "smooth" });
        } else {
          document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
        }
      }, 100);
    } else {
      if (id === "home-stage" || id === "home") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
      }
    }
  };

  // 60-Second Real Audio Digest Play / Pause
  const togglePlayAudio = async (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();

    if (isPlayingAudio || isLoadingAudio) {
      stopSpeaking();
      return;
    }

    unlockVoiceAudio();
    setIsLoadingAudio(true);
    setBriefSubtitle("Reading today's live edition...");
    try {
      const { script, issueNumber, date } = await generateLiveSpokenBrief();
      setBriefSubtitle(`Issue #${issueNumber} (${date}) · Inky AI Voice`);
      await speakText(script, "notch");
    } catch (err) {
      console.warn("Live AI brief error:", err);
      setIsLoadingAudio(false);
      setIsPlayingAudio(false);
      setBriefSubtitle("Live Daily Edition · Spoken by Inky");
    }
  };

  const instantMatches = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const items: Array<{
      id: string;
      badge: string;
      title: string;
      sub: string;
      onSelect: () => void;
    }> = [];

    // 1. Research Studio Papers
    CURATED_STUDIO_PAPERS.forEach((p) => {
      if (!q || `${p.shortTitle} ${p.paperTitle} ${p.tag} ${p.summary}`.toLowerCase().includes(q)) {
        items.push({
          id: `paper-${p.id}`,
          badge: "RESEARCH",
          title: p.shortTitle,
          sub: p.paperTitle,
          onSelect: () => {
            onViewChange("research");
            setTimeout(() => {
              window.dispatchEvent(new CustomEvent("daily-circuit:open-research-paper", { detail: p.id }));
            }, 80);
            setNotchState("idle");
          },
        });
      }
    });

    // 2. Broadsheet 8-Page Stories
    BROADSHEET_EDITION.pages.forEach((pg) => {
      pg.stories.forEach((st) => {
        if (!q || `${st.headline} ${st.summary} ${st.tag || ""} ${pg.beat}`.toLowerCase().includes(q)) {
          items.push({
            id: `news-${st.id}`,
            badge: `P${pg.pageNumber} · ${pg.beat.toUpperCase()}`,
            title: st.headline,
            sub: st.source,
            onSelect: () => {
              scrollToSection(`page-0${pg.pageNumber}`, pg.beat.toLowerCase());
              setNotchState("idle");
            },
          });
        }
      });
    });

    return items.slice(0, 5);
  }, [searchQuery, onViewChange, setNotchState]);

  const runAiSearch = async (queryText: string) => {
    const q = queryText.trim();
    if (!q) return;
    setSearchMode("ai");
    setAiLoading(true);
    setAiAnswer(null);
    try {
      const res = await askInkyWithLiveEdition(q);
      setAiAnswer(res.reply);
    } catch {
      setAiAnswer("Could not reach AI search right now — try instant search results or rephrase.");
    } finally {
      setAiLoading(false);
    }
  };

  // Search input handler: AI Search or Jump to top match on Enter
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;

    if (searchMode === "ai" || q.endsWith("?")) {
      void runAiSearch(q);
      return;
    }

    if (viewMode === "reels") {
      window.dispatchEvent(new CustomEvent("daily-circuit:reels-search", { detail: q.toLowerCase() }));
      setNotchState("idle");
      return;
    }

    if (instantMatches.length > 0) {
      instantMatches[0].onSelect();
      return;
    }

    // Fallback to AI Search if no keyword match
    void runAiSearch(q);
  };

  return (
    <>
      {/* Liquid Glass SVG Optical Filter & Dynamic ClipPath */}
      <svg width="0" height="0" style={{ position: "fixed", pointerEvents: "none" }} aria-hidden="true">
        <defs>
          <filter id="liquid-glass-refract" x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
            <feImage id="notch-normal-map" result="map" preserveAspectRatio="none" />
            <feDisplacementMap in="SourceGraphic" in2="map" scale="18" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <clipPath id="notch-clip" clipPathUnits="userSpaceOnUse">
            <path id="notch-clip-path" ref={clipPathRef} d="" />
          </clipPath>
        </defs>
      </svg>

      {/* Dynamic Notch Top Navbar */}
      <nav 
        id="liquid-notch" 
        ref={notchRef} 
        data-state={activeState} 
        aria-label="Dynamic Notch Navigation"
        data-perch="true"
        data-mascot-note="MacBook Dynamic Notch. Liquid Glass optics with live 60fps spring geometry."
      >
        <div
          className={`notch-shell ${activeState === "collapsed" ? "cursor-pointer" : ""}`}
          ref={shellRef}
          onClick={handleShellClick}
          onMouseMove={handleMouseMove}
          data-perch="true"
          data-mascot-note="MacBook Dynamic Notch. Liquid Glass optics with live 60fps spring geometry."
        >
          {/* Optical Liquid Glass Backdrop */}
          <div className="notch-glass-bg" />
          <div className="notch-specular" />

          {/* Seamless Rim & Scroll Progress SVG */}
          <svg className="notch-overlay-svg" aria-hidden="true">
            <defs>
              <linearGradient id="notch-rim-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="rgba(255,255,255,0.55)" />
                <stop offset="50%" stopColor="rgba(255,255,255,0.12)" />
                <stop offset="100%" stopColor="rgba(255,255,255,0.45)" />
              </linearGradient>
            </defs>
            <path id="notch-rim-path" ref={rimPathRef} fill="none" stroke="url(#notch-rim-grad)" strokeWidth="1.25" />
            <path
              id="notch-progress-path"
              ref={progressPathRef}
              fill="none"
              stroke="rgba(255,255,255,0.9)"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>

          {/* ======================================================== */}
          {/* STATE A: COLLAPSED NOTCH (Cursor Eye Tracker)             */}
          {/* ======================================================== */}
          {activeState === "collapsed" ? (
            <div className="notch-collapsed-content">
              <Watcher
                follow={60}
                bounce={30}
                size={24}
                shape="Cube"
                eyes="Slant"
                eyeScale={1.2}
                within="body"
              />
            </div>
          ) : (
            /* ======================================================== */
            /* STATE B: EXPANDED NOTCH (Home, 3D Mode, Search, Audio)   */
            /* ======================================================== */
            <div className="notch-content">
              {readerState.open ? (
                <div className="notch-top-row" style={{ gap: "10px" }}>
                  <span className="notch-brand shrink-0">
                    <span className="notch-dot" />
                    <span className="hidden sm:inline">CIRCUIT</span>
                  </span>

                  <div className="notch-links" style={{ gap: "2px", overflowX: "auto", scrollbarWidth: "none" }}>
                    {readerState.tabs.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          window.dispatchEvent(
                            new CustomEvent("daily-circuit:reader-tab", { detail: t.id })
                          );
                        }}
                        className={`notch-link cursor-pointer whitespace-nowrap ${readerState.activeTab === t.id ? "active" : ""}`}
                        style={{ padding: "4px 9px", fontSize: "11px" }}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  <div className="notch-actions shrink-0">
                    {readerState.sourceUrl && (
                      <a
                        href={readerState.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="notch-btn cursor-pointer no-underline"
                        style={{ textDecoration: "none" }}
                        title="Open original source"
                      >
                        Source ↗
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        window.dispatchEvent(new CustomEvent("daily-circuit:reader-close"));
                      }}
                      className="notch-btn cursor-pointer"
                      style={{
                        background: "rgba(255, 69, 58, 0.22)",
                        borderColor: "rgba(255, 69, 58, 0.55)",
                        color: "#fff",
                      }}
                    >
                      Close ✕
                    </button>
                  </div>
                </div>
              ) : (
              <>
              <div className="notch-top-row">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (viewMode !== "miranda") {
                      onViewChange("miranda");
                      setActiveSection("home");
                      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
                    } else {
                      scrollToSection("home-stage", "home");
                    }
                  }}
                  className="notch-brand cursor-pointer bg-transparent border-0 p-0 text-left"
                >
                  <span className="notch-dot" />
                  <span>CIRCUIT</span>
                </button>

                <div className="notch-links">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (viewMode !== "miranda") {
                        onViewChange("miranda");
                        setActiveSection("home");
                        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
                      } else {
                        scrollToSection("home-stage", "home");
                      }
                    }}
                    className={`notch-link cursor-pointer ${viewMode === "miranda" && activeSection === "home" ? "active" : ""}`}
                  >
                    Home
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onViewChange(viewMode === "3d" ? "miranda" : "3d");
                    }}
                    className={`notch-link cursor-pointer ${viewMode === "3d" ? "active" : ""}`}
                    title={viewMode === "3d" ? "Switch to 2D Scroll Newspaper" : "Switch to 3D Paper-Turn Broadsheet"}
                  >
                    {viewMode === "3d" ? "2D Mode" : "3D Mode"}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onViewChange(viewMode === "reels" ? "miranda" : "reels");
                    }}
                    className={`notch-link cursor-pointer ${viewMode === "reels" ? "active" : ""}`}
                    title="Curated Tech & AI YouTube Shorts"
                  >
                    Reels
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onViewChange(viewMode === "research" ? "miranda" : "research");
                    }}
                    className={`notch-link cursor-pointer ${viewMode === "research" ? "active" : ""}`}
                    title="Interactive Research Paper Anatomy"
                  >
                    Research
                  </button>
                </div>

                <div className="notch-actions">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setNotchState("search");
                    }}
                    className={`notch-btn cursor-pointer ${activeState === "search" ? "active" : ""}`}
                    aria-label="Search"
                  >
                    ⌘K
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setNotchState("audio");
                    }}
                    className={`notch-btn cursor-pointer ${activeState === "audio" ? "active" : ""}`}
                    aria-label="Inky AI Voice"
                    title="AI Voice Newspaper Brief & Talk"
                  >
                    {isLoadingAudio ? "⋯ AI" : isPlayingAudio ? "❚❚ AI" : "🎙 AI"}
                  </button>
                </div>
              </div>

              {/* Expanded Search & AI Search State Panel */}
              <div className="notch-panel" data-panel="search">
                <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
                  <input
                    type="text"
                    id="notch-search-input"
                    ref={searchInputRef}
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      if (viewMode === "reels") {
                        window.dispatchEvent(new CustomEvent("daily-circuit:reels-search", { detail: e.target.value }));
                      }
                    }}
                    placeholder={
                      searchMode === "ai"
                        ? "Ask Inky AI about today's news, models, or papers..."
                        : "Search news, papers, repos — or ask a question..."
                    }
                    autoComplete="off"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (searchQuery.trim()) {
                        void runAiSearch(searchQuery);
                      } else {
                        setSearchMode((m) => (m === "ai" ? "search" : "ai"));
                      }
                    }}
                    className={`shrink-0 px-3 py-2 rounded-xl text-[11px] font-semibold border transition cursor-pointer ${
                      searchMode === "ai"
                        ? "bg-[#E42B1A] text-white border-[#E42B1A]"
                        : "bg-white/10 text-white/90 border-white/15 hover:bg-white/20"
                    }`}
                  >
                    {aiLoading ? "Thinking..." : "✦ Ask AI"}
                  </button>
                </form>

                <div className="mt-2.5 flex items-center justify-between gap-2 text-[10px]">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSearchMode("search")}
                      className={`px-2 py-0.5 rounded-full cursor-pointer transition ${
                        searchMode === "search" ? "bg-white/20 text-white" : "text-white/50 hover:text-white/80"
                      }`}
                    >
                      Quick Jump ({instantMatches.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setSearchMode("ai")}
                      className={`px-2 py-0.5 rounded-full cursor-pointer transition ${
                        searchMode === "ai" ? "bg-[#E42B1A]/80 text-white" : "text-white/50 hover:text-white/80"
                      }`}
                    >
                      ✦ AI Search
                    </button>
                  </div>
                  <span className="text-white/45">Enter to Run · ESC Close</span>
                </div>

                {searchMode === "ai" ? (
                  <div className="mt-2.5 p-2.5 rounded-xl bg-white/[0.06] border border-white/10 max-h-[156px] overflow-y-auto text-[12px] text-white/90 leading-relaxed">
                    {aiLoading ? (
                      <span className="text-white/60 font-mono text-[11px]">Searching edition &amp; synthesizing AI answer...</span>
                    ) : aiAnswer ? (
                      <div>{aiAnswer}</div>
                    ) : (
                      <span className="text-white/55 text-[11px]">
                        Type any question (e.g. &ldquo;How does DeepSeek-V3 balance experts?&rdquo; or &ldquo;Top GPU rates&rdquo;) and press Enter or ✦ Ask AI.
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="mt-2 space-y-1 max-h-[162px] overflow-y-auto">
                    {instantMatches.length === 0 ? (
                      <button
                        type="button"
                        onClick={() => void runAiSearch(searchQuery)}
                        className="w-full text-left px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-[11.5px] text-white/80 cursor-pointer transition"
                      >
                        No direct title match — click to <strong>✦ Ask AI</strong> about &ldquo;{searchQuery}&rdquo;
                      </button>
                    ) : (
                      instantMatches.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={item.onSelect}
                          className="w-full text-left px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.14] border border-white/[0.06] flex items-center justify-between gap-3 cursor-pointer transition"
                        >
                          <div className="min-w-0">
                            <div className="text-[12px] font-medium text-white truncate">{item.title}</div>
                            <div className="text-[10px] text-white/50 truncate">{item.sub}</div>
                          </div>
                          <span className="shrink-0 font-mono text-[9px] px-1.5 py-0.5 rounded bg-white/10 text-white/80">
                            {item.badge}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* Expanded AI Voice State Panel (Live Daily Newspaper Brief + Talk to Inky) */}
              <div className="notch-panel" data-panel="audio">
                <div className="notch-audio-row">
                  <button type="button" id="notch-play-btn" onClick={togglePlayAudio} className="notch-play" title="Play Live AI Brief">
                    {isLoadingAudio ? "⋯" : isPlayingAudio ? "❚❚" : "▶"}
                  </button>
                  <div className="notch-audio-meta">
                    <strong>Inky AI Voice Brief</strong>
                    <span>{briefSubtitle}</span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      window.dispatchEvent(new CustomEvent("daily-circuit:open-voice-chat"));
                    }}
                    className="px-2.5 py-1 rounded-full bg-white/15 hover:bg-white/25 text-[10px] font-semibold tracking-wide text-white transition cursor-pointer shrink-0"
                    title="Talk with Inky Voice Mode"
                  >
                    🎙 Talk
                  </button>
                  <div className={`notch-eq ${isPlayingAudio ? "playing" : ""}`} id="notch-eq">
                    <i />
                    <i />
                    <i />
                    <i />
                    <i />
                  </div>
                </div>
              </div>
              </>
              )}
            </div>
          )}
        </div>
      </nav>

      <style>{`
        #liquid-notch {
          position: fixed;
          top: 0;
          left: 50%;
          transform: translateX(-50%);
          z-index: 9999;
          font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", Inter, sans-serif;
          color: #fff;
          user-select: none;
          pointer-events: none;
        }

        .notch-shell {
          position: relative;
          pointer-events: auto;
          filter: drop-shadow(0 18px 36px rgba(0, 0, 0, 0.45));
        }

        .notch-glass-bg {
          position: absolute;
          inset: 0;
          clip-path: url(#notch-clip);
          background: linear-gradient(
            180deg,
            rgba(22, 22, 26, 0.78) 0%,
            rgba(16, 16, 20, 0.62) 100%
          );
          backdrop-filter: blur(12px) saturate(150%);
          -webkit-backdrop-filter: blur(12px) saturate(150%);
          transform: translateZ(0);
          box-shadow:
            inset 0 -1px 1px rgba(255, 255, 255, 0.28),
            inset 0 -12px 24px rgba(255, 255, 255, 0.05);
        }

        .notch-specular {
          position: absolute;
          inset: 0;
          clip-path: url(#notch-clip);
          pointer-events: none;
          background: radial-gradient(
            180px circle at var(--mx, 50%) var(--my, 20%),
            rgba(255, 255, 255, 0.22),
            transparent 65%
          );
          mix-blend-mode: screen;
        }

        .notch-overlay-svg {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          pointer-events: none;
          overflow: visible;
        }

        /* Collapsed Notch Content */
        .notch-collapsed-content {
          position: relative;
          z-index: 2;
          width: 100%;
          height: 34px;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 0 24px;
          box-sizing: border-box;
          animation: notchFadeIn 0.25s ease-out forwards;
        }

        .notch-clock-text {
          font-size: 13px;
          font-weight: 500;
          color: rgba(255, 255, 255, 0.95);
          letter-spacing: -0.01em;
          text-align: center;
        }

        /* Expanded Notch Content */
        .notch-content {
          position: relative;
          z-index: 2;
          padding: 0 32px; /* Clears the 22px concave ears on each side */
          box-sizing: border-box;
          animation: notchFadeIn 0.25s ease-out forwards;
        }

        @keyframes notchFadeIn {
          from { opacity: 0; transform: scale(0.96); }
          to { opacity: 1; transform: scale(1); }
        }

        .notch-top-row {
          height: 46px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
        }

        .notch-brand {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          font-size: 12px;
          font-weight: 600;
          letter-spacing: 0.12em;
          color: #fff;
          text-decoration: none;
        }

        .notch-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #ff453a;
          box-shadow: 0 0 10px #ff453a;
        }

        .notch-links {
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .notch-link {
          padding: 5px 12px;
          border-radius: 999px;
          font-size: 12.5px;
          font-weight: 500;
          color: rgba(255, 255, 255, 0.72);
          text-decoration: none;
          background: transparent;
          border: none;
          transition: color 0.2s ease, background 0.2s ease;
        }

        .notch-link:hover,
        .notch-link.active {
          color: #fff;
          background: rgba(255, 255, 255, 0.12);
        }

        .notch-actions {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .notch-btn {
          border: 1px solid rgba(255, 255, 255, 0.16);
          background: rgba(255, 255, 255, 0.08);
          color: rgba(255, 255, 255, 0.9);
          font-size: 11px;
          font-weight: 600;
          padding: 4px 9px;
          border-radius: 999px;
          cursor: pointer;
          transition: background 0.2s ease, border-color 0.2s ease;
        }

        .notch-btn:hover,
        .notch-btn.active {
          background: rgba(255, 255, 255, 0.22);
          border-color: rgba(255, 255, 255, 0.4);
        }

        .notch-panel {
          display: none;
          padding: 8px 0 16px;
          opacity: 0;
          transform: translateY(-6px);
          transition: opacity 0.22s ease, transform 0.22s ease;
        }

        #liquid-notch[data-state="search"] .notch-panel[data-panel="search"],
        #liquid-notch[data-state="audio"] .notch-panel[data-panel="audio"] {
          display: block;
          opacity: 1;
          transform: translateY(0);
        }

        #notch-search-input {
          width: 100%;
          box-sizing: border-box;
          padding: 10px 14px;
          border-radius: 12px;
          border: 1px solid rgba(255, 255, 255, 0.15);
          background: rgba(255, 255, 255, 0.07);
          color: #fff;
          font-size: 13.5px;
          outline: none;
        }

        #notch-search-input::placeholder {
          color: rgba(255, 255, 255, 0.45);
        }

        .notch-hints {
          margin-top: 8px;
          display: flex;
          justify-content: space-between;
          font-size: 11px;
          color: rgba(255, 255, 255, 0.45);
        }

        .notch-audio-row {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 8px 12px;
          border-radius: 14px;
          background: rgba(255, 255, 255, 0.07);
          border: 1px solid rgba(255, 255, 255, 0.12);
        }

        .notch-play {
          width: 34px;
          height: 34px;
          border-radius: 50%;
          border: none;
          background: #fff;
          color: #000;
          font-size: 12px;
          cursor: pointer;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: transform 0.15s ease;
        }

        .notch-play:hover {
          transform: scale(1.06);
        }

        .notch-audio-meta {
          display: flex;
          flex-direction: column;
          font-size: 12px;
          flex: 1;
          text-align: left;
        }

        .notch-audio-meta span {
          font-size: 11px;
          color: rgba(255, 255, 255, 0.55);
        }

        .notch-eq {
          display: flex;
          align-items: flex-end;
          gap: 3px;
          height: 18px;
        }

        .notch-eq i {
          display: block;
          width: 3px;
          height: 5px;
          border-radius: 2px;
          background: #fff;
          transition: height 0.15s ease;
        }

        .notch-eq.playing i {
          animation: notchEq 0.7s ease-in-out infinite alternate;
        }

        .notch-eq.playing i:nth-child(2) { animation-delay: 0.15s; }
        .notch-eq.playing i:nth-child(3) { animation-delay: 0.3s; }
        .notch-eq.playing i:nth-child(4) { animation-delay: 0.1s; }
        .notch-eq.playing i:nth-child(5) { animation-delay: 0.25s; }

        @keyframes notchEq {
          from { height: 4px; opacity: 0.5; }
          to { height: 18px; opacity: 1; }
        }
      `}</style>
    </>
  );
}
