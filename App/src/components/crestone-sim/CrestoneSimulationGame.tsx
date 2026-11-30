"use client";

import { backendUrl } from "@/lib/backendUrl";
import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { CaralIcon } from "iconcaral2";
import ConnectionsTable from "@/components/crestone-sim/ConnectionsTable";
import CreateConnectionForm from "@/components/crestone-sim/CreateConnectionForm";
import MissionPanel from "@/components/crestone-sim/MissionPanel";
import CrestoneNavbar from "@/components/crestone-sim/CrestoneNavbar";
import CrestoneWorkspaceBar from "@/components/crestone-sim/CrestoneWorkspaceBar";

export interface CrestoneMissionRequirement {
  key: string;
  label: string;
  expected: string;
  iconName?: string;
  useBrand?: boolean;
}

export interface CrestoneMission {
  titulo?: string;
  title?: string; // Support both Strapi 'titulo' and local 'title'
  descripcion?: string;
  description?: string;
  requirements?: CrestoneMissionRequirement[];
  requirementsJson?: any; // The JSON field from Strapi
  Audio?: any; // Voiceover audio from Strapi
}

// Utility to parse Strapi media URLs
const getMediaUrl = (media: any): string => {
  if (!media) return "";
  const baseUrl = backendUrl();
  let url = "";
  if (typeof media === "string") {
    url = media;
  } else if (Array.isArray(media)) {
    url = media[0]?.url ?? "";
  } else if (typeof media === "object") {
    url = media.url ?? "";
  }
  if (!url) return "";
  return url.startsWith("http") ? url : `${baseUrl}${url}`;
};

interface CrestoneSimulationGameProps {
  mission: CrestoneMission;
  onComplete?: () => void;
  onError?: () => void;
}

export default function CrestoneSimulationGame({
  mission,
  onComplete,
  onError
}: CrestoneSimulationGameProps) {
  const [currentView, setCurrentView] = useState<"table" | "create-source" | "create-destination">("table");
  const [missionCompleted, setMissionCompleted] = useState(false);
  const [isPanelCollapsed, setIsPanelCollapsed] = useState(false);
  const [connections, setConnections] = useState<any[]>([]);

  const reqJson = mission.requirementsJson;
  const isReqObject = reqJson && typeof reqJson === "object" && !Array.isArray(reqJson);

  const audioUrl = getMediaUrl(mission.Audio);

  // Normalize mission titles/descriptions from Strapi or local
  const normalizedMission = {
    title: mission.title || mission.titulo || "",
    description: mission.description || mission.descripcion || "",
    connectionType: isReqObject ? reqJson.type : "source",
    requirements: isReqObject ? (reqJson.fields || []) : (Array.isArray(reqJson) ? reqJson : mission.requirements) || []
  };

  const handleCreateNew = (type: "source" | "destination") => {
    setCurrentView(type === "source" ? "create-source" : "create-destination");
  };

  const handleCancelCreate = () => {
    setCurrentView("table");
  };

  const validateConnectionData = (formData: any) => {
    let isSuccess = true;
    const errors: string[] = [];
    const expectedView = normalizedMission.connectionType === "destination" ? "create-destination" : "create-source";

    if (currentView !== expectedView) {
      alert(`Error: La misión requiere que crees una conexión de ${normalizedMission.connectionType === "destination" ? "destino" : "origen"}.`);
      return { isSuccess: false, errors: [] };
    }

    const normalizedFormData: Record<string, string> = {};
    for (const key in formData) {
      normalizedFormData[key.toLowerCase()] = formData[key];
    }
    
    for (const req of normalizedMission.requirements) {
      const expected = req.expected;
      const reqKeyLower = req.key.toLowerCase();
      
      let matchedValue = null;
      
      if (reqKeyLower === 'host' || reqKeyLower === 'server' || reqKeyLower === 'hostaddress') {
        matchedValue = normalizedFormData['host'] || normalizedFormData['hostaddress'] || normalizedFormData['server'] || normalizedFormData['hostadress'];
      } else if (reqKeyLower === 'port' || reqKeyLower === 'portnumber') {
        matchedValue = normalizedFormData['port'] || normalizedFormData['portnumber'];
      } else if (reqKeyLower === 'username') {
        matchedValue = normalizedFormData['username'] || normalizedFormData['user'] || normalizedFormData['username'];
      } else if (reqKeyLower === 'password') {
        matchedValue = normalizedFormData['password'];
      } else if (reqKeyLower === 'database') {
        matchedValue = normalizedFormData['database'] || normalizedFormData['dbname'];
      } else if (reqKeyLower === 'datasource' || reqKeyLower === 'origen' || reqKeyLower === 'destino') {
        matchedValue = formData.dataSource; 
      }
      
      if (matchedValue !== expected) {
        isSuccess = false;
        errors.push(req.label || req.key);
      }
    }

    return { isSuccess, errors };
  };

  const handleTestConnection = (formData: any) => {
    const { isSuccess, errors } = validateConnectionData(formData);
    if (isSuccess) {
      return true;
    } else {
      if (errors.length > 0) {
        alert(`La prueba de conexión falló. Verifica los siguientes campos:\n- ${errors.join("\n- ")}`);
      }
      return false;
    }
  };

  const handleSubmitConnection = (formData: any) => {
    const { isSuccess, errors } = validateConnectionData(formData);

    if (isSuccess) {
      const newConnection = {
        id: Date.now().toString(),
        name: formData.name,
        locationType: currentView === "create-source" ? "Source" : "Destination",
        type: formData.dataSource || "Unknown",
        status: "Enabled",
        createdAt: new Date()
      };
      setConnections(prev => [...prev, newConnection]);
      setMissionCompleted(true);
      setCurrentView("table");
      if (onComplete) {
        setTimeout(() => {
          onComplete();
        }, 1500);
      }
    } else {
      alert(`Los siguientes campos son incorrectos:\n- ${errors.join("\n- ")}\n\nPor favor, revisa tus datos.`);
      if (onError) onError();
    }
  };

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const content = (
    <div 
      className={`text-slate-300 ${isPanelCollapsed ? "bg-slate-900 flex" : "flex w-full h-full"}`}
      style={isPanelCollapsed ? { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, width: '100vw', height: '100vh', zIndex: 999999 } : {}}
    >
      <div className={`flex h-full w-full bg-slate-50 overflow-hidden ${!isPanelCollapsed ? "rounded-lg border border-slate-200 shadow-sm" : ""}`}>
        {/* Left side: Mission Panel or Collapsed Bar */}
        {isPanelCollapsed ? (
          <div className="w-[50px] md:w-[60px] border-r border-slate-700 bg-slate-900 h-full flex flex-col items-center justify-between py-6">
            <button
              onClick={() => setIsPanelCollapsed(false)}
              className="p-2 bg-emerald-500/20 hover:bg-emerald-500/40 rounded-lg text-emerald-400 transition-colors border border-emerald-500/30 flex items-center justify-center shadow-lg"
              title="Volver a Skills (Expandir Misión)"
            >
              <CaralIcon name="arrowsMinimize" size={20} color="currentColor" />
            </button>
            <div className="flex-1 flex items-center justify-center pointer-events-none opacity-50 select-none">
               <span className="text-slate-400 font-black uppercase tracking-[0.3em] text-xs" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>
                 Entorno de prueba
               </span>
            </div>
          </div>
        ) : (
          <div className="w-1/4 min-w-[300px] border-r border-slate-700 bg-slate-900 h-full overflow-y-auto relative group">
            <div className="absolute top-4 right-4 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={() => setIsPanelCollapsed(true)}
                className="p-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-300 transition-colors border border-slate-700 backdrop-blur-sm"
                title="Ocultar Misión y Pantalla Completa"
              >
                <CaralIcon name="chevronLeft" size={20} color="currentColor" />
              </button>
            </div>
            <MissionPanel mission={normalizedMission} completed={missionCompleted} />
          </div>
        )}

        {/* Right side: Simulation Interactive Area */}
        <div className="flex-1 flex flex-col overflow-hidden relative h-full bg-[#f1f5f9]">
          <CrestoneNavbar activeTab="Connections" />
          <CrestoneWorkspaceBar workspaceName="Crestone Lab" />

          <div className="flex-1 overflow-auto p-6 relative">
            {missionCompleted && (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-green-100 text-green-800 px-4 py-2 rounded-md shadow-sm z-10 flex items-center gap-2 border border-green-200">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                <span className="font-medium">Mission Completed! Excellent work.</span>
              </div>
            )}

            <div className="max-w-6xl mx-auto h-full flex flex-col">
              {currentView === "table" && (
                <ConnectionsTable connections={connections} onCreateNew={handleCreateNew} />
              )}

              {(currentView === "create-source" || currentView === "create-destination") && (
                <CreateConnectionForm
                  type={currentView === "create-source" ? "source" : "destination"}
                  onCancel={handleCancelCreate}
                  onSubmit={handleSubmitConnection}
                  onTestConnection={handleTestConnection}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {audioUrl && (
        <audio src={audioUrl} autoPlay className="hidden" />
      )}
      {isPanelCollapsed && mounted ? createPortal(content, document.body) : content}
    </>
  );
}
