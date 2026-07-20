"use client";

import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { 
  ArrowRight, 
  Sparkles, 
  Database, 
  Cpu, 
  Wand2, 
  Zap, 
  Layers, 
  ShieldCheck, 
  Cloud, 
  Download,
  Sliders,
  CheckCircle2
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export default function Home() {
  const { user } = useAuth();
  
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50 flex flex-col relative overflow-hidden">
      <Navbar />
      
      {/* Radial Glow Backdrops */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-indigo-600/15 rounded-full blur-[140px] pointer-events-none -z-10" />
      <div className="absolute top-1/3 right-10 w-[500px] h-[350px] bg-purple-600/10 rounded-full blur-[120px] pointer-events-none -z-10 animate-pulse" />
      
      <main className="flex-grow flex flex-col items-center justify-center px-4 py-16 text-center max-w-7xl mx-auto w-full z-10">
        
        {/* Gemini AI Hero Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 text-indigo-300 backdrop-blur-md text-xs font-semibold uppercase tracking-wider mb-8 shadow-inner">
          <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
          <span>Powered by Gemini 3.5 AI</span>
        </div>
        
        {/* Main Hero Headline */}
        <h1 className="text-5xl sm:text-6xl md:text-7xl font-extrabold tracking-tight max-w-4xl leading-[1.15] mb-6">
          Architect Complex Systems with <br className="hidden sm:inline" />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-400 to-indigo-300">
            Natural Language AI
          </span>
        </h1>
        
        <p className="text-lg md:text-xl text-zinc-400 max-w-2xl leading-relaxed mb-10 font-normal">
          Describe any software architecture, microservice pipeline, or flowchart. Watch Gemini transform your prompt into fully editable, interactive React Flow diagram cards instantly.
        </p>
        
        {/* CTA Button Group */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full sm:w-auto mb-16">
          {user ? (
            <Link 
              href="/dashboard" 
              className="px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-base transition-all shadow-xl shadow-indigo-600/30 hover:shadow-indigo-600/50 flex items-center justify-center gap-2 hover:gap-3 w-full sm:w-auto"
            >
              Go to Dashboard
              <ArrowRight className="w-5 h-5" />
            </Link>
          ) : (
            <Link 
              href="/auth" 
              className="px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-base transition-all shadow-xl shadow-indigo-600/30 hover:shadow-indigo-600/50 flex items-center justify-center gap-2 hover:gap-3 w-full sm:w-auto"
            >
              Start Creating Free
              <ArrowRight className="w-5 h-5" />
            </Link>
          )}
          
          <Link 
            href="/editor" 
            className="px-8 py-4 glass-card hover:bg-zinc-800/80 text-zinc-200 hover:text-white rounded-xl font-semibold text-base transition-all border border-zinc-800 hover:border-zinc-700 flex items-center justify-center gap-2 w-full sm:w-auto shadow-md"
          >
            <Wand2 className="w-5 h-5 text-indigo-400" />
            Try Live Editor as Guest
          </Link>
        </div>

        {/* Interactive Diagram Canvas Preview Mockup Card */}
        <div className="w-full max-w-5xl glass-panel rounded-2xl border border-zinc-800 p-4 shadow-2xl overflow-hidden relative group mb-24">
          <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3 mb-4 px-2">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-red-500/80" />
              <div className="w-3 h-3 rounded-full bg-amber-500/80" />
              <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
              <span className="text-xs font-medium text-zinc-400 ml-2">ecommerce_architecture.json</span>
            </div>
            <div className="text-xs bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 px-2.5 py-1 rounded-full font-semibold">
              Live Flow Canvas Preview
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 text-left">
            <div className="p-4 rounded-xl glass-card border border-sky-500/30 bg-sky-500/5">
              <div className="text-xs font-semibold text-sky-400 mb-1 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5" /> Client Browser
              </div>
              <div className="text-sm font-bold text-white">Next.js App Router</div>
            </div>

            <div className="p-4 rounded-xl glass-card border border-indigo-500/30 bg-indigo-500/5">
              <div className="text-xs font-semibold text-indigo-400 mb-1 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5" /> API Gateway
              </div>
              <div className="text-sm font-bold text-white">Node.js Express Server</div>
            </div>

            <div className="p-4 rounded-xl glass-card border border-emerald-500/30 bg-emerald-500/5">
              <div className="text-xs font-semibold text-emerald-400 mb-1 flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5" /> Database Cluster
              </div>
              <div className="text-sm font-bold text-white">MongoDB Atlas Cloud</div>
            </div>

            <div className="p-4 rounded-xl glass-card border border-purple-500/30 bg-purple-500/5">
              <div className="text-xs font-semibold text-purple-400 mb-1 flex items-center gap-1.5">
                <Cloud className="w-3.5 h-3.5" /> Storage CDN
              </div>
              <div className="text-sm font-bold text-white">AWS CloudFront & S3</div>
            </div>
          </div>
        </div>
        
        {/* Features Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl w-full text-left">
          <div className="p-8 rounded-2xl glass-card border border-zinc-800/80 hover:border-indigo-500/30 transition-all group">
            <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <Wand2 className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold mb-3 text-white">Instant AI Generation</h3>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Describe your software stack in plain English. Gemini auto-positions nodes cleanly on a grid without overlaps.
            </p>
          </div>
          
          <div className="p-8 rounded-2xl glass-card border border-zinc-800/80 hover:border-purple-500/30 transition-all group">
            <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <Sliders className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold mb-3 text-white">Node CRUD & Inspector</h3>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Click any node card to edit labels, assign node categories (Server, Database, Auth), or delete individual nodes instantly.
            </p>
          </div>
          
          <div className="p-8 rounded-2xl glass-card border border-zinc-800/80 hover:border-emerald-500/30 transition-all group">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <Database className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold mb-3 text-white">MongoDB Atlas Cloud</h3>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Save your generated diagrams safely to your MongoDB Atlas cloud account and retrieve or export them as JSON anytime.
            </p>
          </div>
        </div>

      </main>
      
      {/* Footer */}
      <footer className="border-t border-zinc-800/80 py-8 text-center text-xs text-zinc-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div>© {new Date().getFullYear()} DiagramAI. Powered by Next.js & Gemini.</div>
          <div className="flex items-center gap-6">
            <span>Privacy</span>
            <span>Terms</span>
            <span>Docs</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

