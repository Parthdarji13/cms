"use client";

import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { ArrowRight, Sparkles, Database, CodeSquare } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export default function Home() {
  const { user } = useAuth();
  
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50 flex flex-col">
      <Navbar />
      
      <main className="flex-grow flex flex-col items-center justify-center p-8 text-center relative overflow-hidden mt-16">
        {/* Decorative background elements */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl -z-10 mix-blend-screen animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-600/20 rounded-full blur-3xl -z-10 mix-blend-screen animate-pulse delay-1000" />
        
        <div className="max-w-4xl mx-auto space-y-8 z-10 pt-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 text-indigo-300 backdrop-blur-sm text-sm font-medium mb-4">
            <Sparkles className="w-4 h-4" />
            <span>Powered by Gemini AI</span>
          </div>
          
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight pb-2">
            Generate Diagrams with <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">Pure Imagination</span>
          </h1>
          
          <p className="text-lg md:text-xl text-zinc-400 max-w-2xl mx-auto leading-relaxed">
            Turn your text prompts into beautiful, interactive system architecture and flowchart diagrams instantly. Export to JSON, edit on a canvas, or save to your account.
          </p>
          
          <div className="pt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            {user ? (
              <Link href="/dashboard" className="px-8 py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold text-lg transition-all shadow-lg shadow-indigo-900/30 flex items-center gap-2 hover:gap-4 w-full sm:w-auto justify-center">
                Go to Dashboard
                <ArrowRight className="w-5 h-5" />
              </Link>
            ) : (
              <Link href="/auth" className="px-8 py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold text-lg transition-all shadow-lg shadow-indigo-900/30 flex items-center gap-2 hover:gap-4 w-full sm:w-auto justify-center">
                Get Started Free
                <ArrowRight className="w-5 h-5" />
              </Link>
            )}
            
            <Link href="/editor" className="px-8 py-4 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg font-bold text-lg transition-all border border-zinc-700/50 flex items-center gap-2 w-full sm:w-auto justify-center">
              Try as Guest
            </Link>
          </div>
        </div>
        
        {/* Features Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-32 max-w-5xl w-full z-10">
          <div className="p-6 rounded-2xl bg-zinc-900/50 border border-zinc-800/50 backdrop-blur-sm">
            <div className="w-12 h-12 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center mb-4">
              <Sparkles className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold mb-2">AI Generation</h3>
            <p className="text-zinc-400">Describe your system using natural language, and let Gemini construct the nodes and connections automatically.</p>
          </div>
          
          <div className="p-6 rounded-2xl bg-zinc-900/50 border border-zinc-800/50 backdrop-blur-sm">
            <div className="w-12 h-12 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center mb-4">
              <CodeSquare className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold mb-2">Interactive Canvas</h3>
            <p className="text-zinc-400">Drag, drop, and edit your AI-generated diagram on an infinite React Flow canvas.</p>
          </div>
          
          <div className="p-6 rounded-2xl bg-zinc-900/50 border border-zinc-800/50 backdrop-blur-sm">
            <div className="w-12 h-12 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center mb-4">
              <Database className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-bold mb-2">Persistent Storage</h3>
            <p className="text-zinc-400">Create an account to save your generated diagrams securely to MongoDB and access them anywhere.</p>
          </div>
        </div>
      </main>
    </div>
  );
}
