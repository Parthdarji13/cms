"use client";

import React, { useState, useCallback, useRef, useEffect, Suspense, useMemo } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import Navbar from '@/components/Navbar';
import CustomNodeComponent, { CustomNodeData } from '@/components/CustomNode';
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
  Node
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { 
  Send, 
  Loader2, 
  Save, 
  Download, 
  Wand2, 
  Plus, 
  Trash2, 
  Sliders, 
  X, 
  Sparkles,
  Layers,
  HelpCircle,
  Database,
  Server,
  User,
  Cloud,
  ShieldCheck
} from 'lucide-react';

const initialNodesRaw: Node[] = [
  { id: '1', type: 'customNode', position: { x: 250, y: 150 }, data: { label: 'Start by typing a prompt below 👋', category: 'default' } }
];

function EditorContent() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodesRaw);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [title, setTitle] = useState('Untitled Diagram');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const searchParams = useSearchParams();
  const diagramId = searchParams.get('id');
  const router = useRouter();
  const { user } = useAuth();
  
  const reactFlowWrapper = useRef<HTMLDivElement>(null);

  const nodeTypes = useMemo(() => ({
    customNode: CustomNodeComponent,
    default: CustomNodeComponent
  }), []);

  // Single node deletion handler
  const handleDeleteNode = useCallback((nodeId: string) => {
    setNodes((nds) => nds.filter((n) => n.id !== nodeId));
    setEdges((eds) => eds.filter((e) => e.source !== nodeId && e.target !== nodeId));
    setSelectedNodeId((prev) => (prev === nodeId ? null : prev));
    toast('Node removed', { icon: '🗑️' });
  }, [setNodes, setEdges]);

  // Attach delete callback to nodes
  const attachNodeCallbacks = useCallback((nodeList: Node[]) => {
    return nodeList.map((n) => ({
      ...n,
      type: 'customNode',
      data: {
        ...n.data,
        onDeleteNode: handleDeleteNode
      }
    }));
  }, [handleDeleteNode]);

  // Attach callback on mount or node updates
  useEffect(() => {
    setNodes((nds) => nds.map(n => ({
      ...n,
      type: 'customNode',
      data: {
        ...n.data,
        onDeleteNode: handleDeleteNode
      }
    })));
  }, [handleDeleteNode, setNodes]);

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
      const guestData = localStorage.getItem('guest_diagram');
      if (guestData && !user) {
        try {
          const parsed = JSON.parse(guestData);
          if (parsed.nodes) setNodes(attachNodeCallbacks(parsed.nodes));
          if (parsed.edges) setEdges(parsed.edges);
          if (parsed.title) setTitle(parsed.title);
        } catch (e) {
          console.error("Failed to parse guest diagram");
        }
      }
    }
  }, [diagramId, user, router, attachNodeCallbacks, setNodes, setEdges]);

  const fetchDiagram = async (id: string) => {
    try {
      const response = await api.get(`/diagrams/${id}`);
      setTitle(response.data.title);
      setNodes(attachNodeCallbacks(response.data.diagramJSON.nodes || []));
      setEdges(response.data.diagramJSON.edges || []);
    } catch (error) {
      toast.error('Failed to load diagram');
    }
  };

  const onConnect = useCallback(
    (params: Edge | Connection) => setEdges((eds) => addEdge(params, eds)),
    [setEdges]
  );

  const handleNodeClick = (_: React.MouseEvent, node: Node) => {
    setSelectedNodeId(node.id);
  };

  const handlePaneClick = () => {
    setSelectedNodeId(null);
  };

  const handleGenerate = async (e?: React.FormEvent, customPrompt?: string) => {
    if (e) e.preventDefault();
    const activePrompt = customPrompt || prompt;
    if (!activePrompt.trim()) return;

    setIsGenerating(true);
    let generationToast = toast.loading('AI is crafting your visual architecture...');
    
    try {
      const response = await api.post('/diagrams/generate-diagram', { prompt: activePrompt });
      
      let newNodes = response.data.nodes || [];
      const newEdges = response.data.edges || [];
      
      if (newNodes.length === 0) {
        throw new Error("No nodes generated");
      }

      const enhancedNodes = attachNodeCallbacks(newNodes);
      setNodes(enhancedNodes);
      setEdges(newEdges);
      
      if (!user) {
        localStorage.setItem('guest_diagram', JSON.stringify({
          title,
          nodes: enhancedNodes,
          edges: newEdges
        }));
      }

      toast.success('Diagram generated successfully!', { id: generationToast });
      if (!customPrompt) setPrompt('');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to generate diagram from AI', { id: generationToast });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSave = async () => {
    if (!user) {
      toast('Please log in to save diagrams to your MongoDB account.', {
        icon: '🔒',
        duration: 4000
      });
      localStorage.setItem('guest_diagram', JSON.stringify({ title, nodes, edges }));
      router.push('/auth');
      return;
    }

    setIsSaving(true);
    const diagramJSON = { nodes, edges };

    try {
      if (diagramId) {
        await api.put(`/diagrams/${diagramId}`, { title, diagramJSON });
        toast.success('Diagram updated in Cloud!');
      } else {
        const response = await api.post('/diagrams', { title, diagramJSON });
        toast.success('Diagram saved to Cloud!');
        router.push(`/editor?id=${response.data._id}`);
      }
    } catch (error) {
      toast.error('Failed to save diagram');
    } finally {
      setIsSaving(false);
    }
  };

  // Node editing handlers
  const selectedNode = useMemo(() => nodes.find(n => n.id === selectedNodeId), [nodes, selectedNodeId]);

  const updateSelectedNodeLabel = (newLabel: string) => {
    if (!selectedNodeId) return;
    setNodes((nds) => nds.map((n) => {
      if (n.id === selectedNodeId) {
        return {
          ...n,
          data: { ...n.data, label: newLabel }
        };
      }
      return n;
    }));
  };

  const updateSelectedNodeCategory = (category: string) => {
    if (!selectedNodeId) return;
    setNodes((nds) => nds.map((n) => {
      if (n.id === selectedNodeId) {
        return {
          ...n,
          data: { ...n.data, category }
        };
      }
      return n;
    }));
  };

  const addNewNode = () => {
    const newNodeId = `node-${Date.now()}`;
    const newNode: Node = {
      id: newNodeId,
      type: 'customNode',
      position: { x: Math.random() * 250 + 100, y: Math.random() * 250 + 100 },
      data: { 
        label: 'New Component',
        category: 'server',
        onDeleteNode: handleDeleteNode
      }
    };
    setNodes((nds) => [...nds, newNode]);
    setSelectedNodeId(newNodeId);
    toast.success('New node added!');
  };

  const handleExportJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify({ title, nodes, edges }, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `${title.toLowerCase().replace(/\s+/g, '_')}_diagram.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    toast.success('Diagram exported as JSON!');
  };

  const handleClearCanvas = () => {
    if (nodes.length === 0 && edges.length === 0) return;
    setNodes([]);
    setEdges([]);
    setSelectedNodeId(null);
    toast('Canvas cleared', { icon: '🧹' });
  };

  const proOptions = { hideAttribution: true };

  return (
    <div className="flex flex-col h-screen bg-zinc-950 text-zinc-50 overflow-hidden select-none">
      <Navbar />
      
      {/* Top Toolbar */}
      <div className="h-14 border-b border-zinc-800/80 bg-zinc-900/60 backdrop-blur-md flex items-center justify-between px-4 z-20 shrink-0 shadow-lg">
        <div className="flex items-center gap-3 flex-1">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="bg-zinc-950/50 border border-zinc-800 hover:border-zinc-700 focus:border-indigo-500 text-base font-semibold focus:outline-none rounded-lg px-3 py-1.5 w-1/3 min-w-[200px] text-zinc-100 transition"
            placeholder="Diagram Title"
          />
          <span className="text-xs px-2.5 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 hidden md:inline-flex items-center gap-1.5 font-medium">
            <Layers className="w-3.5 h-3.5" />
            {nodes.length} {nodes.length === 1 ? 'Node' : 'Nodes'}
          </span>
        </div>
        
        <div className="flex items-center gap-2">
          {!user && (
            <span className="text-xs bg-zinc-800/80 text-zinc-400 px-3 py-1.5 rounded-lg border border-zinc-700/50 hidden sm:inline-block">
              Guest Mode
            </span>
          )}
          
          <button
            onClick={addNewNode}
            className="px-3 py-1.5 border border-zinc-700/80 bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-all text-xs font-semibold flex items-center gap-1.5 text-zinc-200 hover:text-white shadow-sm"
            title="Add custom node"
          >
            <Plus className="w-4 h-4 text-indigo-400" />
            Add Node
          </button>
          
          <button
            onClick={handleExportJSON}
            className="p-2 border border-zinc-700/80 bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-all text-zinc-300 hover:text-white shadow-sm"
            title="Export JSON"
          >
            <Download className="w-4 h-4" />
          </button>

          <button
            onClick={handleClearCanvas}
            className="p-2 border border-zinc-700/80 bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-all text-zinc-400 hover:text-red-400 shadow-sm"
            title="Clear Canvas"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white px-4 py-1.5 rounded-lg text-xs font-bold transition-all shadow-md shadow-indigo-900/30 flex items-center gap-2"
          >
            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Cloud
          </button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden relative">
        {/* Main React Flow Canvas */}
        <div className="flex-1 w-full h-full relative" ref={reactFlowWrapper}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={handleNodeClick}
            onPaneClick={handlePaneClick}
            colorMode="dark"
            fitView
            proOptions={proOptions}
            minZoom={0.1}
            nodesConnectable={true}
            nodesDraggable={true}
            elementsSelectable={true}
          >
            <Background color="#27272a" gap={20} size={1.5} />
            <Controls className="!bg-zinc-900/90 !border-zinc-800 !text-white !fill-white" />
            
            {/* Floating AI Generation Bar */}
            <Panel position="bottom-center" className="w-full max-w-2xl px-4 pointer-events-none mb-6">
              <div className="flex flex-col gap-2">
                {/* Prompt Presets Chips */}
                <div className="flex items-center gap-2 justify-center pointer-events-auto overflow-x-auto py-1">
                  <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider hidden sm:inline-block">Presets:</span>
                  <button
                    type="button"
                    onClick={() => handleGenerate(undefined, 'Ecommerce App with Next.js, Express API, Redis Cache & MongoDB')}
                    className="text-xs bg-zinc-900/80 hover:bg-indigo-600/30 border border-zinc-800 hover:border-indigo-500/50 text-zinc-300 hover:text-indigo-200 px-3 py-1 rounded-full backdrop-blur-md transition-all shadow-sm shrink-0"
                  >
                    🛍️ E-Commerce Flow
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGenerate(undefined, 'Microservices architecture with API Gateway, Auth Service, Database, & Message Queue')}
                    className="text-xs bg-zinc-900/80 hover:bg-indigo-600/30 border border-zinc-800 hover:border-indigo-500/50 text-zinc-300 hover:text-indigo-200 px-3 py-1 rounded-full backdrop-blur-md transition-all shadow-sm shrink-0"
                  >
                    ⚡ Microservices
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGenerate(undefined, 'OAuth 2.0 Auth flow with User Browser, Auth Server, JWT Token & Resource API')}
                    className="text-xs bg-zinc-900/80 hover:bg-indigo-600/30 border border-zinc-800 hover:border-indigo-500/50 text-zinc-300 hover:text-indigo-200 px-3 py-1 rounded-full backdrop-blur-md transition-all shadow-sm shrink-0"
                  >
                    🔑 Auth & JWT
                  </button>
                </div>

                {/* Main Prompt Bar */}
                <form 
                  onSubmit={(e) => handleGenerate(e)} 
                  className="glass-panel border border-zinc-700/80 shadow-2xl p-2 rounded-2xl flex items-center gap-2 pointer-events-auto transition-all focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-500"
                >
                  <div className="p-2 text-indigo-400 bg-indigo-500/10 rounded-xl">
                    <Wand2 className="w-5 h-5" />
                  </div>
                  <input
                    type="text"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="Describe your system (e.g. AWS serverless pipeline with S3, Lambda, and DynamoDB)..."
                    className="flex-1 bg-transparent border-none focus:outline-none text-sm px-2 text-white placeholder-zinc-500 font-medium"
                    disabled={isGenerating}
                  />
                  <button
                    type="submit"
                    disabled={isGenerating || !prompt.trim()}
                    className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white px-4 py-2.5 rounded-xl transition-all font-semibold text-xs flex items-center justify-center gap-1.5 shrink-0 shadow-lg shadow-indigo-600/20"
                  >
                    {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Generate AI <Send className="w-3.5 h-3.5" /></>}
                  </button>
                </form>
              </div>
            </Panel>
          </ReactFlow>

          {/* Right Inspector Panel for Selected Node CRUD */}
          {selectedNode && (
            <div className="absolute right-4 top-4 bottom-24 w-80 glass-panel rounded-2xl border border-zinc-800 p-5 z-20 shadow-2xl flex flex-col justify-between animate-in fade-in slide-in-from-right-4 duration-200">
              <div className="space-y-5">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                  <div className="flex items-center gap-2 text-indigo-400 font-semibold text-sm">
                    <Sliders className="w-4 h-4" />
                    <span>Node Inspector</span>
                  </div>
                  <button 
                    onClick={() => setSelectedNodeId(null)}
                    className="p-1 text-zinc-400 hover:text-white rounded-md hover:bg-zinc-800 transition"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Node Label Edit */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                    Component Label
                  </label>
                  <textarea
                    rows={3}
                    value={(selectedNode.data as unknown as CustomNodeData)?.label || ''}
                    onChange={(e) => updateSelectedNodeLabel(e.target.value)}
                    className="w-full bg-zinc-950/70 border border-zinc-800 focus:border-indigo-500 rounded-xl p-3 text-sm text-zinc-100 outline-none transition font-medium resize-none"
                    placeholder="Enter node title..."
                  />
                </div>

                {/* Category Selector */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-2">
                    Category Style
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'client', label: 'Client', icon: User, color: 'text-sky-400' },
                      { id: 'server', label: 'Server API', icon: Server, color: 'text-indigo-400' },
                      { id: 'database', label: 'Database', icon: Database, color: 'text-emerald-400' },
                      { id: 'cloud', label: 'Cloud Svc', icon: Cloud, color: 'text-purple-400' },
                      { id: 'auth', label: 'Security', icon: ShieldCheck, color: 'text-amber-400' },
                      { id: 'default', label: 'Generic', icon: Sparkles, color: 'text-zinc-400' },
                    ].map((cat) => {
                      const CatIcon = cat.icon;
                      const isSelected = (selectedNode.data as unknown as CustomNodeData)?.category === cat.id;
                      return (
                        <button
                          key={cat.id}
                          onClick={() => updateSelectedNodeCategory(cat.id)}
                          className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs font-semibold transition-all ${
                            isSelected 
                              ? 'bg-indigo-600/20 border-indigo-500 text-white shadow-sm' 
                              : 'bg-zinc-900/50 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                          }`}
                        >
                          <CatIcon className={`w-3.5 h-3.5 ${cat.color}`} />
                          <span>{cat.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Single Node Deletion Button */}
              <div className="pt-4 border-t border-zinc-800/80">
                <button
                  onClick={() => handleDeleteNode(selectedNode.id)}
                  className="w-full bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 font-semibold py-2.5 rounded-xl text-xs transition-all flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete This Node
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Editor() {
  return (
    <ReactFlowProvider>
      <Suspense fallback={
        <div className="flex h-screen bg-zinc-950 items-center justify-center text-zinc-400">
          <Loader2 className="w-6 h-6 animate-spin text-indigo-500 mr-2" />
          Loading Canvas...
        </div>
      }>
        <EditorContent />
      </Suspense>
    </ReactFlowProvider>
  );
}

