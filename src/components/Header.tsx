"use client";

export default function Header() {
  return (
    <header className="border-b border-border sticky top-0 z-50 backdrop-blur-md bg-bg/80">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-6 h-6 border border-accent rotate-45 flex items-center justify-center">
            <div className="w-2 h-2 bg-accent rotate-[-45deg]" />
          </div>
          <span className="font-display font-bold text-white text-lg tracking-tight">
            Pharma<span className="text-accent">Guard</span>
          </span>
          <span className="hidden sm:block font-mono text-muted text-xs border border-border px-2 py-0.5 ml-2">
            v1.0.0
          </span>
        </div>

        <nav className="flex items-center gap-6">
          <a
            href="https://cpicpgx.org"
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono text-muted text-xs hover:text-accent transition-colors"
          >
            CPIC Clinical Reference ↗
          </a>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-safe animate-pulse-slow" />
            <span className="font-mono text-muted text-xs">SYSTEM ONLINE</span>
          </div>
        </nav>
      </div>
    </header>
  );
}
