import React, { useState, useEffect } from "react";
import { MacbookScroll } from "./ui/macbook-scroll";
import { LiquidGlassScreen } from "./LiquidGlassScreen";
import { Keyboard } from "./ui/keyboard";
import { Volume2, Sparkles } from "lucide-react";
import confetti from "canvas-confetti";
import { sendZapierSubscribe, isEmailSubscribed, recordSubscribedEmail } from "../lib/zapier";

export function MacbookScrollDemo() {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [statusType, setStatusType] = useState<"success" | "already" | "error" | null>(null);

  const handleSubscribe = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !trimmed.includes("@") || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setStatusType("error");
      setStatusMsg("Please enter a valid email address.");
      return;
    }

    if (isEmailSubscribed(trimmed)) {
      setStatusType("already");
      setStatusMsg(`Already subscribed! ${trimmed} is already on the dispatch roster.`);
      return;
    }

    setIsSubmitting(true);
    setStatusType(null);
    setStatusMsg("Transmitting via Zapier AI...");

    const res = await sendZapierSubscribe({
      email: trimmed,
      source: "MacBook Mechanical Keyboard",
    });

    setIsSubmitting(false);

    if (res.alreadySubscribed) {
      setStatusType("already");
      setStatusMsg(`Already subscribed! ${trimmed} is already on the dispatch roster.`);
      return;
    }

    if (res.success) {
      recordSubscribedEmail(trimmed);
      setStatusType("success");
      setStatusMsg(`Subscribed! 06:00 IST dispatch confirmed for ${trimmed}.`);
      setEmail("");
      confetti({
        particleCount: 80,
        spread: 90,
        origin: { y: 0.75 },
        colors: ["#10b981", "#34d399", "#6ee7b7", "#ffffff"],
      });
    } else {
      setStatusType("error");
      setStatusMsg(res.message || "Failed to transmit subscription.");
    }
  };

  const handleClearStatus = () => {
    setStatusMsg(null);
    setStatusType(null);
  };

  // Handle on-screen mechanical key clicks
  const handleVirtualKeyInput = (char: string, keyCode: string) => {
    if (statusType === "error" || statusType === "already") {
      handleClearStatus();
    }
    if (keyCode === "Backspace") {
      setEmail((prev) => prev.slice(0, -1));
    } else if (keyCode === "Space") {
      setEmail((prev) => prev + " ");
    } else if (keyCode === "Enter") {
      handleSubscribe();
    } else if (keyCode === "Period") {
      setEmail((prev) => prev + ".");
    } else if (keyCode.startsWith("Key")) {
      const letter = keyCode.slice(3).toLowerCase();
      setEmail((prev) => prev + letter);
    } else if (keyCode.startsWith("Digit")) {
      setEmail((prev) => prev + keyCode.slice(5));
    } else if (keyCode === "Minus") {
      setEmail((prev) => prev + "-");
    } else if (char && char.length === 1 && /[a-zA-Z0-9@._\-]/.test(char)) {
      setEmail((prev) => prev + char.toLowerCase());
    }
  };

  // Listen for physical keyboard typing anywhere in section
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA"
      ) {
        return;
      }

      if (statusType === "error" || statusType === "already") {
        handleClearStatus();
      }

      if (e.key === "Backspace") {
        setEmail((prev) => prev.slice(0, -1));
      } else if (e.key === "Enter") {
        handleSubscribe();
      } else if (e.key === " ") {
        e.preventDefault();
        setEmail((prev) => prev + " ");
      } else if (e.key.length === 1 && /[a-zA-Z0-9@._\-\+]/.test(e.key)) {
        setEmail((prev) => prev + e.key.toLowerCase());
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [email, statusType]);

  return (
    <div className="w-full flex flex-col items-center bg-transparent overflow-hidden">
      {/* 1. 3D Scrolling MacBook without "This Macbook..." title */}
      <MacbookScroll showGradient={false} title={null}>
        <LiquidGlassScreen
          email={email}
          setEmail={setEmail}
          isSubmitting={isSubmitting}
          statusMsg={statusMsg}
          statusType={statusType}
          onSubmit={handleSubscribe}
          onClearStatus={handleClearStatus}
        />
      </MacbookScroll>

      {/* 2. Sleek Mechanical Keyboard Controls Strip (Positioned cleanly below locked MacBook screen) */}
      <div className="flex items-center justify-between w-full max-w-2xl px-4 mt-4 mb-2 text-xs font-mono text-zinc-400 relative z-20">
        <div className="flex items-center gap-1.5 text-emerald-400 font-semibold">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <Volume2 className="w-3.5 h-3.5" />
          <span>Mechanical Audio Active (Cherry MX Thock)</span>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
          <Sparkles className="w-3 h-3 text-emerald-400" />
          <span>Type on keyboard or tap keys below</span>
        </div>
      </div>

      {/* 3. Aceternity Pure Mechanical Keyboard */}
      <div className="w-full overflow-x-auto py-2 flex flex-col items-center justify-center relative z-20">
        <div className="min-w-fit px-2">
          <Keyboard
            enableSound={true}
            showPreview={true}
            onKeyInput={handleVirtualKeyInput}
            className="my-1 shadow-2xl rounded-2xl border border-white/10"
          />
        </div>
      </div>
    </div>
  );
}
