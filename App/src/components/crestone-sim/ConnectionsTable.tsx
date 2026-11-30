"use client";

import React, { useState } from "react";
import { format } from "date-fns";

interface Connection {
  id: string;
  name: string;
  status: string;
  locationType: string;
  type: string;
  createdAt: Date;
}

interface ConnectionsTableProps {
  connections?: Connection[];
  onCreateNew: (type: "source" | "destination") => void;
}

export default function ConnectionsTable({ connections = [], onCreateNew }: ConnectionsTableProps) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  return (
    <div className="w-full flex flex-col h-full bg-white rounded-md shadow-sm border border-slate-200">
      <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50/50 rounded-t-md">
        <div>
          <h1 className="text-lg text-neutral-900 font-semibold text-xl" >Manage Connections</h1>
          <p className="text-sm font-medium text-slate-400">View and manage your sources and destinations</p>
          <div className="mt-4 flex bg-slate-100 rounded-md p-1 w-fit">
            <button className="px-4 py-1.5 text-sm font-medium text-white bg-slate-400 rounded-md shadow-sm">All</button>
            <button className="px-4 py-1.5 text-sm font-medium text-slate-600 hover:text-slate-800">Source</button>
            <button className="px-4 py-1.5 text-sm font-medium text-slate-600 hover:text-slate-800">Destination</button>
          </div>
        </div>
        <div className="flex items-center gap-2 relative">
          <button className="p-2 border border-slate-200 rounded-md text-slate-400 hover:bg-slate-50">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          </button>
          <button className="p-2 border border-slate-200 rounded-md text-slate-400 hover:bg-slate-50">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
          </button>
          <button
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="p-2 bg-emerald-400 text-white rounded-md hover:bg-emerald-500 transition-colors shadow-sm"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          </button>

          {isDropdownOpen && (
            <div className="absolute top-12 right-0 w-56 bg-white rounded-md shadow-lg border border-slate-200 py-2 z-20">
              <div className="px-4 py-2 font-medium text-sm text-slate-800 border-b border-slate-100 flex items-center gap-2">
                <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>
                New Connections
              </div>
              <button
                onClick={() => onCreateNew("source")}
                className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
              >
                <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" /></svg>
                New source
              </button>
              <button
                onClick={() => onCreateNew("destination")}
                className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2"
              >
                <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" /></svg>
                New destination
              </button>
            </div>
          )}
        </div>
      </div>

      {connections.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center py-20 px-4 text-center">
          <div className="w-24 h-24 bg-slate-100 rounded-full flex items-center justify-center mb-6 border border-slate-200">
            <svg className="w-12 h-12 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244" /></svg>
          </div>
          <h2 className="text-xl font-bold text-slate-800 mb-2">No connections yet</h2>
          <p className="text-slate-500 mb-8 max-w-sm">Create your first source or destination connection to start integrating your data with Crestone.</p>

        </div>
      ) : (
        <div className="flex-1 overflow-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-800 text-sm border-b border-slate-200">
                <th className="p-4 font-semibold">Name</th>
                <th className="p-4 font-semibold">Status</th>
                <th className="p-4 font-semibold">Location Type</th>
                <th className="p-4 font-semibold">Type</th>
                <th className="p-4 font-semibold">Created day</th>
                <th className="p-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="text-sm text-slate-600">
              {connections.map((conn) => (
                <tr key={conn.id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="p-4 text-slate-800 font-medium">{conn.name}</td>
                  <td className="p-4">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${conn.status === "Enabled" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-rose-50 text-rose-700 border-rose-200"} border`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${conn.status === "Enabled" ? "bg-emerald-500" : "bg-rose-500"}`}></span>
                      {conn.status}
                    </span>
                  </td>
                  <td className="p-4">{conn.locationType}</td>
                  <td className="p-4 flex items-center gap-2">
                    <span className="font-medium text-slate-800">{conn.type}</span>
                  </td>
                  <td className="p-4">{format(conn.createdAt, "yyyy-MM-dd | HH:mm")}</td>
                  <td className="p-4 flex items-center justify-end gap-2">
                    <button className="p-1.5 border border-slate-200 rounded text-slate-400 hover:text-slate-600">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                    </button>
                    <button className="px-3 py-1.5 bg-[#0b1b3d] text-white rounded text-xs font-medium hover:bg-[#0b1b3d]/90">Edit</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
