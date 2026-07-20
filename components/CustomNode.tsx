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
  Cpu,
  Layers
} from 'lucide-react';

export interface CustomNodeData {
  label: string;
  category?: 'client' | 'server' | 'database' | 'cloud' | 'auth' | 'default';
  onDeleteNode?: (id: string) => void;
}

const categoryIcons = {
  client: { icon: User, color: 'text-sky-400 bg-sky-500/10 border-sky-500/30' },
  server: { icon: Server, color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/30' },
  database: { icon: Database, color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' },
  cloud: { icon: Cloud, color: 'text-purple-400 bg-purple-500/10 border-purple-500/30' },
  auth: { icon: ShieldCheck, color: 'text-amber-400 bg-amber-500/10 border-amber-500/30' },
  default: { icon: Sparkles, color: 'text-zinc-400 bg-zinc-500/10 border-zinc-500/30' },
};

function CustomNodeComponent({ id, data, selected }: NodeProps) {
  const nodeData = data as unknown as CustomNodeData;
  const label = nodeData?.label || 'Component';
  
  // Auto detect category from label text if not explicitly assigned
  const lowerLabel = label.toLowerCase();
  let category: keyof typeof categoryIcons = nodeData?.category || 'default';
  if (!nodeData?.category) {
    if (lowerLabel.includes('db') || lowerLabel.includes('database') || lowerLabel.includes('mongo') || lowerLabel.includes('sql') || lowerLabel.includes('redis') || lowerLabel.includes('store')) {
      category = 'database';
    } else if (lowerLabel.includes('user') || lowerLabel.includes('client') || lowerLabel.includes('browser') || lowerLabel.includes('app') || lowerLabel.includes('mobile')) {
      category = 'client';
    } else if (lowerLabel.includes('auth') || lowerLabel.includes('jwt') || lowerLabel.includes('security') || lowerLabel.includes('login')) {
      category = 'auth';
    } else if (lowerLabel.includes('cloud') || lowerLabel.includes('aws') || lowerLabel.includes('s3') || lowerLabel.includes('cdn')) {
      category = 'cloud';
    } else if (lowerLabel.includes('api') || lowerLabel.includes('server') || lowerLabel.includes('backend') || lowerLabel.includes('node') || lowerLabel.includes('express') || lowerLabel.includes('microservice')) {
      category = 'server';
    }
  }

  const { icon: Icon, color } = categoryIcons[category] || categoryIcons.default;

  return (
    <div className={`relative group px-4 py-3 min-w-[200px] max-w-[260px] rounded-xl glass-card transition-all duration-200 ${
      selected ? 'ring-2 ring-indigo-500 shadow-xl shadow-indigo-500/20 border-indigo-500' : 'border-zinc-800 hover:border-zinc-700'
    }`}>
      {/* Handles */}
      <Handle type="target" position={Position.Top} className="!w-3 !h-3 !bg-indigo-400 !border-2 !border-zinc-950" />
      <Handle type="source" position={Position.Bottom} className="!w-3 !h-3 !bg-indigo-400 !border-2 !border-zinc-950" />
      <Handle type="target" position={Position.Left} id="left" className="!w-3 !h-3 !bg-indigo-400 !border-2 !border-zinc-950" />
      <Handle type="source" position={Position.Right} id="right" className="!w-3 !h-3 !bg-indigo-400 !border-2 !border-zinc-950" />

      {/* Header Badge & Quick Single-Node Delete Action */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${color}`}>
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

      {/* Node Content Label */}
      <div className="text-sm font-medium text-zinc-100 tracking-tight leading-snug break-words">
        {label}
      </div>
    </div>
  );
}

export default memo(CustomNodeComponent);
