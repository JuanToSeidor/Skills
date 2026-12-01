'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { strapiApi } from '@/lib/api';
import { Button } from 'caralstable';
import Link from 'next/link';
import { CaralIcon } from 'iconcaral2';

export default function ProfilePage() {
  const { user, token, reloadUser } = useAuth();

  // Form states
  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  // UI States
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [modalErrorMsg, setModalErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Focus ref for password input in modal
  const passwordInputRef = useRef<HTMLInputElement>(null);

  // Sync state when user context is loaded
  useEffect(() => {
    if (user) {
      setNombre(user.nombre || '');
      setApellido(user.apellido || '');
    }
  }, [user]);

  // Focus input when modal opens
  useEffect(() => {
    if (isConfirmModalOpen) {
      setTimeout(() => {
        passwordInputRef.current?.focus();
      }, 100);
    }
  }, [isConfirmModalOpen]);

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-3 border-info-main border-t-transparent"></div>
          <p className="text-slate-500 font-medium">Cargando perfil...</p>
        </div>
      </div>
    );
  }

  const displayName = user.nombre && user.apellido
    ? `${user.nombre} ${user.apellido}`
    : user.username;

  const userInitials = displayName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || 'DI';

  // Handle click on "Guardar Cambios" - opens confirmation modal
  const handlePreSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setModalErrorMsg(null);

    // Front-end Validations
    if (!nombre.trim() || !apellido.trim()) {
      setErrorMsg('El nombre y el apellido son obligatorios.');
      return;
    }

    if (newPassword) {
      if (newPassword.length < 6) {
        setErrorMsg('La nueva contraseña debe tener al menos 6 caracteres.');
        return;
      }
      if (newPassword !== confirmNewPassword) {
        setErrorMsg('Las contraseñas nuevas no coinciden.');
        return;
      }
    }

    // Open confirmation modal to request password
    setCurrentPassword('');
    setIsConfirmModalOpen(true);
  };

  // Perform actual API request from the modal
  const handleConfirmSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalErrorMsg(null);

    if (!currentPassword) {
      setModalErrorMsg('Debes ingresar tu contraseña actual.');
      return;
    }

    setIsSubmitting(true);

    try {
      if (!token) {
        throw new Error('No se encontró un token de autenticación válido.');
      }

      const payload: any = {
        nombre: nombre.trim(),
        apellido: apellido.trim(),
        currentPassword,
      };

      if (newPassword) {
        payload.newPassword = newPassword;
      }

      await strapiApi.updateProfile(token, payload);

      // Reload user profile in context to propagate changes
      await reloadUser();

      setSuccessMsg('¡Perfil actualizado con éxito!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setIsConfirmModalOpen(false); // Close modal on success
    } catch (err: any) {
      setModalErrorMsg(err.message || 'Contraseña incorrecta o error al actualizar.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Breadcrumb / Header */}
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Mi Perfil</h2>
          <p className="text-sm text-slate-500">Gestiona tu información personal y de seguridad</p>
        </div>
        <Link href="/campus">
          <Button variant="ghost" iconName="chevronLeft" >
            Volver al Inicio
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column - Profile Card */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm flex flex-col items-center text-center relative overflow-hidden">
            {/* Top decorative gradient band */}
            <div className="absolute top-0 left-0 w-full h-24 bg-gradient-to-r from-info-main to-seidor-main opacity-90" />

            {/* Avatar Container */}
            <div className="relative mt-10 mb-4 z-10">
              <div className="w-24 h-24 rounded-full bg-white p-1 shadow-md">
                <div className="w-full h-full rounded-full bg-gradient-to-br from-info-main to-seidor-main text-white flex items-center justify-center text-3xl font-extrabold shadow-inner select-none">
                  {userInitials}
                </div>
              </div>
            </div>

            <div className="z-10 mt-2">
              <h3 className="text-xl font-bold text-slate-800">{displayName}</h3>
              <p className="text-xs font-semibold text-slate-400 mt-0.5">ESTUDIANTE</p>
            </div>

            <div className="w-full border-t border-slate-100 mt-6 pt-6 space-y-4 text-left">
              <div>
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Workspace</p>
                <div className="flex items-center gap-2 mt-1">
                  {user.workspace?.logo?.url && (
                    <img
                      src={user.workspace.logo.url.startsWith('http') ? user.workspace.logo.url : `http://localhost:1337${user.workspace.logo.url}`}
                      alt="Logo"
                      className="h-5 object-contain"
                    />
                  )}
                  <span className="text-sm font-semibold text-slate-700">
                    {user.workspace?.nombre || 'General'}
                  </span>
                </div>
              </div>

              <div>
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Correo Electrónico</p>
                <p className="text-sm font-medium text-slate-600 break-all mt-0.5">{user.email}</p>
              </div>

              {user.Exp !== undefined && (
                <div className="bg-slate-50 rounded-2xl p-4 flex items-center justify-between border border-slate-100 mt-2">
                  <div className="flex items-center gap-2.5">
                    <CaralIcon name="bolt" size={20} color="currentColor" classname="text-yellow-500 shrink-0" />
                    <span className="text-xs font-bold text-slate-600">Puntos de Experiencia</span>
                  </div>
                  <span className="text-lg font-black text-info-main">{user.Exp} Exp</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column - Settings Form */}
        <div className="lg:col-span-8">
          <div className="bg-white border border-slate-100 rounded-3xl p-6 md:p-8 shadow-sm space-y-6">
            <div>
              <h3 className="text-lg font-bold text-slate-800">Ajustes de Perfil</h3>
              <p className="text-xs text-slate-400 mt-0.5">Modifica tu nombre real y contraseña</p>
            </div>

            {errorMsg && (
              <div className="bg-red-50 border border-red-100 text-red-700 px-4 py-3 rounded-2xl text-xs font-semibold flex items-center gap-2 animate-fade-in">
                <CaralIcon name="xCircle" size={16} color="currentColor" classname="text-red-500 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="bg-green-50 border border-green-100 text-green-700 px-4 py-3 rounded-2xl text-xs font-semibold flex items-center gap-2 animate-fade-in">
                <CaralIcon name="check" size={16} color="currentColor" classname="text-green-500 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <form onSubmit={handlePreSubmit} className="space-y-6">
              {/* Personal Data Section */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Datos Personales</h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600 ml-1">Nombre</label>
                    <input
                      type="text"
                      value={nombre}
                      onChange={(e) => setNombre(e.target.value)}
                      placeholder="Ingresa tu nombre"
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all text-sm text-slate-700 placeholder:text-slate-400"
                      disabled={isSubmitting}
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600 ml-1">Apellido</label>
                    <input
                      type="text"
                      value={apellido}
                      onChange={(e) => setApellido(e.target.value)}
                      placeholder="Ingresa tu apellido"
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all text-sm text-slate-700 placeholder:text-slate-400"
                      disabled={isSubmitting}
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Password Section */}
              <div className="space-y-4 pt-4 border-t border-slate-100">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Cambiar Contraseña (Opcional)</h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600 ml-1">Nueva Contraseña</label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Min. 6 caracteres"
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all text-sm text-slate-700 placeholder:text-slate-400"
                      disabled={isSubmitting}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600 ml-1">Confirmar Nueva Contraseña</label>
                    <input
                      type="password"
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      placeholder="Repite tu nueva contraseña"
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all text-sm text-slate-700 placeholder:text-slate-400"
                      disabled={isSubmitting}
                    />
                  </div>
                </div>
              </div>

              {/* Footer Buttons */}
              <div className="flex items-center gap-3 pt-6 border-t border-slate-100">
                <Button
                  variant="info"
                  disabled={isSubmitting}
                  style={{ minWidth: '140px' }}
                >
                  Guardar Cambios
                </Button>

                <Link href="/campus" style={{ textDecoration: 'none' }}>
                  <Button
                    variant="ghost"
                    disabled={isSubmitting}
                  >
                    Cancelar
                  </Button>
                </Link>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Security Confirmation Modal */}
      {isConfirmModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 md:p-8 max-w-md w-full flex flex-col gap-5 relative animate-scale-up font-sans">

            {/* Close button */}
            <button
              onClick={() => {
                if (!isSubmitting) {
                  setIsConfirmModalOpen(false);
                  setModalErrorMsg(null);
                }
              }}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-600 hover:bg-slate-100 p-1.5 rounded-lg transition-colors flex items-center justify-center"
              disabled={isSubmitting}
            >
              <CaralIcon name="x" size={20} color="currentColor" classname="text-slate-400" />
            </button>

            {/* Modal Header */}
            <div className="flex flex-col gap-1 items-center text-center">
              <div className="bg-indigo-50 p-3 rounded-full text-indigo-600 mb-2">
                <CaralIcon name="lock" size={28} color="currentColor" classname="text-indigo-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-800">Confirmación de Seguridad</h3>
              <p className="text-slate-500 text-xs px-2 leading-relaxed">
                Por favor, ingresa tu contraseña actual para confirmar y aplicar los cambios en tu perfil.
              </p>
            </div>

            {/* Modal Error Messages */}
            {modalErrorMsg && (
              <div className="bg-red-50 border border-red-100 text-red-700 px-4 py-2.5 rounded-2xl text-[11px] font-semibold flex items-center gap-2 animate-fade-in">
                <CaralIcon name="xCircle" size={16} color="currentColor" classname="text-red-500 shrink-0" />
                <span>{modalErrorMsg}</span>
              </div>
            )}

            {/* Modal Form */}
            <form onSubmit={handleConfirmSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 ml-1">Contraseña Actual <span className="text-red-500">*</span></label>
                <input
                  ref={passwordInputRef}
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Escribe tu contraseña"
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all text-sm text-slate-700 placeholder:text-slate-400"
                  disabled={isSubmitting}
                  required
                />
              </div>

              {/* Action buttons */}
              <div className="flex gap-3 pt-3">
                <Button
                  variant="info"
                  disabled={isSubmitting}
                  style={{ flex: 1 }}
                >
                  {isSubmitting ? 'Verificando...' : 'Confirmar'}
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setIsConfirmModalOpen(false);
                    setModalErrorMsg(null);
                  }}
                  disabled={isSubmitting}
                  style={{ flex: 1 }}
                >
                  Cancelar
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
