import React from "react";
import { CaralIcon, Icons } from "iconcaral2";

interface CrestoneWorkspaceBarProps {
  workspaceName?: string;
}

export default function CrestoneWorkspaceBar({ workspaceName = "Innovation Crew" }: CrestoneWorkspaceBarProps) {
  return (
    <div className="bg-[#44ca9f] flex items-center justify-between p-[10px] w-full shrink-0">
      {/* Left side: Workspace Pill */}
      <div className="border border-[#fafafa] flex gap-[20px] items-center justify-center px-[20px] py-[5px] rounded-[30px] bg-white/10 hover:bg-white/20 transition-colors cursor-pointer">
        {/* Avatar Stack */}
        <div className="flex items-center -space-x-2">
          <div className="bg-[#07153a] flex items-center justify-center rounded-full size-[22px] z-30 shadow-sm border-[1px] border-white/20">
            <span className="font-bold text-white text-[8px]">MW</span>
          </div>
          <div className="bg-[#0191ff] flex items-center justify-center rounded-full size-[22px] z-20 shadow-sm border-[1px] border-white/20">
            <span className="font-bold text-white text-[8px]">LA</span>
          </div>
          <div className="bg-[#44ca9f] flex items-center justify-center rounded-full size-[22px] z-10 shadow-sm border-[1px] border-white/20">
            <span className="font-bold text-white text-[8px]">LA</span>
          </div>
          <div className="bg-[#94a3b8] flex items-center justify-center rounded-full size-[22px] z-0 shadow-sm border-[1px] border-white/20">
            <span className="font-bold text-white text-[8px]">+5</span>
          </div>
        </div>

        {/* Workspace Title */}
        <div className="flex gap-[5px] items-center">
          <span className="font-['Poppins',sans-serif] text-[12px] text-[#fafafa] leading-[28px]">
            {workspaceName}
          </span>
          <CaralIcon name={"chevronRight" as Icons} size={24} color="#fafafa" />
        </div>
      </div>

      {/* Right side: Info Button */}
      <button className="border border-[#e2e8f0] flex items-center justify-center size-[44px] rounded-[6px] bg-white/10 hover:bg-white/20 transition-colors text-white">
        <CaralIcon name={"circleInfo" as Icons} size={24} color="currentColor" />
      </button>
    </div>
  );
}
