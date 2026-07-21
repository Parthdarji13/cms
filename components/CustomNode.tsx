"use client";

import React, { memo } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import { 
  Database, 
  Server, 
  User, 
  Cloud, 
  ShieldCheck, 
  Sparkles, 
  Trash2,
  GitBranch,
  HelpCircle,
  Activity,
  Play,
  Square,
  ArrowRightLeft
} from 'lucide-react';

export interface CustomNodeData {
  label: string;
  description?: string;
  category?: 'client' | 'server' | 'database' | 'cloud' | 'auth' | 'process' | 'decision' | 'start' | 'stop' | 'action' | 'default';
  onDeleteNode?: (id: string) => void;
}

const categoryIcons = {
  client: { icon: User, color: 'text-sky-400 bg-sky-500/10 border-sky-500/30' },
  server: { icon: Server, color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/30' },
  database: { icon: Database, color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' },
  cloud: { icon: Cloud, color: 'text-purple-400 bg-purple-500/10 border-purple-500/30' },
  auth: { icon: ShieldCheck, color: 'text-amber-400 bg-amber-500/10 border-amber-500/30' },
  process: { icon: Activity, color: 'text-emerald-300 bg-emerald-950/60 border-emerald-500/40' },
  decision: { icon: HelpCircle, color: 'text-stone-300 bg-stone-900 border-stone-600' },
  start: { icon: Play, color: 'text-rose-200 bg-rose-950/80 border-rose-500/60' },
  stop: { icon: Square, color: 'text-rose-200 bg-rose-950/80 border-rose-500/60' },
  action: { icon: ArrowRightLeft, color: 'text-amber-200 bg-amber-950/70 border-amber-500/50' },
  default: { icon: Sparkles, color: 'text-zinc-400 bg-zinc-500/10 border-zinc-500/30' },
};

function CustomNodeComponent({ id, data, selected }: NodeProps) {
  const nodeData = data as unknown as CustomNodeData;
  const label = nodeData?.label || 'Component';
  const description = nodeData?.description;
  
  // Auto detect category from label text if not explicitly assigned
  const lowerLabel = label.toLowerCase();
  let category: keyof typeof categoryIcons = nodeData?.category || 'default';
  if (!nodeData?.category) {
    if (lowerLabel === 'start' || lowerLabel.includes('start node')) {
      category = 'start';
    } else if (lowerLabel === 'stop' || lowerLabel.includes('end node') || lowerLabel.includes('stop')) {
      category = 'stop';
    } else if (lowerLabel.includes('db') || lowerLabel.includes('database') || lowerLabel.includes('mongo') || lowerLabel.includes('sql') || lowerLabel.includes('redis') || lowerLabel.includes('store')) {
      category = 'database';
    } else if (lowerLabel.includes('user') || lowerLabel.includes('client') || lowerLabel.includes('browser') || lowerLabel.includes('app') || lowerLabel.includes('mobile')) {
      category = 'client';
    } else if (lowerLabel.includes('auth') || lowerLabel.includes('jwt') || lowerLabel.includes('security') || lowerLabel.includes('login') || lowerLabel.includes('token')) {
      category = 'auth';
    } else if (lowerLabel.includes('cloud') || lowerLabel.includes('aws') || lowerLabel.includes('s3') || lowerLabel.includes('cdn')) {
      category = 'cloud';
    } else if (lowerLabel.includes('is ') || lowerLabel.includes('check') || lowerLabel.includes('valid') || lowerLabel.includes('?') || lowerLabel.includes('decision')) {
      category = 'decision';
    } else if (lowerLabel.includes('action') || lowerLabel.includes('submit') || lowerLabel.includes('send')) {
      category = 'action';
    } else if (lowerLabel.includes('process') || lowerLabel.includes('step') || lowerLabel.includes('workflow')) {
      category = 'process';
    } else if (lowerLabel.includes('api') || lowerLabel.includes('server') || lowerLabel.includes('backend') || lowerLabel.includes('node') || lowerLabel.includes('express') || lowerLabel.includes('microservice')) {
      category = 'server';
    }
  }

  const { icon: Icon, color } = categoryIcons[category] || categoryIcons.default;

  // Render Start / Stop Circle Node
  if (category === 'start' || category === 'stop') {
    return (
      <div className={`relative group w-24 h-24 rounded-full border-2 bg-rose-950/90 border-rose-500/80 flex flex-col items-center justify-center text-center shadow-xl transition-all duration-200 ${
        selected ? 'ring-4 ring-rose-500/50 scale-105' : 'hover:border-rose-400'
      }`}>
        <Handle type="target" position={Position.Top} className="!w-3 !h-3 !bg-rose-400 !border-2 !border-zinc-950" />
        <Handle type="source" position={Position.Bottom} className="!w-3 !h-3 !bg-rose-400 !border-2 !border-zinc-950" />
        <Handle type="target" position={Position.Left} id="left" className="!w-3 !h-3 !bg-rose-400 !border-2 !border-zinc-950" />
        <Handle type="source" position={Position.Right} id="right" className="!w-3 !h-3 !bg-rose-400 !border-2 !border-zinc-950" />

        <div className="font-extrabold text-xs text-rose-100 tracking-wider uppercase">{label}</div>
      </div>
    );
  }

  // Render Decision Diamond Node
  if (category === 'decision') {
    return (
      <div className={`relative group w-28 h-28 border-2 bg-stone-900 border-stone-500 rotate-45 flex items-center justify-center text-center shadow-xl transition-all duration-200 ${
        selected ? 'ring-4 ring-amber-500/50 border-amber-400 scale-105' : 'hover:border-stone-400'
      }`}>
        <Handle type="target" position={Position.Top} className="-rotate-45 !w-3 !h-3 !bg-amber-400 !border-2 !border-zinc-950" />
        <Handle type="source" position={Position.Bottom} className="-rotate-45 !w-3 !h-3 !bg-amber-400 !border-2 !border-zinc-950" />
        <Handle type="target" position={Position.Left} id="left" className="-rotate-45 !w-3 !h-3 !bg-amber-400 !border-2 !border-zinc-950" />
        <Handle type="source" position={Position.Right} id="right" className="-rotate-45 !w-3 !h-3 !bg-amber-400 !border-2 !border-zinc-950" />

        <div className="-rotate-45 font-bold text-xs text-stone-200 p-2 break-words max-w-[90px] leading-tight">
          {label}
        </div>
      </div>
    );
  }

  // Render Parallelogram Action Node
  if (category === 'action') {
    return (
      <div className={`relative group px-5 py-3.5 -skew-x-12 bg-amber-950/80 border-2 border-amber-500/80 rounded-lg min-w-[160px] max-w-[220px] shadow-xl transition-all duration-200 ${
        selected ? 'ring-2 ring-amber-400 border-amber-300' : 'hover:border-amber-400'
      }`}>
        <Handle type="target" position={Position.Top} className="skew-x-12 !w-3 !h-3 !bg-amber-400 !border-2 !border-zinc-950" />
        <Handle type="source" position={Position.Bottom} className="skew-x-12 !w-3 !h-3 !bg-amber-400 !border-2 !border-zinc-950" />
        <Handle type="target" position={Position.Left} id="left" className="skew-x-12 !w-3 !h-3 !bg-amber-400 !border-2 !border-zinc-950" />
        <Handle type="source" position={Position.Right} id="right" className="skew-x-12 !w-3 !h-3 !bg-amber-400 !border-2 !border-zinc-950" />

        <div className="skew-x-12 font-bold text-xs text-amber-100 text-center tracking-wide leading-snug">
          {label}
        </div>
      </div>
    );
  }

  // Standard Card Node (Process, Client, Server, Database, Auth, Cloud)
  return (
    <div className={`relative group px-4 py-3 min-w-[220px] max-w-[280px] rounded-xl glass-card transition-all duration-200 ${
      selected ? 'ring-2 ring-indigo-500 shadow-xl shadow-indigo-500/20 border-indigo-500' : 'border-zinc-800 hover:border-zinc-700'
    }`}>
      {/* Handles */}
      <Handle type="target" position={Position.Top} className="!w-3 !h-3 !bg-indigo-400 !border-2 !border-zinc-950" />
      <Handle type="source" position={Position.Bottom} className="!w-3 !h-3 !bg-indigo-400 !border-2 !border-zinc-950" />
      <Handle type="target" position={Position.Left} id="left" className="!w-3 !h-3 !bg-indigo-400 !border-2 !border-zinc-950" />
      <Handle type="source" position={Position.Right} id="right" className="!w-3 !h-3 !bg-indigo-400 !border-2 !border-zinc-950" />

      {/* Header Badge & Quick Delete Action */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[11px] font-semibold border ${color}`}>
          <Icon className="w-3.5 h-3.5" />
          <span className="capitalize">{category}</span>
        </div>

        {/* Delete Single Node Button */}
        {nodeData?.onDeleteNode && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              nodeData.onDeleteNode!(id);
            }}
            className="opacity-0 group-hover:opacity-100 p-1 text-zinc-400 hover:text-red-400 hover:bg-red-500/10 rounded transition-all"
            title="Delete this node"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Node Title Label */}
      <div className="text-sm font-bold text-zinc-100 tracking-tight leading-snug break-words">
        {label}
      </div>

      {/* Node Description Subtext */}
      {description && (
        <div className="text-[11px] text-zinc-400 font-normal leading-relaxed mt-2 pt-1.5 border-t border-zinc-800/80 break-words">
          {description}
        </div>
      )}
    </div>
  );
}

export default memo(CustomNodeComponent);
