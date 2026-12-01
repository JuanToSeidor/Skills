"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "caralstable";
import { useAuth } from "@/context/AuthContext";
import { adminPagesFor } from "@/lib/roles";
import { mediaUrl } from "@/components/admin/courseDisplay";
import { LOGO_SIZE, logoStyle } from "@/lib/logoSize";

export default function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [isCollapsed, setIsCollapsed] = React.useState(false);

  const generalItems = [
    { label: "Home", icon: "house", path: "/campus" },
    { label: "Cursos", icon: "book", path: "/campus/cursos" },
    { label: "Certificados", icon: "learn", path: "/campus/certificados" },
  ] as const;

  const supportItems = [
    { label: "Ayuda", icon: "circleInfo", path: "/campus/ayuda" },
  ] as const;

  const adminItems = adminPagesFor(user);

  // Logos chosen by the workspace admin ("Personalización"), Skills' own as the default.
  const workspace = user?.workspace;
  const logoExtendido = workspace?.logo?.url ? mediaUrl(workspace.logo.url) : "/img/Logo.png";
  const logoCompacto = workspace?.logoCompacto?.url ? mediaUrl(workspace.logoCompacto.url) : "/img/ico.png";
  const logoAlt = workspace?.nombre ? `Logo ${workspace.nombre}` : "Skills Logo";

  const displayName = user?.nombre && user?.apellido
    ? `${user.nombre} ${user.apellido}`
    : user?.username || "Daniel Incapie";

  const userInitials = displayName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || "DI";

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
        <Link href="/" className="flex items-center">
          {/* Height chosen by the workspace admin; the width keeps the image's proportion. */}
          {!isCollapsed ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoExtendido} alt={logoAlt} style={logoStyle(LOGO_SIZE.logo, workspace?.logoAlto)} />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoCompacto}
              alt={logoAlt}
              className="rounded-lg"
              style={logoStyle(LOGO_SIZE.logoCompacto, workspace?.logoCompactoAlto)}
            />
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
                className={isActive ? "!bg-info-100 !text-info-main" : undefined}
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
                className={isActive ? "!bg-info-100 !text-info-main" : undefined}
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

        {adminItems.length > 0 && (
          <>
            <div className="h-px bg-slate-200 my-4 w-full" />

            {!isCollapsed && <p className="text-neutral-800 text-[14px] font-medium mt-2">Administrador</p>}
            {adminItems.map((item) => {
              const isActive = pathname.startsWith(item.path);
              return (
                <Link href={item.path} key={item.path} style={{ width: isCollapsed ? 'auto' : '100%', textDecoration: 'none' }}>
                  <Button
                    variant={isActive ? "info" : "ghost"}
                    className={isActive ? "!bg-info-100 !text-info-main" : undefined}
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
          </>
        )}
      </div>

      {/* User Block */}
      <div className={`
        bg-slate-200/50 p-2 rounded-xl w-full flex gap-3 transition-all
        ${isCollapsed ? "flex-col items-center" : "items-center"}
      `}>
        <div className="user-avatar shrink-0" title={displayName}>
          {userInitials}
        </div>

        {!isCollapsed && (
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-slate-900 truncate text-sm">{displayName}</p>
            <p className="text-xs text-slate-500">
              {adminItems.length > 0 && user?.role?.name ? user.role.name : "Student"}
            </p>
          </div>
        )}

        <Link href="/campus/perfil">
          <Button
            variant="ghost"
            iconName="gear"
            isIconButton
            size="sm"
            className="text-slate-400"
          />
        </Link>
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
        onClick={logout}
      >
        {!isCollapsed && "Cerrar sesión"}
      </Button>
    </div>
  );
}
