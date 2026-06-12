"use client";

import React from "react";
import { CaralIcon } from "iconcaral2";

interface StatCardProps {
  label: string;
  value: string;
  icon: string;
  variant?: "info" | "sakura" | "success" | "warning";
  subvalue?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  icon,
  variant = "info",
  subvalue
}) => {
  const bgColorMap = {
    info: "bg-info-light",
    sakura: "bg-sakura-light",
    success: "bg-success-light",
    warning: "bg-warning-light"
  };

  const textColorMap = {
    info: "text-info-main",
    sakura: "text-sakura-main",
    success: "text-success-main",
    warning: "text-warning-main"
  };

  return (
    <div

      className="flex gap-[15px] items-center p-[15px] rounded-xl flex-1 shadow-sm border border-slate-100 h-24 bg-container">
      <div className={`${bgColorMap[variant]} p-3 rounded-2xl`}>
        <CaralIcon name={icon as any} size={28} color="currentColor" classname={textColorMap[variant]} />
      </div>
      <div>
        <p className="text-[13px] font-medium leading-tight mb-1">{label}</p>
        <div className="flex items-center gap-2">
          <p className={`font-semibold text-[22px] ${variant === "info" ? "title-gradient" : "text-slate-800"}`}>
            {value}
          </p>
          {subvalue && (
            <span className="text-slate-400 text-xs">{subvalue}</span>
          )}
        </div>
      </div>
    </div>
  );
};
