import React, { forwardRef, useImperativeHandle, useRef } from "react";
import confetti from "canvas-confetti";
import { Sparkles, ArrowDown } from "lucide-react";

export interface WaxSealHandle {
  setProgress: (scrollProgress: number) => void;
}

interface WaxSealManuscriptUnrollProps {
  onBreakSeal: () => void;
  maxRollTravel?: number; // Distance in pixels the cylinder rolls down
}

export const WaxSealManuscriptUnroll = forwardRef<WaxSealHandle, WaxSealManuscriptUnrollProps>(
  function WaxSealManuscriptUnroll({ onBreakSeal, maxRollTravel = 2100 }, ref) {
    const hasSparkedRef = useRef(false);
    const maxRollTravelRef = useRef(maxRollTravel);
    maxRollTravelRef.current = maxRollTravel;

    const cylinderWrapRef = useRef<HTMLDivElement>(null);
    const cylinderTubeRef = useRef<HTMLDivElement>(null);
    const sealContainerRef = useRef<HTMLDivElement>(null);
    const sealLeftRef = useRef<HTMLDivElement>(null);
    const sealRightRef = useRef<HTMLDivElement>(null);
    const crackLineRef = useRef<HTMLDivElement>(null);
    const statusTextRef = useRef<HTMLSpanElement>(null);
    const lastStatusRef = useRef<string>("");

    useImperativeHandle(ref, () => ({
      setProgress(scrollProgress: number) {
        const p = Math.min(1, Math.max(0, scrollProgress));

        // Phase 1: Seal Strain & Fracture (p: 0.00 to 0.28)
        const tension = Math.min(1, p / 0.08);
        const strainVibration = p > 0.02 && p < 0.12 ? Math.sin(p * 80) * 1.8 * tension : 0;
        const crackProgress = Math.min(1, Math.max(0, (p - 0.06) / 0.18));

        // Trigger confetti sparks once when crack opens past 40%
        if (crackProgress > 0.4 && !hasSparkedRef.current) {
          hasSparkedRef.current = true;
          window.dispatchEvent(new CustomEvent("daily-circuit:stamp"));
          try {
            confetti({
              particleCount: 40,
              spread: 60,
              startVelocity: 18,
              ticks: 90,
              origin: { x: 0.5, y: 0.42 },
              colors: ["#b91c1c", "#ef4444", "#f59e0b", "#d97706", "#fef08a"],
            });
          } catch {
            // ignore
          }
        } else if (p <= 0.02 && hasSparkedRef.current) {
          hasSparkedRef.current = false;
        }

        // Phase 2: Cylinder Roll-Down (p: 0.20 to 0.98)
        const unrollRatio = Math.min(1, Math.max(0, (p - 0.20) / 0.78));
        const cylinderY = unrollRatio * maxRollTravelRef.current;
        const cylinderRotation = unrollRatio * 1800;

        // Direct GPU transforms on Cylinder
        const cylinderOpacity = unrollRatio >= 0.94 ? Math.max(0, (1 - unrollRatio) / 0.06) : 1;
        if (cylinderWrapRef.current) {
          cylinderWrapRef.current.style.opacity = cylinderOpacity <= 0.01 ? "0" : cylinderOpacity.toFixed(3);
          cylinderWrapRef.current.style.visibility = cylinderOpacity <= 0.01 ? "hidden" : "visible";
          cylinderWrapRef.current.style.transform = `translate3d(0, ${cylinderY.toFixed(1)}px, 0)`;
        }
        if (cylinderTubeRef.current) {
          cylinderTubeRef.current.style.transform = `rotateX(${cylinderRotation.toFixed(1)}deg)`;
        }

        // Direct GPU transforms on Wax Seal halves
        const sealSplitX = crackProgress * 110;
        const sealRotate = crackProgress * 28;
        const sealOpacity = Math.max(0, 1 - Math.min(1, p / 0.32));

        if (sealContainerRef.current) {
          sealContainerRef.current.style.opacity = sealOpacity <= 0.01 ? "0" : sealOpacity.toFixed(3);
          sealContainerRef.current.style.visibility = sealOpacity <= 0.01 ? "hidden" : "visible";
          sealContainerRef.current.style.pointerEvents = sealOpacity <= 0.01 ? "none" : "auto";
          sealContainerRef.current.style.transform = `translate3d(calc(-50% + ${strainVibration.toFixed(2)}px), -50%, 0)`;
        }
        if (sealLeftRef.current) {
          sealLeftRef.current.style.transform = `translate3d(calc(-100% - ${sealSplitX.toFixed(1)}px), -50%, 0) rotate(-${sealRotate.toFixed(1)}deg)`;
        }
        if (sealRightRef.current) {
          sealRightRef.current.style.transform = `translate3d(${sealSplitX.toFixed(1)}px, -50%, 0) rotate(${sealRotate.toFixed(1)}deg)`;
        }
        if (crackLineRef.current) {
          if (crackProgress > 0.05) {
            const scaleY = Math.min(1, crackProgress * 1.1);
            crackLineRef.current.style.opacity = Math.min(1, crackProgress * 2.5).toFixed(3);
            crackLineRef.current.style.transform = `translate3d(-50%, -50%, 0) scaleY(${scaleY.toFixed(3)})`;
          } else {
            crackLineRef.current.style.opacity = "0";
          }
        }
        if (statusTextRef.current) {
          const nextText =
            crackProgress > 0.6
              ? "UNROLLING BROADSHEET..."
              : crackProgress > 0.08
              ? "SEAL CRACKING · KEEP SCROLLING"
              : "SCROLL TO BREAK SEAL & UNROLL";
          if (lastStatusRef.current !== nextText) {
            lastStatusRef.current = nextText;
            statusTextRef.current.textContent = nextText;
          }
        }
      },
    }), []);

    const handleSealClick = (e: React.MouseEvent) => {
      e.stopPropagation();
      window.dispatchEvent(new CustomEvent("daily-circuit:stamp"));
      try {
        confetti({
          particleCount: 48,
          spread: 70,
          startVelocity: 22,
          origin: { x: 0.5, y: 0.45 },
          colors: ["#b91c1c", "#ef4444", "#f59e0b", "#d97706", "#ffffff"],
        });
      } catch {
        // ignore
      }
      onBreakSeal();
    };

    return (
      <div
        className="absolute inset-0 pointer-events-none z-30 overflow-visible font-mono select-none"
        style={{ perspective: "1600px" }}
      >
        {/* ======================================================== */}
        {/* 3D ROLLING PARCHMENT CYLINDER (GPU-only translate3d)     */}
        {/* ======================================================== */}
        <div
          ref={cylinderWrapRef}
          className="absolute left-0 right-0 w-full will-change-transform"
          style={{ transform: "translate3d(0, 0px, 0)" }}
        >
          {/* Main Cylindrical Paper Tube */}
          <div
            ref={cylinderTubeRef}
            className="relative h-[48px] w-full rounded-full will-change-transform"
            style={{
              background: "linear-gradient(to bottom, #b8ad9b 0%, #ded4c3 22%, #fbf6ec 48%, #cfc4b1 78%, #786e5c 100%)",
              border: "1px solid rgba(120, 105, 85, 0.55)",
              boxShadow: "0 14px 24px rgba(0, 0, 0, 0.55)",
              transformOrigin: "center center",
            }}
          >
            {/* Paper texture ribbing lines */}
            <div
              className="w-full h-full opacity-35 rounded-full"
              style={{
                backgroundImage: "repeating-linear-gradient(90deg, transparent, transparent 16px, rgba(0,0,0,0.14) 16px, rgba(0,0,0,0.14) 17px)",
              }}
            />

            {/* Top specular paper sheen highlight */}
            <div
              className="absolute inset-x-4 top-1 h-2 rounded-full opacity-60 pointer-events-none"
              style={{
                background: "linear-gradient(to bottom, rgba(255,255,255,0.85) 0%, transparent 100%)",
              }}
            />

            {/* Left paper coil spiral edge */}
            <div
              className="absolute -left-3.5 top-0 bottom-0 w-7 rounded-full border border-black/40"
              style={{
                background: "radial-gradient(ellipse at center, #8a7e6b 0%, #5a5142 60%, #221d15 100%)",
              }}
            >
              <div className="absolute inset-1 rounded-full border border-amber-200/25 opacity-70" />
              <div className="absolute inset-2.5 rounded-full border border-amber-200/35 opacity-80" />
            </div>

            {/* Right paper coil spiral edge */}
            <div
              className="absolute -right-3.5 top-0 bottom-0 w-7 rounded-full border border-black/40"
              style={{
                background: "radial-gradient(ellipse at center, #8a7e6b 0%, #5a5142 60%, #221d15 100%)",
              }}
            >
              <div className="absolute inset-1 rounded-full border border-amber-200/25 opacity-70" />
              <div className="absolute inset-2.5 rounded-full border border-amber-200/35 opacity-80" />
            </div>
          </div>

          {/* Paper curl shadow casting onto the revealed broadsheet above it */}
          <div
            className="absolute left-0 right-0 -top-10 h-10 pointer-events-none"
            style={{
              background: "linear-gradient(to top, rgba(12, 10, 8, 0.55) 0%, transparent 100%)",
            }}
          />

          {/* Paper curl shadow casting onto the dark stage below it */}
          <div
            className="absolute left-0 right-0 -bottom-12 h-12 pointer-events-none"
            style={{
              background: "linear-gradient(to bottom, rgba(8, 6, 5, 0.7) 0%, transparent 100%)",
            }}
          />
        </div>

        {/* ======================================================== */}
        {/* INTERACTIVE CRIMSON WAX SEAL STAMP (GPU-only transforms) */}
        {/* ======================================================== */}
        <div
          ref={sealContainerRef}
          onClick={handleSealClick}
          className="absolute top-6 left-1/2 cursor-pointer group z-40 pointer-events-auto will-change-transform"
          style={{ transform: "translate3d(-50%, -50%, 0)" }}
          title="Scroll down to break wax seal & unroll broadsheet"
        >
          {/* Ambient Crimson Halo Glow (gradient only, no expensive filter blur) */}
          <div
            className="absolute -inset-10 rounded-full opacity-55 group-hover:opacity-85 transition-opacity pointer-events-none"
            style={{
              background: "radial-gradient(circle, rgba(220, 38, 38, 0.55) 0%, rgba(185, 28, 28, 0.22) 45%, transparent 72%)",
            }}
          />

          {/* Left Seal Half */}
          <div
            ref={sealLeftRef}
            className="absolute left-1/2 top-1/2 origin-right will-change-transform"
            style={{
              transform: "translate3d(-100%, -50%, 0)",
              width: "56px",
              height: "112px",
              overflow: "hidden",
            }}
          >
            <div
              className="w-[112px] h-[112px] rounded-full relative"
              style={{
                background: "radial-gradient(circle at 35% 30%, #f87171 0%, #dc2626 28%, #991b1b 65%, #450a0a 100%)",
                boxShadow: "0 10px 20px rgba(0, 0, 0, 0.7), inset 0 2px 5px rgba(255, 255, 255, 0.45)",
                border: "2px solid rgba(254, 202, 202, 0.35)",
              }}
            >
              <div className="absolute inset-2 rounded-full border border-red-950/60 opacity-60" />
              <div className="absolute inset-3.5 rounded-full border border-amber-300/40 flex items-center justify-center">
                <span className="font-serif font-black text-amber-100 text-lg tracking-tighter pr-1.5 select-none">
                  D
                </span>
              </div>
            </div>
          </div>

          {/* Right Seal Half */}
          <div
            ref={sealRightRef}
            className="absolute left-1/2 top-1/2 origin-left will-change-transform"
            style={{
              transform: "translate3d(0px, -50%, 0)",
              width: "56px",
              height: "112px",
              overflow: "hidden",
            }}
          >
            <div
              className="w-[112px] h-[112px] rounded-full relative -ml-[56px]"
              style={{
                background: "radial-gradient(circle at 35% 30%, #f87171 0%, #dc2626 28%, #991b1b 65%, #450a0a 100%)",
                boxShadow: "0 10px 20px rgba(0, 0, 0, 0.7), inset 0 2px 5px rgba(255, 255, 255, 0.45)",
                border: "2px solid rgba(254, 202, 202, 0.35)",
              }}
            >
              <div className="absolute inset-2 rounded-full border border-red-950/60 opacity-60" />
              <div className="absolute inset-3.5 rounded-full border border-amber-300/40 flex items-center justify-center">
                <span className="font-serif font-black text-amber-100 text-lg tracking-tighter pl-1.5 select-none">
                  C
                </span>
              </div>
            </div>
          </div>

          {/* Center Golden Fissure Crack Line */}
          <div
            ref={crackLineRef}
            className="absolute left-1/2 top-1/2 w-0.5 h-[100px] bg-amber-300 shadow-[0_0_10px_#fde047] pointer-events-none will-change-transform"
            style={{ opacity: 0, transform: "translate3d(-50%, -50%, 0) scaleY(0)" }}
          />

          {/* Interactive Floating Status Pill under Seal */}
          <div className="absolute top-[118%] left-1/2 -translate-x-1/2 whitespace-nowrap pt-2 pointer-events-none">
            <div className="px-4 py-1.5 rounded-full bg-black/92 border border-amber-400/45 text-[9.5px] font-bold uppercase tracking-widest text-amber-300 shadow-lg flex items-center gap-2 group-hover:border-amber-400 transition-colors">
              <Sparkles size={11} className="text-amber-400 animate-spin" />
              <span ref={statusTextRef}>SCROLL TO BREAK SEAL &amp; UNROLL</span>
              <ArrowDown size={11} className="animate-bounce" />
            </div>
          </div>
        </div>
      </div>
    );
  }
);
