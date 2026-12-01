'use client';

import { useState } from 'react';
import { Button } from 'caralstable';
import { useAuth } from '@/context/AuthContext';
import { strapiApi } from '@/lib/api';
import { FIELD, Field } from '@/components/admin/course-editor/CourseGeneralPanel';

const MIN_LENGTH = 6;

/**
 * Shown instead of the campus to a user who signed in with the temporary password their
 * workspace admin created: they must choose their own password before going on.
 */
export function ForcePasswordChange() {
  const { user, token, reloadUser, logout } = useAuth();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!current) return setError('Ingresa la contraseña temporal que te dieron.');
    if (next.length < MIN_LENGTH) return setError(`La nueva contraseña debe tener al menos ${MIN_LENGTH} caracteres.`);
    if (next !== confirm) return setError('Las contraseñas nuevas no coinciden.');
    if (next === current) return setError('La nueva contraseña debe ser distinta de la temporal.');
    if (!token) return;

    setIsSaving(true);
    try {
      await strapiApi.updateProfile(token, { currentPassword: current, newPassword: next });
      // The profile now has mustChangePassword=false, so the campus shows up.
      await reloadUser();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <form
        onSubmit={handleSubmit}
        className="flex w-full max-w-md flex-col gap-5 rounded-2xl border border-slate-100 bg-container p-8 shadow-md"
      >
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold text-neutral-900">
            Hola{user?.nombre ? `, ${user.nombre}` : ''}
          </h1>
          <p className="text-neutral-800">
            Estás usando una contraseña temporal. Elige tu propia contraseña para continuar.
          </p>
        </div>

        <Field label="Contraseña temporal" htmlFor="fpc-current">
          <input
            id="fpc-current"
            type="password"
            autoComplete="current-password"
            value={current}
            disabled={isSaving}
            autoFocus
            onChange={(e) => setCurrent(e.target.value)}
            className={`${FIELD} px-3 py-2`}
          />
        </Field>

        <Field label="Nueva contraseña" htmlFor="fpc-new">
          <input
            id="fpc-new"
            type="password"
            autoComplete="new-password"
            value={next}
            disabled={isSaving}
            onChange={(e) => setNext(e.target.value)}
            placeholder={`Mínimo ${MIN_LENGTH} caracteres`}
            className={`${FIELD} px-3 py-2`}
          />
        </Field>

        <Field label="Confirmar nueva contraseña" htmlFor="fpc-confirm">
          <input
            id="fpc-confirm"
            type="password"
            autoComplete="new-password"
            value={confirm}
            disabled={isSaving}
            onChange={(e) => setConfirm(e.target.value)}
            className={`${FIELD} px-3 py-2`}
          />
        </Field>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex justify-between gap-3">
          <Button type="button" variant="ghost" onClick={logout} disabled={isSaving}>
            Cerrar sesión
          </Button>
          <Button type="submit" variant="info" disabled={isSaving}>
            {isSaving ? 'Guardando…' : 'Guardar y continuar'}
          </Button>
        </div>
      </form>
    </div>
  );
}
