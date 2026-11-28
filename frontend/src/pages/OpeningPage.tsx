import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";
import { AsciiStream } from "../components/ui/ascii-stream";
import { VaporType } from "../components/ui/vapor-type";

export const OpeningPage: React.FC = () => {
  const navigate = useNavigate();
  const [reducedMotion, setReducedMotion] = useState(false);
  const [showTagline, setShowTagline] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mediaQuery.matches);

    const listener = (e: MediaQueryListEvent) => {
      setReducedMotion(e.matches);
    };

    mediaQuery.addEventListener("change", listener);
    return () => mediaQuery.removeEventListener("change", listener);
  }, []);

  useEffect(() => {
    // Reveal tagline smoothly shortly after initial condense begins
    const timer = setTimeout(() => {
      setShowTagline(true);
    }, 900);
    return () => clearTimeout(timer);
  }, []);

  return (
    <main
      className="relative min-h-screen w-full overflow-hidden bg-slate-950 flex flex-col items-center justify-between select-none"
      data-testid="opening-page"
    >
      {/* Background Layer: ASCII Stream */}
      <div
        className="absolute inset-0 z-0 pointer-events-auto"
        aria-hidden="true"
      >
        <AsciiStream
          colors={["#0284c7", "#38bdf8"]}
          backgroundColor="#020617"
          shape="funnel"
          characters="STAYNEST0123456789"
          speed={2.2}
          streams={6}
          rows={3}
          glow={1.2}
          intensity={1.0}
          beam={1.1}
          flare={1.0}
          grain={0.15}
          pulse={1.0}
          paused={reducedMotion}
          interactive={!reducedMotion}
          className="w-full h-full"
        />
      </div>

      {/* Atmospheric Vignette & Contrast Overlay */}
      <div
        className="absolute inset-0 z-10 pointer-events-none bg-gradient-to-b from-slate-950/70 via-slate-950/40 to-slate-950/85 backdrop-blur-[0.5px]"
        aria-hidden="true"
      />

      {/* Top Header / Subtle Brand Pill */}
      <header className="relative z-20 w-full px-6 pt-8 sm:pt-10 max-w-6xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/60 border border-slate-800/80 backdrop-blur-md shadow-sm">
          <div className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
          <span className="text-xs font-medium tracking-wider text-slate-300 uppercase">
            StayNest PG Management
          </span>
        </div>

        <Link
          to="/login"
          className="text-xs font-semibold tracking-wide text-slate-400 hover:text-white px-3 py-1.5 rounded-lg hover:bg-slate-900/60 transition-colors focus:outline-none focus:ring-2 focus:ring-sky-500/50"
        >
          Sign In
        </Link>
      </header>

      {/* Foreground Hero Center: Vapor Type & Tagline */}
      <section className="relative z-20 w-full px-4 max-w-3xl mx-auto flex flex-col items-center justify-center text-center my-auto py-12">
        {/* Hidden screen-reader accessible heading */}
        <h1 className="sr-only">StayNest PG Management System</h1>

        {/* Brand Reveal: Vapor Type */}
        <div
          className="w-full flex items-center justify-center min-h-[140px] sm:min-h-[180px] md:min-h-[220px]"
          data-testid="brand-vapor-container"
        >
          {reducedMotion ? (
            <span className="text-5xl sm:text-7xl md:text-8xl font-black tracking-tight text-white drop-shadow-md">
              StayNest
            </span>
          ) : (
            <VaporType
              as="h2"
              words={["StayNest"]}
              color="#f8fafc"
              vaporColor="#38bdf8"
              density={1.3}
              particleSize={1.25}
              spread={1.4}
              rise={0.9}
              turbulence={0.75}
              diffusion={0.3}
              condense={1.6}
              hold={5.0}
              dissolve={1.5}
              loop={false}
              interactive={true}
              breath={1.2}
              breathRadius={0.9}
              recovery={1.2}
              style={{
                fontSize: "clamp(2.75rem, 8vw, 6.5rem)",
                fontWeight: 900,
                letterSpacing: "-0.035em",
                lineHeight: 1.1,
              }}
              className="font-bold text-white cursor-default"
            />
          )}
        </div>

        {/* Tagline */}
        <p
          className={`mt-4 sm:mt-6 text-base sm:text-xl md:text-2xl font-light tracking-wide text-slate-300 max-w-xl transition-all duration-700 ease-out ${
            showTagline
              ? "opacity-100 translate-y-0"
              : "opacity-0 translate-y-3"
          }`}
          data-testid="opening-tagline"
        >
          Smart Living.{" "}
          <span className="text-sky-400 font-normal">Simplified.</span>
        </p>

        {/* Action Button: Enter StayNest */}
        <div className="mt-8 sm:mt-10">
          <button
            type="button"
            onClick={() => navigate("/login")}
            className="group relative inline-flex items-center gap-3 px-8 py-4 rounded-xl text-base sm:text-lg font-semibold text-white bg-slate-900/80 border border-sky-500/40 hover:border-sky-400 hover:bg-sky-950/80 shadow-[0_0_20px_rgba(14,165,233,0.15)] hover:shadow-[0_0_30px_rgba(14,165,233,0.35)] transition-all duration-300 transform hover:-translate-y-0.5 active:translate-y-0 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:ring-offset-2 focus:ring-offset-slate-950 cursor-pointer pointer-events-auto"
            data-testid="enter-staynest-button"
            aria-label="Enter StayNest login portal"
          >
            <Sparkles className="w-5 h-5 text-sky-400 transition-transform duration-300 group-hover:rotate-12" />
            <span>Enter StayNest</span>
            <ArrowRight className="w-5 h-5 text-sky-300 transition-transform duration-300 group-hover:translate-x-1" />
          </button>
        </div>
      </section>

      {/* Footer / Copyright & Location */}
      <footer className="relative z-20 w-full px-6 pb-6 text-center text-xs text-slate-500 max-w-4xl mx-auto">
        <p>StayNest PG Management System &bull; Bengaluru, Karnataka</p>
      </footer>
    </main>
  );
};

export default OpeningPage;
