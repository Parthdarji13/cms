"use client";

import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { LayoutTemplate, LogOut, User as UserIcon } from 'lucide-react';

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <nav className="border-b border-zinc-800 bg-zinc-950/50 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <div className="flex items-center">
            <Link href="/" className="flex items-center gap-2 text-indigo-400 hover:text-indigo-300 transition">
              <LayoutTemplate className="w-6 h-6" />
              <span className="font-bold text-xl tracking-tight text-white">AI Diagrams</span>
            </Link>
          </div>
          
          <div className="flex items-center gap-4">
            {user ? (
              <>
                <Link href="/dashboard" className="text-zinc-300 hover:text-white text-sm font-medium transition">
                  Dashboard
                </Link>
                <div className="h-4 w-px bg-zinc-700"></div>
                <div className="flex items-center gap-2 text-zinc-400">
                  <UserIcon className="w-4 h-4" />
                  <span className="text-sm font-medium">{user.name || 'User'}</span>
                </div>
                <button
                  onClick={logout}
                  className="flex items-center gap-2 text-zinc-400 hover:text-red-400 transition ml-2"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <div className="flex gap-3">
                <Link href="/auth" className="text-zinc-300 hover:text-white px-3 py-2 text-sm font-medium transition">
                  Log in
                </Link>
                <Link href="/auth" className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-md text-sm font-medium transition shadow-lg shadow-indigo-900/20">
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
