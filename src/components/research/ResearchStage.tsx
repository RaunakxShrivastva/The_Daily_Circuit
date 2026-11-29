import { Cpu, Sparkles, BookOpen, Clock, ArrowLeft } from 'lucide-react';

interface ResearchStageProps {
  onBackToHome?: () => void;
}

export function ResearchStage({ onBackToHome }: ResearchStageProps) {
  return (
    <section
      className="relative w-full min-h-screen pt-[88px] pb-16 px-4 sm:px-6 lg:px-12 flex flex-col items-center justify-center select-none overflow-hidden"
      aria-label="Research Paper Anatomy · Coming Soon"
    >
      {/* Background Radial Glow */}
      <div 
        className="absolute inset-0 pointer-events-none z-0"
        style={{
          background: 'radial-gradient(circle at 50% 40%, rgba(214, 59, 36, 0.12) 0%, rgba(13, 11, 9, 0.7) 60%, rgba(13, 11, 9, 0.95) 100%)',
        }}
      />

      {/* Main Coming Soon Editorial Card */}
      <div className="relative z-10 max-w-2xl w-full text-center px-6 py-12 sm:py-16 rounded-3xl bg-black/60 border border-white/12 backdrop-blur-xl shadow-[0_24px_64px_rgba(0,0,0,0.8)]">
        {/* Category Pill */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full font-mono text-[10px] uppercase tracking-[0.22em] text-amber-300 bg-amber-400/10 border border-amber-400/25 mb-6">
          <Sparkles size={12} className="text-amber-400" />
          <span>Research Anatomy Desk</span>
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
        </div>

        {/* Master Heading */}
        <h1 className="font-serif text-3xl sm:text-5xl font-extrabold text-[#F5F3EE] tracking-tight leading-tight mb-4">
          Visual Paper Anatomy
        </h1>

        <div className="inline-block px-4 py-1 rounded-lg font-mono text-xs uppercase tracking-widest text-[#D63B24] bg-[#D63B24]/10 border border-[#D63B24]/30 font-bold mb-6">
          Coming Soon
        </div>

        <p className="font-serif italic text-base sm:text-lg text-neutral-300 max-w-lg mx-auto mb-8 leading-relaxed">
          &ldquo;Dense mathematical papers transformed into explorable, physical 3D machines. Zero text walls—interact directly with frontier architectures.&rdquo;
        </p>

        {/* Teaser Blueprint Tags */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-lg mx-auto mb-8">
          <div className="p-3 rounded-xl bg-white/[0.04] border border-white/8 text-left">
            <div className="font-mono text-[9px] uppercase tracking-wider text-neutral-400 mb-1">Blueprint #01</div>
            <div className="font-mono text-[11px] font-semibold text-neutral-200">Attention Heads</div>
            <div className="font-mono text-[9px] text-amber-300/80 mt-1 flex items-center gap-1">
              <Clock size={9} /> In Queue
            </div>
          </div>
          <div className="p-3 rounded-xl bg-white/[0.04] border border-white/8 text-left">
            <div className="font-mono text-[9px] uppercase tracking-wider text-neutral-400 mb-1">Blueprint #02</div>
            <div className="font-mono text-[11px] font-semibold text-neutral-200">DeepSeek R1 Reasoning</div>
            <div className="font-mono text-[9px] text-amber-300/80 mt-1 flex items-center gap-1">
              <Clock size={9} /> In Queue
            </div>
          </div>
          <div className="p-3 rounded-xl bg-white/[0.04] border border-white/8 text-left">
            <div className="font-mono text-[9px] uppercase tracking-wider text-neutral-400 mb-1">Blueprint #03</div>
            <div className="font-mono text-[11px] font-semibold text-neutral-200">Diffusion Flow Field</div>
            <div className="font-mono text-[9px] text-amber-300/80 mt-1 flex items-center gap-1">
              <Clock size={9} /> In Queue
            </div>
          </div>
        </div>

        {/* Return Button */}
        {onBackToHome && (
          <button
            type="button"
            onClick={onBackToHome}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full font-mono text-xs uppercase tracking-wider text-white bg-white/10 hover:bg-white/20 border border-white/20 transition cursor-pointer"
          >
            <ArrowLeft size={13} />
            <span>Return to Broadsheet</span>
          </button>
        )}
      </div>
    </section>
  );
}
