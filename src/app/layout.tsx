import type { Metadata } from "next";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowUpRight01Icon, GitBranchIcon } from "@hugeicons/core-free-icons";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { FloatingCat } from "../components/floating-cat";
import { ThemeToggle } from "../components/theme-toggle";
import "./globals.css";

const restoreTheme = 'try { if (localStorage.getItem("trace-theme") === "light") document.documentElement.dataset.theme = "light"; } catch {}';

export const metadata: Metadata = {
  title: "Trace — Git, under the hood",
  description: "See what happens beneath the surface of Git.",
};

function Brand() {
  return (
    <Link href="/" className="brand">
      <HugeiconsIcon icon={GitBranchIcon} size={24} className="text-accent" aria-hidden="true" />
      Trace
    </Link>
  );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={GeistSans.variable + " " + GeistMono.variable}>
      <head><script dangerouslySetInnerHTML={{ __html: restoreTheme }} /></head>
      <body>
        <a className="skip" href="#content">Skip to content</a>
        <header className="site-header">
          <div className="frame header-inner">
            <Brand />
            <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <Link href="/#how-it-works" className="nav-link">How it works</Link>
              <Link href="/guide" className="nav-link">Guide</Link>
              <Link href="/playground" className="nav-link">Playground <HugeiconsIcon icon={ArrowUpRight01Icon} size={14} className="inline" aria-hidden="true" /></Link>
              <ThemeToggle />
              <FloatingCat />
            </nav>
          </div>
        </header>
        {children}
        <footer className="frame site-footer">
          <Brand />
          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-5">
            <Link href="/#how-it-works" className="nav-link">How it works</Link>
            <Link href="/guide" className="nav-link">Guide</Link>
            <Link href="/playground" className="nav-link">Playground</Link>
            <a href="https://github.com/mubaraq-ay/trace" className="nav-link">GitHub <HugeiconsIcon icon={ArrowUpRight01Icon} size={14} className="inline" aria-hidden="true" /></a>
          </nav>
        </footer>
      </body>
    </html>
  );
}
