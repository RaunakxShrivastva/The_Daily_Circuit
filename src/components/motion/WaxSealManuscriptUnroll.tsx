import { forwardRef, useImperativeHandle, useRef } from "react";

export interface WaxSealHandle {
  setProgress: (scrollProgress: number) => void;
}

interface WaxSealManuscriptUnrollProps {
  onBreakSeal?: () => void;
  maxRollTravel?: number; // Distance in pixels the cylinder rolls down
}

export const WaxSealManuscriptUnroll = forwardRef<WaxSealHandle, WaxSealManuscriptUnrollProps>(
  function WaxSealManuscriptUnroll({ maxRollTravel = 2100 }, ref) {
    const maxRollTravelRef = useRef(maxRollTravel);
    maxRollTravelRef.current = maxRollTravel;

    const cylinderWrapRef = useRef<HTMLDivElement>(null);
    const cylinderSheenRef = useRef<HTMLDivElement>(null);

    useImperativeHandle(ref, () => ({
      setProgress(scrollProgress: number) {
        const p = Math.min(1, Math.max(0, scrollProgress));
        const cylinderY = p * maxRollTravelRef.current;
        const cylinderOpacity = p >= 0.94 ? Math.max(0, (1 - p) / 0.06) : 1;

        if (cylinderWrapRef.current) {
          if (cylinderOpacity <= 0.01) {
            cylinderWrapRef.current.style.opacity = "0";
            cylinderWrapRef.current.style.visibility = "hidden";
          } else {
            cylinderWrapRef.current.style.opacity = cylinderOpacity.toFixed(3);
            cylinderWrapRef.current.style.visibility = "visible";
            cylinderWrapRef.current.style.transform = `translate3d(0, ${cylinderY.toFixed(1)}px, 0)`;
          }
        }

        if (cylinderSheenRef.current) {
          // Hardware-accelerated rolling surface sheen loop (simulates continuous 60fps cylinder roll)
          const rollOffset = (cylinderY % 32) - 16;
          cylinderSheenRef.current.style.transform = `translate3d(0, ${rollOffset.toFixed(1)}px, 0)`;
        }
      },
    }), []);

    return (
      <div
        className="absolute inset-0 pointer-events-none z-30 overflow-visible select-none"
      >
        {/* Lightweight 60/120fps GPU Rolling Parchment Cylinder */}
        <div
          ref={cylinderWrapRef}
          className="absolute left-0 right-0 w-full will-change-transform"
          style={{ transform: "translate3d(0, 0px, 0)" }}
        >
          {/* Static Soft Shadow layer (never re-rasterized by 3D rotation) */}
          <div
            className="absolute inset-0 rounded-full"
            style={{
              boxShadow: "0 12px 24px -2px rgba(0, 0, 0, 0.55), 0 4px 8px rgba(0, 0, 0, 0.35)",
            }}
          />

          <div
            className="relative h-[44px] w-full rounded-full overflow-hidden"
            style={{
              background: "linear-gradient(to bottom, #b8ad9b 0%, #ded4c3 22%, #fbf6ec 48%, #cfc4b1 76%, #786e5c 100%)",
              border: "1px solid rgba(120, 105, 85, 0.55)",
            }}
          >
            {/* Moving paper ribbing lines (simulates roll on GPU compositor) */}
            <div
              ref={cylinderSheenRef}
              className="absolute inset-0 h-[76px] -top-4 w-full opacity-35 will-change-transform"
              style={{
                backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 14px, rgba(0,0,0,0.14) 14px, rgba(0,0,0,0.14) 16px)",
              }}
            />

            {/* Specular sheen highlight along the cylinder ridge */}
            <div
              className="absolute inset-x-4 top-1.5 h-1.5 rounded-full opacity-65 pointer-events-none"
              style={{
                background: "linear-gradient(to bottom, rgba(255,255,255,0.85) 0%, transparent 100%)",
              }}
            />

            {/* Bottom cylinder shadow crease */}
            <div
              className="absolute inset-x-2 bottom-0 h-2 opacity-40 pointer-events-none"
              style={{
                background: "linear-gradient(to top, rgba(0,0,0,0.4) 0%, transparent 100%)",
              }}
            />

            {/* Left paper coil spiral edge */}
            <div
              className="absolute -left-1 top-0 bottom-0 w-6 rounded-full border border-black/35"
              style={{
                background: "radial-gradient(ellipse at center, #8a7e6b 0%, #5a5142 60%, #221d15 100%)",
              }}
            >
              <div className="absolute inset-1 rounded-full border border-amber-200/25 opacity-70" />
            </div>

            {/* Right paper coil spiral edge */}
            <div
              className="absolute -right-1 top-0 bottom-0 w-6 rounded-full border border-black/35"
              style={{
                background: "radial-gradient(ellipse at center, #8a7e6b 0%, #5a5142 60%, #221d15 100%)",
              }}
            >
              <div className="absolute inset-1 rounded-full border border-amber-200/25 opacity-70" />
            </div>
          </div>

          {/* Soft curl cast shadow onto revealed broadsheet */}
          <div
            className="absolute left-0 right-0 -top-8 h-8 pointer-events-none"
            style={{
              background: "linear-gradient(to top, rgba(12, 10, 8, 0.4) 0%, transparent 100%)",
            }}
          />
        </div>
      </div>
    );
  }
);
