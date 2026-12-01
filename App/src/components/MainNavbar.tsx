"use client";

import React, { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { Button } from "caralstable";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";

export const MainNavbar = () => {
  const pathname = usePathname();
  const { isLoggedIn, user, logout } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    // Check local storage or system preference
    const savedTheme = localStorage.getItem('theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
      setIsDark(true);
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  const toggleDarkMode = () => {
    if (isDark) {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
      setIsDark(false);
    } else {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
      setIsDark(true);
    }
  };

  if (pathname === "/login" || pathname?.startsWith("/w/")) return null;

  const navItems = [
    { label: "Inicio", path: "/", icon: "house" },
    { label: "Cursos", path: "/cursos", icon: "book" },
    { label: "Certificados", path: "/certificados", icon: "price" },
    { label: "Campus", path: "/campus", icon: "bolt" },
  ] as const;

  const userInitials = user?.username?.split(' ').map(n => n[0]).join('').toUpperCase() || "MW";

  return (
    <nav className="bg-seidor-main flex justify-between items-center py-2">
      <Link href="/" className="navbar-brand">
        <img src="/img/Logowtsm.png" className='mx-6' alt="Logo Skills" />
      </Link>

      <div className="navbar-menu">
        {navItems.map((item) => (
          <Link href={item.path} key={item.path} style={{ textDecoration: 'none' }}>
            <Button
              variant="default"
              size="sm"
              iconName={item.icon}
              className="border-white/10 text-white"
            >
              {item.label}
            </Button>
          </Link>
        ))}
      </div>

      <div className="flex items-center gap-2 mr-4">
        <div className="hidden lg:flex items-center gap-2 mr-4">
          <Button
            variant="default"
            iconName="search"
            size="sm"
            isIconButton={true}
          />

          <Button
            variant="default"
            iconName="sunMoon"
            size="sm"
            isIconButton={true}
            onClick={toggleDarkMode}
          />

          <Button
            variant="default"
            iconName="bell"
            size="sm"
            isIconButton={true}
          />
        </div>

        {isLoggedIn ? (
          <div className="flex items-center gap-4">
            <div className="user-avatar" title={user?.username}>
              {userInitials}
            </div>
            <Button
              variant="default"
              size="sm"
              onClick={() => { if (confirm('¿Cerrar sesión?')) logout(); }}
            >
              Salir
            </Button>
          </div>
        ) : (
          <Link href="/login">
            <Button
              variant="default"
              size="sm"
            >
              Ingresar
            </Button>
          </Link>
        )}

        <div className="mobile-toggle" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="3" y1="12" x2="21" y2="12"></line>
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <line x1="3" y1="18" x2="21" y2="18"></line>
          </svg>
        </div>
      </div>

      {isMobileMenuOpen && (
        <div className="absolute top-[72px] left-0 w-full bg-[#07153a] border-t border-white/10 p-4 flex flex-col gap-2 md:hidden">
          {navItems.map((item) => (
            <Link
              key={item.path}
              href={item.path}
              onClick={() => setIsMobileMenuOpen(false)}
              className={`nav-link ${pathname === item.path ? "active" : ""}`}
            >
              {item.label}
            </Link>
          ))}
          {isLoggedIn && (
            <button
              onClick={() => logout()}
              className="nav-link text-left"
            >
              Cerrar sesión
            </button>
          )}
        </div>
      )}
    </nav>
  );
};
