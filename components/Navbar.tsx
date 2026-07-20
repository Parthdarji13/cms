"use client";

import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { Sparkles, LogOut, User as UserIcon, LayoutGrid, Wand2, Compass } from 'lucide-react';

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <nav className="border-b border-zinc-800/80 bg-zinc-950/70 backdrop-blur-xl sticky top-0 z-50 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          
          {/* Brand Logo */}
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-indigo-400 p-0.5 shadow-lg shadow-indigo-500/20 group-hover:scale-105 transition-transform duration-200">
                <div className="w-full h-full bg-zinc-950 rounded-[10px] flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-indigo-400 group-hover:text-indigo-300 transition-colors" />
                </div>
              </div>
              <span className="font-extrabold text-xl tracking-tight text-white group-hover:text-indigo-200 transition">
                Diagram<span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-400 to-indigo-300">AI</span>
              </span>
            </Link>
          </div>

          {/* Navigation Items */}
          <div className="flex items-center gap-4">
            <Link 
              href="/editor" 
              className="text-zinc-300 hover:text-white px-3 py-1.5 text-xs font-semibold rounded-lg hover:bg-zinc-800/60 transition flex items-center gap-1.5"
            >
              <Wand2 className="w-3.5 h-3.5 text-indigo-400" />
              Editor
            </Link>

            {user ? (
              <>
                <Link 
                  href="/dashboard" 
                  className="text-zinc-300 hover:text-white px-3 py-1.5 text-xs font-semibold rounded-lg hover:bg-zinc-800/60 transition flex items-center gap-1.5"
                >
                  <LayoutGrid className="w-3.5 h-3.5 text-purple-400" />
                  Dashboard
                </Link>
                
                <div className="h-4 w-px bg-zinc-800"></div>
                
                <div className="flex items-center gap-2 bg-zinc-900/80 px-3 py-1.5 rounded-full border border-zinc-800 text-zinc-300 text-xs font-medium">
                  <div className="w-5 h-5 rounded-full bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-300">
                    <UserIcon className="w-3 h-3" />
                  </div>
                  <span className="max-w-[120px] truncate">{user.name || 'Account'}</span>
                </div>

                <button
                  onClick={logout}
                  className="p-2 text-zinc-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link 
                  href="/auth" 
                  className="text-zinc-300 hover:text-white px-3 py-1.5 text-xs font-semibold transition"
                >
                  Sign in
                </Link>
                <Link 
                  href="/auth" 
                  className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-1.5 rounded-lg text-xs font-bold transition shadow-lg shadow-indigo-600/20 hover:shadow-indigo-600/30"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
