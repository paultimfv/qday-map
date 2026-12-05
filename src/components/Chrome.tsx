import Link from "next/link";
import ThemeToggle from "./ThemeToggle";
import { DATA_AS_OF, fmtDate } from "@/lib/data";

export function Masthead() {
  return (
    <header className="sticky top-0 z-30 border-b border-rule bg-paper/90 backdrop-blur">
      <div className="mx-auto flex max-w-[1240px] items-center gap-6 px-5 py-3 md:px-8">
        <Link href="/" className="text-[19px] font-semibold tracking-[-0.01em] no-underline">Q-Day Map</Link>
        <nav className="data hidden gap-5 text-[14px] text-ink-2 md:flex">
          <a href="/#map" className="no-underline hover:text-ink">Map</a>
          <a href="/#race" className="no-underline hover:text-ink">Timeline</a>
          <a href="/#threat" className="no-underline hover:text-ink">Threat</a>
          <a href="/#exposure" className="no-underline hover:text-ink">Exposure</a>
          <a href="/#custody" className="no-underline hover:text-ink">Custody</a>
          <a href="/#voices" className="no-underline hover:text-ink">Voices</a>
          <a href="/#grid" className="no-underline hover:text-ink">Table</a>
          <Link href="/sources" className="no-underline hover:text-ink">Sources</Link>
        </nav>
        <div className="ml-auto flex items-center gap-5">
          <span className="data hidden text-[13px] text-ink-3 sm:inline">Data as of {fmtDate(DATA_AS_OF)}</span>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-rule">
      <div className="data mx-auto grid max-w-[1240px] gap-6 px-5 py-10 text-[14px] text-ink-2 md:grid-cols-3 md:px-8">
        <p>Every value links to its source. Missing data shows as TBD rather than an estimate.</p>
        <p>Value at stake is the market capitalization of the native asset or stablecoin, from CoinGecko, as a rough proxy for what an upgrade protects.</p>
        <ul className="flex flex-wrap gap-x-5 gap-y-1">
          <li><Link href="/sources">All sources and check status</Link></li>
          <li><Link href="/methodology">Method</Link></li>
          <li><a href="/api/data">Data as JSON</a></li>
        </ul>
      </div>
    </footer>
  );
}
