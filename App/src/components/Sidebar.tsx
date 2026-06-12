"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "caralstable";
import { useAuth } from "@/context/AuthContext";

export default function Sidebar() {
  const pathname = usePathname();
  const { user } = useAuth();
  const [isCollapsed, setIsCollapsed] = React.useState(false);

  const generalItems = [
    { label: "Home", icon: "house", path: "/campus" },
    { label: "Cursos", icon: "book", path: "/campus/cursos" },
    { label: "Guia recomendada", icon: "clock", path: "/campus/guia" },
  ] as const;

  const supportItems = [
    { label: "Foro", icon: "users", path: "/campus/foro" },
    { label: "Ayuda", icon: "circleInfo", path: "/campus/ayuda" },
  ] as const;

  const userInitials = user?.username?.split(' ').map(n => n[0]).join('').toUpperCase() || "DI";

  return (
    <div
      style={{ backgroundColor: "var(--color-container)" }}
      className={`
        flex flex-col gap-[30px] items-start p-2 rounded-r-[20px] h-screen border-r shadow-sm transition-all duration-300
        ${isCollapsed ? "w-[80px] overflow-visible" : "w-[320px] overflow-y-auto"}
      `}
    >
      {/* Header */}
      <div className={`flex items-center w-full ${isCollapsed ? "flex-col gap-4" : "justify-between"}`}>
        <Link href="/">
          {!isCollapsed ? (
            <img src="/img/Logo.png" alt="Skills Logo" className="h-8 object-contain" />
          ) : (
            <div className="w-10 h-10 rounded-lg overflow-hidden">
              <img src="/img/ico.png" width={40} height={40} alt="Skills Logo" />
            </div>
          )}
        </Link>
        <Button
          variant="ghost"
          iconName={isCollapsed ? "chevronRigth" : "closeSidebarRigt"}
          isIconButton
          size="sm"
          onClick={() => setIsCollapsed(!isCollapsed)}
        />
      </div>

      {/* Navigation */}
      <div className={`flex flex-col flex-1 gap-[10px] w-full ${isCollapsed ? "items-center" : ""}`}>
        {!isCollapsed && <p className="text-neutral-800 text-[14px] font-medium mt-2">General</p>}
        {generalItems.map((item) => {
          const isActive = pathname === item.path;
          return (
            <Link href={item.path} key={item.path} style={{ width: isCollapsed ? 'auto' : '100%', textDecoration: 'none' }}>
              <Button
                variant={isActive ? "info" : "ghost"}
                iconName={item.icon}
                size="sm"
                isPill={true}
                isIconButton={isCollapsed}
                style={{
                  justifyContent: isCollapsed ? "center" : "flex-start",
                  width: isCollapsed ? '48px' : '100%'
                }}
              >
                {!isCollapsed && item.label}
              </Button>
            </Link>
          );
        })}

        <div className="h-px bg-slate-200 my-4 w-full" />

        {!isCollapsed && <p className="text-neutral-800 text-[14px] font-medium mt-2">Support</p>}
        {supportItems.map((item) => {
          const isActive = pathname === item.path;
          return (
            <Link href={item.path} key={item.path} style={{ width: isCollapsed ? 'auto' : '100%', textDecoration: 'none' }}>
              <Button
                variant={isActive ? "info" : "ghost"}
                iconName={item.icon}
                size="sm"
                hasBorder={!isCollapsed}
                isIconButton={isCollapsed}
                style={{
                  justifyContent: isCollapsed ? "center" : "flex-start",
                  width: isCollapsed ? '48px' : '100%'
                }}
              >
                {!isCollapsed && item.label}
              </Button>
            </Link>
          );
        })}
      </div>

      {/* User Block */}
      <div className={`
        bg-slate-200/50 p-2 rounded-xl w-full flex gap-3 transition-all
        ${isCollapsed ? "flex-col items-center" : "items-center"}
      `}>
        <div className="user-avatar shrink-0" title={user?.username}>
          {userInitials}
        </div>

        {!isCollapsed && (
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-slate-900 truncate text-sm">{user?.username || "Daniel incapie"}</p>
            <p className="text-xs text-slate-500">Student</p>
          </div>
        )}

        <Button
          variant="ghost"
          iconName="gear"
          isIconButton
          size="sm"
          className="text-slate-400"
        />
      </div>
      <Button
        variant="ghost"
        iconName={"logout" as any}
        size="sm"
        isIconButton={isCollapsed}
        style={{
          width: isCollapsed ? "48px" : "100%",
          justifyContent: isCollapsed ? "center" : "flex-start",
        }}
        onClick={() => {
          // TODO: implementar cierre de sesión con el contexto de auth
        }}
      >
        {!isCollapsed && "Cerrar sesión"}
      </Button>
    </div>
  );
}
