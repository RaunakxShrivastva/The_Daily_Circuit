import React from "react";
import { Mail, Sparkles, CheckCircle2, Loader2, AlertCircle, Info } from "lucide-react";
import { CloudShader } from "./ui/cloud-shader";

export interface LiquidGlassScreenProps {
  email: string;
  setEmail: (val: string | ((prev: string) => string)) => void;
  isSubmitting?: boolean;
  statusMsg?: string | null;
  statusType?: "success" | "already" | "error" | null;
  onSubmit?: (e?: React.FormEvent) => void;
  onClearStatus?: () => void;
  onFocusEmail?: () => void;
}

export function LiquidGlassScreen({
  email,
  setEmail,
  isSubmitting = false,
  statusMsg,
  statusType,
  onSubmit,
  onClearStatus,
  onFocusEmail,
}: LiquidGlassScreenProps) {
  const handleInputClick = () => {
    if (onFocusEmail) {
      onFocusEmail();
    } else {
      const el = document.getElementById("mechanical-keyboard-section");
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSubmit) onSubmit(e);
  };

  return (
    <div className="relative h-full w-full overflow-hidden select-none">
      {/* Aceternity WebGL Cloud Shader Motion Background */}
      <CloudShader
        className="absolute inset-0 h-full w-full min-h-0"
        speed={0.75}
        count={5}
        skyTopColor="#070814"
        skyBottomColor="#0f1b2b"
        cloudColor="#7dd3fc"
      />

      {/* Frosted Liquid Glass Surface Overlay */}
      <div className="relative z-10 h-full w-full text-white flex flex-col justify-between font-sans p-3 sm:p-4 backdrop-blur-[3px] bg-black/25">
        {/* Top Minimal macOS Window Bar */}
        <div className="flex items-center justify-between pb-2 border-b border-white/[0.12] shrink-0">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f56] inline-block shadow-sm opacity-90" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#ffbd2e] inline-block shadow-sm opacity-90" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#27c93f] inline-block shadow-sm opacity-90" />
          </div>

          <div className="flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-white/[0.08] backdrop-blur-md border border-white/[0.15] text-[9px] font-mono tracking-widest text-zinc-200 shadow-sm">
            <Sparkles className="w-2.5 h-2.5 text-emerald-400" />
            <span>THE DAILY CIRCUIT · VOL. XXIV</span>
          </div>

          <div className="flex items-center gap-1 text-[9px] font-mono text-zinc-300">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>LIVE PRESS</span>
          </div>
        </div>

        {/* Hero Content (Fits 100% inside screen, NO internal scroll) */}
        <div className="flex-1 flex flex-col justify-center items-center text-center px-2 py-1 my-auto">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/[0.08] backdrop-blur-xl border border-white/[0.16] text-[8.5px] font-mono text-emerald-300 uppercase tracking-widest mb-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-semibold">PHYSICAL &amp; DIGITAL INTELLIGENCE</span>
          </div>

          <h2 className="text-base sm:text-lg md:text-xl font-serif font-bold tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)] leading-tight">
            Read AI News in Real Ink. Delivered Daily.
          </h2>

          <p className="text-[10.5px] text-zinc-200/90 max-w-sm mx-auto leading-snug mt-1 font-normal drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">
            Every 24 hours brings an architectural leap. Subscribe for morning digital edition &amp; weekly printed postal broadsheet.
          </p>

          {/* Liquid Glass Subscription Input Pill (Always Active & Unlocked) */}
          <div className="w-full max-w-md mx-auto mt-2.5">
            <form onSubmit={handleSubmit} className="relative flex items-center">
              <div 
                onClick={handleInputClick}
                className="w-full flex items-center bg-black/45 hover:bg-black/55 backdrop-blur-2xl border border-white/[0.25] rounded-full p-1.5 transition-all shadow-[0_12px_36px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.4)] cursor-pointer focus-within:border-emerald-400 focus-within:ring-2 focus-within:ring-emerald-400/30"
              >
                <div className="pl-2.5 pr-2 text-zinc-300">
                  <Mail className="w-3.5 h-3.5" />
                </div>
                <input
                  type="text"
                  inputMode="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  autoComplete="one-time-code"
                  data-1p-ignore="true"
                  data-lpignore="true"
                  data-bwignore="true"
                  data-form-type="other"
                  placeholder="Enter dispatch recipient..."
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (statusMsg && onClearStatus) onClearStatus();
                  }}
                  onClick={handleInputClick}
                  name="telegraph_dispatch_addr"
                  required
                  disabled={isSubmitting}
                  className="w-full bg-transparent border-none text-white text-[11px] placeholder-zinc-400 focus:outline-none font-mono"
                />
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-3.5 py-1 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-black font-mono font-bold text-[10px] uppercase tracking-wider rounded-full shadow-md transition-all active:scale-95 cursor-pointer whitespace-nowrap flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span>Transmitting...</span>
                    </>
                  ) : (
                    <span>Subscribe Daily →</span>
                  )}
                </button>
              </div>
            </form>

            {/* Dynamic Status Feedback Banner */}
            {statusMsg && (
              <div
                className={`mt-1.5 px-3 py-1 rounded-xl text-[10px] font-mono flex items-center justify-between gap-2 backdrop-blur-xl animate-fade-in ${
                  statusType === "success"
                    ? "bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 shadow-[0_4px_16px_rgba(16,185,129,0.2)]"
                    : statusType === "already"
                    ? "bg-amber-500/20 border border-amber-500/40 text-amber-300 shadow-[0_4px_16px_rgba(245,158,11,0.2)]"
                    : "bg-red-500/20 border border-red-500/40 text-red-300 shadow-[0_4px_16px_rgba(239,68,68,0.2)]"
                }`}
              >
                <div className="flex items-center gap-1.5 truncate">
                  {statusType === "success" && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                  {statusType === "already" && <Info className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                  {statusType === "error" && <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />}
                  <span className="truncate">{statusMsg}</span>
                </div>
                {onClearStatus && (
                  <button
                    type="button"
                    onClick={onClearStatus}
                    className="text-zinc-400 hover:text-white text-xs cursor-pointer px-1 shrink-0"
                    title="Dismiss"
                  >
                    ×
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Value proposition breakdown pills */}
          <div className="flex items-center justify-center gap-1.5 mt-2 text-[9px] font-mono text-zinc-300">
            <span className="px-2 py-0.5 rounded-full bg-white/[0.07] border border-white/[0.12] backdrop-blur-md">
              🗞️ Digital (06:00 IST)
            </span>
            <span className="px-2 py-0.5 rounded-full bg-white/[0.07] border border-white/[0.12] backdrop-blur-md">
              📬 Broadsheet Tube
            </span>
            <span className="px-2 py-0.5 rounded-full bg-white/[0.07] border border-white/[0.12] backdrop-blur-md text-emerald-300">
              ⚡ 100% Signal
            </span>
          </div>
        </div>

        {/* Bottom Minimal Liquid Glass Metric Badges */}
        <div className="flex items-center justify-center gap-2 pt-1.5 border-t border-white/[0.12] text-[8.5px] font-mono text-zinc-300 shrink-0">
          <span className="px-2 py-0.5 rounded-full bg-black/30 backdrop-blur-md border border-white/[0.12]">
            501B Beam MoE
          </span>
          <span className="px-2 py-0.5 rounded-full bg-black/30 backdrop-blur-md border border-white/[0.12]">
            $1.82/hr GPU Weather
          </span>
          <span className="px-2 py-0.5 rounded-full bg-black/30 backdrop-blur-md border border-white/[0.12]">
            Daily at 06:00 IST
          </span>
        </div>
      </div>
    </div>
  );
}
