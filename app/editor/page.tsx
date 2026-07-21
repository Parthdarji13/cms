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
  reconnectEdge,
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
  ShieldCheck,
  ArrowRight
} from 'lucide-react';

const initialNodesRaw: Node[] = [
  { id: '1', type: 'customNode', position: { x: 250, y: 150 }, data: { label: 'Start by typing a prompt below 👋', category: 'default' } }
];

function EditorContent() {
  const [diagramsMap, setDiagramsMap] = useState<{
    architecture: { nodes: Node[]; edges: Edge[] };
    flowchart: { nodes: Node[]; edges: Edge[] };
    datapipeline: { nodes: Node[]; edges: Edge[] };
  }>({
    architecture: { nodes: initialNodesRaw, edges: [] },
    flowchart: { nodes: [], edges: [] },
    datapipeline: { nodes: [], edges: [] }
  });

  const [diagramType, setDiagramType] = useState<'architecture' | 'flowchart' | 'datapipeline'>('architecture');
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodesRaw);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [title, setTitle] = useState('Untitled Diagram');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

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

  // Single edge deletion handler
  const handleDeleteEdge = useCallback((edgeId: string) => {
    setEdges((eds) => eds.filter((e) => e.id !== edgeId));
    setSelectedEdgeId((prev) => (prev === edgeId ? null : prev));
    toast('Connection line removed', { icon: '✂️' });
  }, [setEdges]);

  // Attach delete callback to nodes
  const attachNodeCallbacks = useCallback((nodeList: Node[]) => {
    return (nodeList || []).map((n) => ({
      ...n,
      type: 'customNode',
      data: {
        ...n.data,
        onDeleteNode: handleDeleteNode
      }
    }));
  }, [handleDeleteNode]);

  // Tab switcher handler: Syncs current canvas to map and loads new diagram view
  const switchDiagramTab = (newType: 'architecture' | 'flowchart' | 'datapipeline') => {
    if (newType === diagramType) return;

    // Save current active diagram into map first
    const updatedMap = {
      ...diagramsMap,
      [diagramType]: { nodes, edges }
    };
    setDiagramsMap(updatedMap);

    // Switch active type and load target diagram
    setDiagramType(newType);
    const target = updatedMap[newType];
    if (target) {
      const newNodes = attachNodeCallbacks(target.nodes);
      setNodes(newNodes);
      setEdges(target.edges);

      localStorage.setItem('guest_diagram', JSON.stringify({
        title,
        diagramsMap: updatedMap,
        nodes: newNodes,
        edges: target.edges,
        diagramType: newType
      }));
    }
  };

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
      if (guestData) {
        try {
          const parsed = JSON.parse(guestData);
          if (parsed.diagramsMap) setDiagramsMap(parsed.diagramsMap);
          if (parsed.nodes) setNodes(attachNodeCallbacks(parsed.nodes));
          if (parsed.edges) setEdges(parsed.edges);
          if (parsed.title) setTitle(parsed.title);
          if (parsed.diagramType) setDiagramType(parsed.diagramType);
        } catch (e) {
          console.error("Failed to parse guest diagram", e);
        }
      }
    }
  }, [diagramId, user, router, attachNodeCallbacks, setNodes, setEdges]);

  const fetchDiagram = async (id: string) => {
    try {
      const response = await api.get(`/diagrams/${id}`);
      setTitle(response.data.title);
      if (response.data.diagramJSON.diagramsMap) {
        setDiagramsMap(response.data.diagramJSON.diagramsMap);
      }
      setNodes(attachNodeCallbacks(response.data.diagramJSON.nodes || []));
      setEdges(response.data.diagramJSON.edges || []);
    } catch (error) {
      toast.error('Failed to load diagram');
    }
  };

  const onConnect = useCallback(
    (params: Edge | Connection) => setEdges((eds) => addEdge({ ...params, animated: true, type: 'smoothstep' }, eds)),
    [setEdges]
  );

  const onReconnect = useCallback(
    (oldEdge: Edge, newConnection: Connection) => {
      setEdges((els) => reconnectEdge(oldEdge, newConnection, els));
      toast.success('Connection line reconnected!');
    },
    [setEdges]
  );

  const handleNodeClick = (_: React.MouseEvent, node: Node) => {
    setSelectedNodeId(node.id);
    setSelectedEdgeId(null);
  };

  const handleEdgeClick = (_: React.MouseEvent, edge: Edge) => {
    setSelectedEdgeId(edge.id);
    setSelectedNodeId(null);
  };

  const handlePaneClick = () => {
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
  };

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!prompt.trim()) return;

    setIsGenerating(true);
    let generationToast = toast.loading('AI is generating all 3 diagram views (Architecture, Flowchart & Data Pipeline)...');

    try {
      const response = await api.post('/diagrams/generate-diagram', { prompt });

      const archNodes = attachNodeCallbacks(response.data.architecture?.nodes || []);
      const archEdges = (response.data.architecture?.edges || []).map((e: any) => ({ ...e, type: 'smoothstep' }));

      const flowNodes = attachNodeCallbacks(response.data.flowchart?.nodes || []);
      const flowEdges = (response.data.flowchart?.edges || []).map((e: any) => ({ ...e, type: 'smoothstep' }));

      const pipeNodes = attachNodeCallbacks(response.data.datapipeline?.nodes || []);
      const pipeEdges = (response.data.datapipeline?.edges || []).map((e: any) => ({ ...e, type: 'smoothstep' }));

      const newMap = {
        architecture: { nodes: archNodes, edges: archEdges },
        flowchart: { nodes: flowNodes, edges: flowEdges },
        datapipeline: { nodes: pipeNodes, edges: pipeEdges }
      };

      setDiagramsMap(newMap);

      // Display current active tab diagram
      const activeDiagram = newMap[diagramType];
      setNodes(activeDiagram.nodes);
      setEdges(activeDiagram.edges);

      const generatedTitle = prompt.trim()
        ? prompt.trim().charAt(0).toUpperCase() + prompt.trim().slice(1)
        : 'Generated Diagram';
      setTitle(generatedTitle);

      // Persist to local storage so refreshing page won't lose the newly generated diagram
      localStorage.setItem('guest_diagram', JSON.stringify({
        title: generatedTitle,
        diagramsMap: newMap,
        nodes: activeDiagram.nodes,
        edges: activeDiagram.edges,
        diagramType
      }));

      toast.success('All 3 diagrams generated! Switch tabs above to view each diagram.', { id: generationToast, duration: 4500 });
      setPrompt('');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to generate diagrams from AI', { id: generationToast });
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
      localStorage.setItem('guest_diagram', JSON.stringify({ title, diagramsMap, nodes, edges, diagramType }));
      router.push('/auth');
      return;
    }

    setIsSaving(true);
    const updatedMap = {
      ...diagramsMap,
      [diagramType]: { nodes, edges }
    };
    const diagramJSON = { nodes, edges, diagramsMap: updatedMap };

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

  // Selection inspection handlers
  const selectedNode = useMemo(() => nodes.find(n => n.id === selectedNodeId), [nodes, selectedNodeId]);
  const selectedEdge = useMemo(() => edges.find(e => e.id === selectedEdgeId), [edges, selectedEdgeId]);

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

  const updateSelectedNodeDescription = (newDesc: string) => {
    if (!selectedNodeId) return;
    setNodes((nds) => nds.map((n) => {
      if (n.id === selectedNodeId) {
        return {
          ...n,
          data: { ...n.data, description: newDesc }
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

  const updateSelectedEdgeLabel = (newLabel: string) => {
    if (!selectedEdgeId) return;
    setEdges((eds) => eds.map((e) => {
      if (e.id === selectedEdgeId) {
        return {
          ...e,
          label: newLabel
        };
      }
      return e;
    }));
  };

  const updateSelectedEdgeSource = (newSourceId: string) => {
    if (!selectedEdgeId || !newSourceId) return;
    setEdges((eds) => eds.map((e) => {
      if (e.id === selectedEdgeId) {
        return {
          ...e,
          source: newSourceId
        };
      }
      return e;
    }));
    toast.success('Connection start node updated!');
  };

  const updateSelectedEdgeTarget = (newTargetId: string) => {
    if (!selectedEdgeId || !newTargetId) return;
    setEdges((eds) => eds.map((e) => {
      if (e.id === selectedEdgeId) {
        return {
          ...e,
          target: newTargetId
        };
      }
      return e;
    }));
    toast.success('Connection destination node updated!');
  };

  const toggleSelectedEdgeAnimated = () => {
    if (!selectedEdgeId) return;
    setEdges((eds) => eds.map((e) => {
      if (e.id === selectedEdgeId) {
        return {
          ...e,
          animated: !e.animated
        };
      }
      return e;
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
        description: 'Custom added node component',
        category: 'server',
        onDeleteNode: handleDeleteNode
      }
    };
    setNodes((nds) => [...nds, newNode]);
    setSelectedNodeId(newNodeId);
    setSelectedEdgeId(null);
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
    setSelectedEdgeId(null);
    localStorage.removeItem('guest_diagram');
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
            onReconnect={onReconnect}
            edgesReconnectable={true}
            onNodeClick={handleNodeClick}
            onEdgeClick={handleEdgeClick}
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

            {/* Floating AI Generation Bar & Instant Tab Switcher */}
            <Panel position="bottom-center" className="w-full max-w-2xl px-4 pointer-events-none mb-6">
              <div className="flex flex-col gap-2.5">

                {/* Diagram View Tabs */}
                <div className="flex items-center justify-center gap-2 pointer-events-auto bg-zinc-950/90 p-1.5 rounded-2xl border border-zinc-800 backdrop-blur-xl shadow-2xl">
                  <button
                    type="button"
                    onClick={() => switchDiagramTab('architecture')}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${diagramType === 'architecture'
                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30 ring-1 ring-indigo-400'
                        : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900'
                      }`}
                  >
                    <Server className="w-4 h-4 text-sky-400" /> 1. System Architecture
                  </button>
                  <button
                    type="button"
                    onClick={() => switchDiagramTab('flowchart')}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${diagramType === 'flowchart'
                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30 ring-1 ring-indigo-400'
                        : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900'
                      }`}
                  >
                    <Sparkles className="w-4 h-4 text-emerald-400" /> 2. Process Flowchart
                  </button>
                  <button
                    type="button"
                    onClick={() => switchDiagramTab('datapipeline')}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${diagramType === 'datapipeline'
                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30 ring-1 ring-indigo-400'
                        : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900'
                      }`}
                  >
                    <Database className="w-4 h-4 text-purple-400" /> 3. Data Pipeline
                  </button>
                </div>

                {/* Main Prompt Input Bar (Generates all 3 diagrams!) */}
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
                    placeholder="Enter system prompt (e.g. Hospital Management System or E-Commerce Store)..."
                    className="flex-1 bg-transparent border-none focus:outline-none text-sm px-2 text-white placeholder-zinc-500 font-medium"
                    disabled={isGenerating}
                  />
                  <button
                    type="submit"
                    disabled={isGenerating || !prompt.trim()}
                    className="bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white px-5 py-2.5 rounded-xl transition-all font-semibold text-xs flex items-center justify-center gap-2 shrink-0 shadow-lg shadow-indigo-600/20"
                  >
                    {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Generate All 3 Diagrams <Send className="w-3.5 h-3.5" /></>}
                  </button>
                </form>
              </div>
            </Panel>
          </ReactFlow>

          {/* Right Inspector Panel for Selected Node Editing */}
          {selectedNode && (
            <div className="absolute right-4 top-4 bottom-24 w-80 glass-panel rounded-2xl border border-zinc-800 p-5 z-20 shadow-2xl flex flex-col justify-between animate-in fade-in slide-in-from-right-4 duration-200 overflow-y-auto">
              <div className="space-y-4">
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

                {/* Component Title Edit */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
                    Component Title
                  </label>
                  <input
                    type="text"
                    value={(selectedNode.data as unknown as CustomNodeData)?.label || ''}
                    onChange={(e) => updateSelectedNodeLabel(e.target.value)}
                    className="w-full bg-zinc-950/70 border border-zinc-800 focus:border-indigo-500 rounded-xl p-2.5 text-sm text-zinc-100 outline-none transition font-medium"
                    placeholder="Enter node title..."
                  />
                </div>

                {/* Subtext Description Edit */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
                    Subtext Description
                  </label>
                  <textarea
                    rows={3}
                    value={(selectedNode.data as unknown as CustomNodeData)?.description || ''}
                    onChange={(e) => updateSelectedNodeDescription(e.target.value)}
                    className="w-full bg-zinc-950/70 border border-zinc-800 focus:border-indigo-500 rounded-xl p-2.5 text-xs text-zinc-300 outline-none transition font-medium resize-none leading-relaxed"
                    placeholder="Brief description of component function..."
                  />
                </div>

                {/* Category Style Selector */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
                    Category Style
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'client', label: 'Client', icon: User, color: 'text-sky-400' },
                      { id: 'server', label: 'Server API', icon: Server, color: 'text-indigo-400' },
                      { id: 'database', label: 'Database', icon: Database, color: 'text-emerald-400' },
                      { id: 'cloud', label: 'Cloud Svc', icon: Cloud, color: 'text-purple-400' },
                      { id: 'auth', label: 'Security', icon: ShieldCheck, color: 'text-amber-400' },
                      { id: 'process', label: 'Process Step', icon: Sparkles, color: 'text-teal-400' },
                      { id: 'decision', label: 'Decision', icon: HelpCircle, color: 'text-rose-400' },
                      { id: 'default', label: 'Generic', icon: Layers, color: 'text-zinc-400' },
                    ].map((cat) => {
                      const CatIcon = cat.icon;
                      const isSelected = (selectedNode.data as unknown as CustomNodeData)?.category === cat.id;
                      return (
                        <button
                          key={cat.id}
                          onClick={() => updateSelectedNodeCategory(cat.id)}
                          className={`flex items-center gap-2 p-2 rounded-xl border text-xs font-semibold transition-all ${isSelected
                              ? 'bg-indigo-600/20 border-indigo-500 text-white shadow-sm'
                              : 'bg-zinc-900/50 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                            }`}
                        >
                          <CatIcon className={`w-3.5 h-3.5 ${cat.color}`} />
                          <span className="truncate">{cat.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Single Node Deletion Button */}
              <div className="pt-4 border-t border-zinc-800/80 mt-4">
                <button
                  onClick={() => handleDeleteNode(selectedNode.id)}
                  className="w-full bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 font-semibold py-2 rounded-xl text-xs transition-all flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete Node
                </button>
              </div>
            </div>
          )}

          {/* Right Inspector Panel for Selected Edge Editing */}
          {selectedEdge && !selectedNode && (
            <div className="absolute right-4 top-4 bottom-24 w-80 glass-panel rounded-2xl border border-zinc-800 p-5 z-20 shadow-2xl flex flex-col justify-between animate-in fade-in slide-in-from-right-4 duration-200 overflow-y-auto">
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                  <div className="flex items-center gap-2 text-indigo-400 font-semibold text-sm">
                    <Sliders className="w-4 h-4" />
                    <span>Connection Line Inspector</span>
                  </div>
                  <button
                    onClick={() => setSelectedEdgeId(null)}
                    className="p-1 text-zinc-400 hover:text-white rounded-md hover:bg-zinc-800 transition"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Connection Label Edit */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
                    Connection Text / Action Label
                  </label>
                  <input
                    type="text"
                    value={(selectedEdge.label as string) || ''}
                    onChange={(e) => updateSelectedEdgeLabel(e.target.value)}
                    className="w-full bg-zinc-950/70 border border-zinc-800 focus:border-indigo-500 rounded-xl p-2.5 text-sm text-zinc-100 outline-none transition font-medium"
                    placeholder="e.g. HTTPS POST, EXTRACT, Yes / Valid..."
                  />
                </div>

                {/* Connection Source & Target Reconnect Dropdowns */}
                <div className="space-y-3 pt-2 border-t border-zinc-800/80">
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">
                      From Start Node (Source)
                    </label>
                    <select
                      value={selectedEdge.source}
                      onChange={(e) => updateSelectedEdgeSource(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 focus:border-indigo-500 rounded-xl p-2 text-xs text-zinc-200 outline-none transition font-medium"
                    >
                      {nodes.map(n => (
                        <option key={n.id} value={n.id}>
                          {(n.data as unknown as CustomNodeData)?.label || `Node ${n.id}`}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-400 uppercase tracking-wider mb-1">
                      To Destination Node (Target)
                    </label>
                    <select
                      value={selectedEdge.target}
                      onChange={(e) => updateSelectedEdgeTarget(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 focus:border-indigo-500 rounded-xl p-2 text-xs text-zinc-200 outline-none transition font-medium"
                    >
                      {nodes.map(n => (
                        <option key={n.id} value={n.id}>
                          {(n.data as unknown as CustomNodeData)?.label || `Node ${n.id}`}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Animation Toggle */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">
                    Flow Animation
                  </label>
                  <button
                    type="button"
                    onClick={toggleSelectedEdgeAnimated}
                    className={`w-full py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all ${selectedEdge.animated
                        ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                      }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {selectedEdge.animated ? 'Animated Data Flow Active' : 'Static Line Connection'}
                  </button>
                </div>
              </div>

              {/* Delete Connection Line Button */}
              <div className="pt-4 border-t border-zinc-800/80 mt-4">
                <button
                  onClick={() => handleDeleteEdge(selectedEdge.id)}
                  className="w-full bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 font-semibold py-2 rounded-xl text-xs transition-all flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  Delete Connection Line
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

