"use client";

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import Navbar from '@/components/Navbar';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { 
  ReactFlow, 
  Controls, 
  Background, 
  useNodesState, 
  useEdgesState, 
  addEdge, 
  Connection, 
  Edge, 
  Panel,
  ReactFlowProvider,
  NodeChange,
  EdgeChange,
  applyNodeChanges,
  applyEdgeChanges,
  Node
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Send, Loader2, Save, Download, Wand2, Plus, MousePointer2 } from 'lucide-react';

const initialNodes: Node[] = [
  { id: '1', position: { x: 250, y: 150 }, data: { label: 'Start by entering a prompt 👋' } }
];

function EditorContent() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [title, setTitle] = useState('Untitled Diagram');
  
  const searchParams = useSearchParams();
  const diagramId = searchParams.get('id');
  const router = useRouter();
  const { user } = useAuth();
  
  const reactFlowWrapper = useRef<HTMLDivElement>(null);

  // Load existing diagram if ID is present
  useEffect(() => {
    if (diagramId) {
      if (!user) {
        toast.error('You must be logged in to view saved diagrams.');
        router.push('/auth');
        return;
      }
      fetchDiagram(diagramId);
    } else {
        // Handle Guest Mode recovery from local storage if applicable
        const guestData = localStorage.getItem('guest_diagram');
        if (guestData && !user) {
            try {
                const parsed = JSON.parse(guestData);
                setNodes(parsed.nodes || []);
                setEdges(parsed.edges || []);
                setTitle(parsed.title || 'Guest Diagram');
            } catch (e) {
                console.error("Failed to parse guest diagram");
            }
        }
    }
  }, [diagramId, user, router]);

  const fetchDiagram = async (id: string) => {
    try {
      const response = await api.get(`/diagrams/${id}`);
      setTitle(response.data.title);
      setNodes(response.data.diagramJSON.nodes || []);
      setEdges(response.data.diagramJSON.edges || []);
    } catch (error) {
      toast.error('Failed to load diagram');
    }
  };

  const onConnect = useCallback(
    (params: Edge | Connection) => setEdges((eds) => addEdge(params, eds)),
    [setEdges]
  );

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;

    setIsGenerating(true);
    let generationToast = toast.loading('AI is generating your diagram...');
    
    try {
      const response = await api.post('/diagrams/generate-diagram', { prompt });
      
      let newNodes = response.data.nodes || [];
      const newEdges = response.data.edges || [];
      
      // Basic validation
      if (newNodes.length === 0) {
        throw new Error("No nodes generated");
      }

      setNodes(newNodes);
      setEdges(newEdges);
      
      // Auto save for guests
      if (!user) {
          localStorage.setItem('guest_diagram', JSON.stringify({
              title,
              nodes: newNodes,
              edges: newEdges
          }));
      }

      toast.success('Diagram generated successfully!', { id: generationToast });
      setPrompt('');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to generate diagram', { id: generationToast });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSave = async () => {
    if (!user) {
      toast('Please log in to save diagrams permanently to your account.', {
        icon: '🔒',
        duration: 4000
      });
      // Save locally as fallback for guests
      localStorage.setItem('guest_diagram', JSON.stringify({ title, nodes, edges }));
      router.push('/auth');
      return;
    }

    setIsSaving(true);
    const diagramJSON = { nodes, edges };

    try {
      if (diagramId) {
        await api.put(`/diagrams/${diagramId}`, { title, diagramJSON });
        toast.success('Diagram updated!');
      } else {
        const response = await api.post('/diagrams', { title, diagramJSON });
        toast.success('Diagram saved!');
        // Update URL to include the new ID
        router.push(`/editor?id=${response.data._id}`);
      }
    } catch (error) {
      toast.error('Failed to save diagram');
    } finally {
      setIsSaving(false);
    }
  };

  // Support changing node labels
  const handleNodeLabelChange = (id: string, newLabel: string) => {
      setNodes((nds) => nds.map(n => {
          if (n.id === id) {
              return { ...n, data: { ...n.data, label: newLabel }};
          }
          return n;
      }));
  };

  const addNewNode = () => {
      const newNode: Node = {
          id: `node-${Date.now()}`,
          position: { x: Math.random() * 200 + 100, y: Math.random() * 200 + 100 },
          data: { label: 'New Node' }
      };
      setNodes((nds) => [...nds, newNode]);
  };

  // Custom empty dark theme configuration for React Flow
  const proOptions = { hideAttribution: true };

  return (
    <div className="flex flex-col h-screen bg-zinc-950 text-zinc-50 overflow-hidden">
      <Navbar />
      
      {/* Toolbar */}
      <div className="h-14 border-b border-zinc-800 bg-zinc-900/50 flex items-center justify-between px-4 z-10 shrink-0">
        <div className="flex items-center gap-4 flex-1">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="bg-transparent border-none text-lg font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded px-2 w-1/3 min-w-[200px]"
            placeholder="Diagram Title"
          />
        </div>
        
        <div className="flex items-center gap-2">
          {!user && (
            <span className="text-xs bg-zinc-800 text-zinc-400 px-2 py-1 rounded hidden sm:inline-block">
              Guest Mode — Edits saved locally
            </span>
          )}
          <button
            onClick={addNewNode}
            className="p-2 border border-zinc-700 bg-zinc-800 hover:bg-zinc-700 rounded-md transition-colors text-sm font-medium flex items-center gap-1"
            title="Add Node manually"
          >
            <Plus className="w-4 h-4" />
          </button>
          
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-4 py-2 rounded-md text-sm font-medium transition flex items-center gap-2"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save
          </button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden relative">
        {/* React Flow Canvas */}
        <div className="flex-1 w-full h-full" ref={reactFlowWrapper}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            colorMode="dark"
            fitView
            proOptions={proOptions}
            minZoom={0.1}
            nodesConnectable={true}
            nodesDraggable={true}
            elementsSelectable={true}
          >
            <Background color="#3f3f46" gap={16} />
            <Controls className="bg-zinc-800 text-white fill-white border-zinc-700" />
            
            {/* AI Generation Panel overlay */}
            <Panel position="bottom-center" className="w-full max-w-2xl px-4 pointer-events-none mb-4">
              <form 
                onSubmit={handleGenerate} 
                className="bg-zinc-900/90 backdrop-blur-md border border-zinc-700 shadow-2xl p-2 rounded-xl flex items-center gap-2 pointer-events-auto transition-all focus-within:border-indigo-500"
              >
                <div className="p-2 text-indigo-400 bg-indigo-500/10 rounded-lg">
                  <Wand2 className="w-5 h-5" />
                </div>
                <input
                  type="text"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="E.g. Architecture for a Next.js ecommerce site with Stripe..."
                  className="flex-1 bg-transparent border-none focus:outline-none text-sm px-2 text-white placeholder-zinc-500"
                  disabled={isGenerating}
                />
                <button
                  type="submit"
                  disabled={isGenerating || !prompt.trim()}
                  className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-zinc-800 disabled:text-zinc-500 text-white p-2 rounded-lg transition-colors flex items-center justify-center shrink-0"
                >
                  {isGenerating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                </button>
              </form>
            </Panel>
            
          </ReactFlow>
        </div>
      </div>
    </div>
  );
}

export default function Editor() {
  return (
    <ReactFlowProvider>
      <EditorContent />
    </ReactFlowProvider>
  );
}
