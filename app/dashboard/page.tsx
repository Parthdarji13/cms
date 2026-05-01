"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/Navbar';
import AuthGuard from '@/components/AuthGuard';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { Plus, Trash2, Edit3, Loader2, Calendar } from 'lucide-react';

interface DiagramMeta {
  _id: string;
  title: string;
  updatedAt: string;
  createdAt: string;
}

export default function Dashboard() {
  const [diagrams, setDiagrams] = useState<DiagramMeta[]>([]);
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
      toast.error('Failed to load diagrams');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this diagram?')) return;

    try {
      await api.delete(`/diagrams/${id}`);
      setDiagrams(diagrams.filter(d => d._id !== id));
      toast.success('Diagram deleted');
    } catch (error) {
      toast.error('Failed to delete diagram');
    }
  };

  return (
    <AuthGuard>
      <div className="min-h-screen bg-zinc-950 text-zinc-50 flex flex-col">
        <Navbar />
        
        <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Your Diagrams</h1>
              <p className="text-zinc-400 mt-1">Manage and edit your saved architecture diagrams.</p>
            </div>
            
            <button
              onClick={() => router.push('/editor')}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2 flex-shrink-0"
            >
              <Plus className="w-5 h-5" />
              New Diagram
            </button>
          </div>

          {loading ? (
            <div className="flex justify-center items-center py-24">
              <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
            </div>
          ) : diagrams.length === 0 ? (
            <div className="text-center py-24 bg-zinc-900/50 rounded-2xl border border-zinc-800/50 border-dashed">
              <div className="w-16 h-16 bg-zinc-800 rounded-full flex items-center justify-center mx-auto mb-4">
                <Edit3 className="w-8 h-8 text-zinc-500" />
              </div>
              <h3 className="text-xl font-medium mb-2">No diagrams yet</h3>
              <p className="text-zinc-400 max-w-md mx-auto mb-6">
                You haven't created any diagrams yet. Click the button below to generate your first diagram with AI.
              </p>
              <button
                onClick={() => router.push('/editor')}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-lg font-medium transition-colors inline-flex items-center gap-2"
              >
                <Plus className="w-5 h-5" />
                Generate Diagram
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {diagrams.map((diagram) => (
                <div 
                  key={diagram._id}
                  onClick={() => router.push(`/editor?id=${diagram._id}`)}
                  className="bg-zinc-900 border border-zinc-800 hover:border-indigo-500/50 rounded-xl p-6 cursor-pointer transition-all group hover:shadow-lg hover:shadow-indigo-900/10"
                >
                  <div className="flex justify-between items-start mb-4">
                    <h3 className="font-semibold text-lg line-clamp-2 text-zinc-100 group-hover:text-indigo-400 transition-colors">
                      {diagram.title || 'Untitled Diagram'}
                    </h3>
                    <button 
                      onClick={(e) => handleDelete(diagram._id, e)}
                      className="text-zinc-500 hover:text-red-400 p-2 -mr-2 -mt-2 opacity-0 group-hover:opacity-100 transition-all rounded-md hover:bg-zinc-800"
                      title="Delete diagram"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  
                  <div className="flex items-center gap-2 text-sm text-zinc-500 mt-8">
                    <Calendar className="w-4 h-4" />
                    <span>Updated {new Date(diagram.updatedAt).toLocaleDateString()}</span>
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
