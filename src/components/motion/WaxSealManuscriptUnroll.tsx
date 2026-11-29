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
    const cylinderTubeRef = useRef<HTMLDivElement>(null);

    useImperativeHandle(ref, () => ({
      setProgress(scrollProgress: number) {
        const p = Math.min(1, Math.max(0, scrollProgress));
        const cylinderY = p * maxRollTravelRef.current;
        const cylinderRotation = p * 1440;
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
        if (cylinderTubeRef.current) {
          cylinderTubeRef.current.style.transform = `rotateX(${cylinderRotation.toFixed(1)}deg)`;
        }
      },
    }), []);

    return (
      <div
        className="absolute inset-0 pointer-events-none z-30 overflow-visible select-none"
        style={{ perspective: "1200px" }}
      >
        {/* Lightweight GPU Rolling Parchment Cylinder */}
        <div
          ref={cylinderWrapRef}
          className="absolute left-0 right-0 w-full will-change-transform"
          style={{ transform: "translate3d(0, 0px, 0)" }}
        >
          <div
            ref={cylinderTubeRef}
            className="relative h-[44px] w-full rounded-full will-change-transform"
            style={{
              background: "linear-gradient(to bottom, #b8ad9b 0%, #ded4c3 24%, #fbf6ec 48%, #cfc4b1 78%, #786e5c 100%)",
              border: "1px solid rgba(120, 105, 85, 0.5)",
              boxShadow: "0 10px 18px rgba(0, 0, 0, 0.45)",
              transformOrigin: "center center",
            }}
          >
            {/* Subtle paper ribbing lines */}
            <div
              className="w-full h-full opacity-30 rounded-full"
              style={{
                backgroundImage: "repeating-linear-gradient(90deg, transparent, transparent 18px, rgba(0,0,0,0.12) 18px, rgba(0,0,0,0.12) 19px)",
              }}
            />

            {/* Top specular sheen */}
            <div
              className="absolute inset-x-4 top-1 h-1.5 rounded-full opacity-55 pointer-events-none"
              style={{
                background: "linear-gradient(to bottom, rgba(255,255,255,0.8) 0%, transparent 100%)",
              }}
            />

            {/* Left paper coil spiral edge */}
            <div
              className="absolute -left-3 top-0 bottom-0 w-6 rounded-full border border-black/35"
              style={{
                background: "radial-gradient(ellipse at center, #8a7e6b 0%, #5a5142 60%, #221d15 100%)",
              }}
            >
              <div className="absolute inset-1 rounded-full border border-amber-200/25 opacity-70" />
            </div>

            {/* Right paper coil spiral edge */}
            <div
              className="absolute -right-3 top-0 bottom-0 w-6 rounded-full border border-black/35"
              style={{
                background: "radial-gradient(ellipse at center, #8a7e6b 0%, #5a5142 60%, #221d15 100%)",
              }}
            >
              <div className="absolute inset-1 rounded-full border border-amber-200/25 opacity-70" />
            </div>
          </div>

          {/* Soft curl shadow onto revealed broadsheet */}
          <div
            className="absolute left-0 right-0 -top-8 h-8 pointer-events-none"
            style={{
              background: "linear-gradient(to top, rgba(12, 10, 8, 0.35) 0%, transparent 100%)",
            }}
          />
        </div>
      </div>
    );
  }
);
