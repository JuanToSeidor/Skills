"use client";

import React, { useState } from "react";
import { Brand, CaralIcon, CaralBrandName, Icons } from "iconcaral2";

interface MissionRequirement {
  key: string;
  label: string;
  expected: string;
  iconName?: string;
  useBrand?: boolean;
}

interface MissionPanelProps {
  mission: {
    title: string;
    description: string;
    requirements: MissionRequirement[];
  };
  completed: boolean;
}

export default function MissionPanel({ mission, completed }: MissionPanelProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="h-full flex flex-col p-6 bg-slate-900 text-slate-100">
      <div className="flex items-center gap-3 mb-8 pb-4 border-b border-slate-700">
        <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center text-emerald-400">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Current Mission</h2>
          <p className="text-lg font-bold text-white leading-tight">Training Mode</p>
        </div>
      </div>

      <div className="flex-1 overflow-auto pr-2">
        <h3 className="text-xl font-bold mb-3 text-emerald-400">{mission.title}</h3>
        <p className="text-slate-300 text-sm mb-6 leading-relaxed">
          {mission.description}
        </p>

        <div className="bg-slate-800/50 rounded-lg border border-slate-700 p-4 mb-6">
          <h4 className="text-sm font-semibold text-slate-400 mb-4 uppercase tracking-wide">Required Details</h4>
          <ul className="flex flex-col gap-4">
            {mission.requirements.map((req, idx) => (
              <li key={idx} className="flex flex-col gap-1">
                <span className="text-xs text-slate-400">{req.label}</span>
                <span className="text-sm font-medium bg-slate-800 px-3 py-2 rounded border border-slate-700 text-emerald-100 flex items-center justify-between group">
                  <div className="flex items-center gap-2">
                    {req.iconName && (
                      req.useBrand ? (
                        <Brand name={req.iconName as CaralBrandName} size="s" />
                      ) : (
                        <CaralIcon name={req.iconName as Icons} size="s" />
                      )
                    )}
                    <span>{req.expected}</span>
                  </div>
                  <button 
                    onClick={() => handleCopy(req.key, req.expected)}
                    className="text-slate-500 hover:text-emerald-400 opacity-0 group-hover:opacity-100 transition-opacity focus:opacity-100"
                    title="Copy to clipboard"
                  >
                    {copiedKey === req.key ? (
                      <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                    )}
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-6 pt-6 border-t border-slate-700">
        {completed ? (
          <div className="bg-emerald-500/20 border border-emerald-500/30 rounded-lg p-4 text-center">
            <svg className="w-10 h-10 text-emerald-400 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            <p className="font-bold text-emerald-300">Mission Complete!</p>
            <p className="text-xs text-emerald-400/80 mt-1">Excellent work.</p>
          </div>
        ) : (
          <div className="bg-slate-800 rounded-lg p-4 text-center border border-slate-700">
            <div className="animate-pulse w-3 h-3 bg-amber-400 rounded-full mx-auto mb-3"></div>
            <p className="font-medium text-slate-300 text-sm">Mission in progress...</p>
            <p className="text-xs text-slate-500 mt-1">Complete the required actions on the right.</p>
          </div>
        )}
      </div>
    </div>
  );
}
