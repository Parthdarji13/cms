"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import AuthGuard from '@/components/AuthGuard';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { 
  Plus, 
  Trash2, 
  Edit3, 
  Loader2, 
  Calendar, 
  Search, 
  Sparkles, 
  Cloud, 
  ArrowRight,
  ExternalLink,
  Layers
} from 'lucide-react';

interface DiagramMeta {
  _id: string;
  title: string;
  updatedAt: string;
  createdAt: string;
}

export default function Dashboard() {
  const [diagrams, setDiagrams] = useState<DiagramMeta[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    fetchDiagrams();
  }, []);

  const fetchDiagrams = async () => {
    try {
      const response = await api.get('/diagrams');
      setDiagrams(response.data);
    } catch (error) {
      toast.error('Failed to load diagrams from Cloud');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this diagram from your MongoDB Cloud?')) return;

    try {
      await api.delete(`/diagrams/${id}`);
      setDiagrams(diagrams.filter(d => d._id !== id));
      toast.success('Diagram deleted');
    } catch (error) {
      toast.error('Failed to delete diagram');
    }
  };

  const filteredDiagrams = diagrams.filter(d => 
    d.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <AuthGuard>
      <div className="min-h-screen bg-zinc-950 text-zinc-50 flex flex-col relative overflow-hidden">
        <Navbar />
        
        {/* Background glow */}
        <div className="absolute top-1/4 right-1/4 w-[600px] h-[350px] bg-indigo-600/10 rounded-full blur-[140px] pointer-events-none -z-10" />

        <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 z-10">
          
          {/* Header & Title */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs font-semibold uppercase tracking-wider mb-2">
                <Cloud className="w-3.5 h-3.5" /> MongoDB Atlas Synced
              </div>
              <h1 className="text-3xl font-extrabold tracking-tight text-white">Your Diagram Workspace</h1>
              <p className="text-zinc-400 text-sm mt-1">Manage, edit, and export your cloud-saved architecture diagrams.</p>
            </div>
            
            <button
              onClick={() => router.push('/editor')}
              className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl font-bold text-xs transition-all shadow-lg shadow-indigo-600/25 flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              New AI Diagram
            </button>
          </div>

          {/* Search Filter Bar */}
          <div className="mb-8 max-w-md">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search diagrams by title..."
                className="w-full bg-zinc-900/80 border border-zinc-800 focus:border-indigo-500 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white placeholder-zinc-500 outline-none transition font-medium"
              />
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center items-center py-28">
              <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
            </div>
          ) : filteredDiagrams.length === 0 ? (
            <div className="text-center py-24 glass-panel rounded-3xl border border-zinc-800 border-dashed max-w-xl mx-auto">
              <div className="w-16 h-16 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl flex items-center justify-center mx-auto mb-4 text-indigo-400">
                <Sparkles className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold mb-2 text-white">
                {searchQuery ? 'No matching diagrams found' : 'No diagrams created yet'}
              </h3>
              <p className="text-zinc-400 text-sm max-w-md mx-auto mb-6">
                {searchQuery ? 'Try searching with a different keyword.' : 'Type your system requirements and let Gemini generate your first diagram.'}
              </p>
              <button
                onClick={() => router.push('/editor')}
                className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-3 rounded-xl font-bold text-xs transition-all inline-flex items-center gap-2 shadow-lg shadow-indigo-600/20"
              >
                <Plus className="w-4 h-4" />
                Generate Diagram with AI
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredDiagrams.map((diagram) => (
                <div 
                  key={diagram._id}
                  onClick={() => router.push(`/editor?id=${diagram._id}`)}
                  className="glass-card border border-zinc-800/80 hover:border-indigo-500/50 rounded-2xl p-6 cursor-pointer transition-all group hover:shadow-2xl hover:shadow-indigo-500/10 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex items-center gap-2">
                        <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                          <Layers className="w-4 h-4" />
                        </div>
                      </div>
                      
                      <button 
                        onClick={(e) => handleDelete(diagram._id, e)}
                        className="text-zinc-500 hover:text-red-400 p-1.5 opacity-0 group-hover:opacity-100 transition-all rounded-lg hover:bg-red-500/10"
                        title="Delete diagram"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <h3 className="font-bold text-base text-zinc-100 group-hover:text-indigo-300 transition-colors line-clamp-2 mb-2">
                      {diagram.title || 'Untitled Diagram'}
                    </h3>
                  </div>

                  <div className="flex items-center justify-between pt-6 border-t border-zinc-800/60 mt-4 text-xs text-zinc-500">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{new Date(diagram.updatedAt).toLocaleDateString()}</span>
                    </div>
                    
                    <span className="text-indigo-400 font-semibold group-hover:translate-x-1 transition-transform inline-flex items-center gap-1">
                      Open <ExternalLink className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </AuthGuard>
  );
}

