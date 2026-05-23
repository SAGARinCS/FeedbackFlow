"use client";

import React, { useState, useEffect } from "react";
import { Sun, Moon, Database, HelpCircle, LayoutDashboard, DatabaseZap } from "lucide-react";
import Link from "next/link";

interface ThemeToggleWrapperProps {
  children: React.ReactNode;
}

export default function ThemeToggleWrapper({ children }: ThemeToggleWrapperProps) {
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [isMounted, setIsMounted] = useState(false);
  const [dbMode, setDbMode] = useState<"supabase" | "mock">("mock");

  // Run on client mount
  useEffect(() => {
    setIsMounted(true);
    
    // Check initial document state set by inline script
    const isDark = document.documentElement.classList.contains("dark");
    setTheme(isDark ? "dark" : "light");

    // Check if Supabase keys are configured via a quick fetch to our status endpoint
    const checkDbStatus = async () => {
      try {
        const res = await fetch("/api/feedback");
        if (res.ok) {
          // If headers or response shows something we can infer, or we can just fetch status
          const isMock = res.headers.get("x-db-type") === "mock";
          // We will set x-db-type in our response headers in app/api/feedback/route.ts!
        }
      } catch (e) {}
    };
    checkDbStatus();

    // Directly read from process.env if available in client bundling (Next.js exposes NEXT_PUBLIC_ envs)
    const hasSupabaseUrl = !!process.env.NEXT_PUBLIC_SUPABASE_URL;
    setDbMode(hasSupabaseUrl ? "supabase" : "mock");
  }, []);

  const toggleTheme = () => {
    if (theme === "dark") {
      document.documentElement.classList.remove("dark");
      document.documentElement.style.colorScheme = "light";
      localStorage.setItem("theme", "light");
      setTheme("light");
    } else {
      document.documentElement.classList.add("dark");
      document.documentElement.style.colorScheme = "dark";
      localStorage.setItem("theme", "dark");
      setTheme("dark");
    }
  };

  if (!isMounted) {
    // Return empty shell matching SSR layouts to avoid hydration flashes
    return <div className="min-h-screen bg-background">{children}</div>;
  }

  return (
    <div className="min-h-screen bg-background flex flex-col transition-colors duration-300">
      {/* 1. SaaS Top Header Navigation Bar */}
      <header className="sticky top-0 z-50 glass-panel border-b border-border/80 px-6 py-4 flex items-center justify-between">
        {/* Left Side: Brand Logo */}
        <div className="flex items-center gap-6">
          <Link href="/dashboard" className="flex items-center gap-2.5 hover:opacity-90 transition-opacity">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
              <DatabaseZap className="w-5 h-5" />
            </div>
            <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-blue-600 to-indigo-500 dark:from-blue-400 dark:to-indigo-300 bg-clip-text text-transparent">
              FeedbackFlow
            </span>
          </Link>
          
          <nav className="hidden md:flex items-center gap-1.5 text-xs font-semibold">
            <Link 
              href="/dashboard" 
              className="px-3 py-1.5 rounded-md bg-secondary text-secondary-foreground hover:bg-slate-200 dark:hover:bg-slate-800 transition-all flex items-center gap-1.5 border border-border/60"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>CRM Dashboard</span>
            </Link>
          </nav>
        </div>

        {/* Right Side: Active DB Status & Theme Toggler */}
        <div className="flex items-center gap-4">
          {/* Active Database Status Indicator */}
          <div className="flex items-center">
            {dbMode === "supabase" ? (
              <div 
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-semibold select-none cursor-default shadow-sm shadow-emerald-500/5 animate-fade-in"
                title="Application is writing directly to production Supabase PostgreSQL."
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <Database className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Supabase Connected</span>
                <span className="sm:hidden">Supabase</span>
              </div>
            ) : (
              <div 
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs font-semibold select-none cursor-default shadow-sm shadow-amber-500/5 animate-fade-in"
                title="No Supabase key configured. Falling back to persistent node memory storage."
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                </span>
                <HelpCircle className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sandbox Fallback DB</span>
                <span className="sm:hidden">Sandbox</span>
              </div>
            )}
          </div>

          {/* Theme Toggler Button */}
          <button
            onClick={toggleTheme}
            className="p-2 border border-border/80 hover:border-muted-foreground/30 bg-card hover:bg-secondary rounded-lg transition-all text-muted-foreground hover:text-foreground shadow-sm active:scale-95"
            aria-label="Toggle theme mode"
          >
            {theme === "dark" ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
          </button>
        </div>
      </header>

      {/* 2. Main Page Render */}
      <main className="flex-1 max-w-[1400px] w-full mx-auto px-6 py-8">
        {children}
      </main>
      
      {/* 3. Footer */}
      <footer className="mt-auto py-6 border-t border-border/60 text-center text-xs text-muted-foreground bg-card/20">
        <p>© {new Date().getFullYear()} FeedbackFlow CRM. Built with Next.js 15, Recharts, and TanStack Table.</p>
      </footer>
    </div>
  );
}
