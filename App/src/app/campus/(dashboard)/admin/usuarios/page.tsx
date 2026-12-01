"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { Button, Chip, Drawer, Table, type Column } from "caralstable";
import { RoleGuard } from "@/components/RoleGuard";
import { FIELD, Field } from "@/components/admin/course-editor/CourseGeneralPanel";
import { useAuth } from "@/context/AuthContext";
import { strapiApi, type WorkspaceUser, type WorkspaceUserInput } from "@/lib/api";
import { ROLES } from "@/lib/roles";

const EMPTY_FORM: WorkspaceUserInput = { nombre: "", apellido: "", email: "" };

const dateFormat = new Intl.DateTimeFormat("es", { day: "2-digit", month: "short", year: "numeric" });

const fullName = (u: WorkspaceUser) => [u.nombre, u.apellido].filter(Boolean).join(" ") || "Sin nombre";

/** Case- and accent-insensitive search text. */
const normalize = (value: string) => value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked (insecure origin, permissions): the admin can still select the text.
    }
  };

  return (
    <Button type="button" variant="ghost" size="sm" iconName={copied ? "check" : "copy"} hasBorder onClick={handleCopy}>
      {copied ? "Copiado" : "Copiar"}
    </Button>
  );
}

function StatusChip({ user }: { user: WorkspaceUser }) {
  if (user.bloqueado) return <Chip variant="danger" label="Bloqueado" />;
  if (user.pendiente) return <Chip variant="warning" label="Primer ingreso pendiente" />;
  return <Chip variant="success" label="Activo" />;
}

/** Shown once, right after creating a user: the backend does not keep the password in clear. */
function CreatedPanel({ user, password, onClose }: { user: WorkspaceUser; password: string; onClose: () => void }) {
  return (
    <div className="flex flex-col gap-5 p-5">
      <div className="flex flex-col gap-1">
        <p className="font-semibold text-neutral-900">{fullName(user)} ya puede ingresar al campus</p>
        <p className="text-sm text-neutral-800">
          Compártele su email y esta contraseña temporal. Al ingresar por primera vez deberá elegir una propia.
        </p>
      </div>

      <div className="flex flex-col gap-3 rounded-md border border-neutral-800/20 bg-neutral-400 p-4">
        <div className="flex flex-col gap-0.5">
          <span className="text-xs text-neutral-800">Email</span>
          <span className="break-all text-neutral-900">{user.email}</span>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-xs text-neutral-800">Contraseña temporal</span>
          <div className="flex items-center justify-between gap-3">
            <code className="select-all break-all font-mono text-lg text-neutral-900">{password}</code>
            <CopyButton value={password} />
          </div>
        </div>
      </div>

      <p className="text-sm text-warning-main">
        Esta contraseña no se volverá a mostrar. Cópiala antes de cerrar este panel.
      </p>

      <div className="flex justify-end">
        <Button type="button" variant="info" onClick={onClose}>
          Listo
        </Button>
      </div>
    </div>
  );
}

interface UserDrawerProps {
  /** null: closed. "new": create. Otherwise the user being edited. */
  target: WorkspaceUser | "new" | null;
  onClose: () => void;
  onSaved: (user: WorkspaceUser) => void;
}

function UserDrawer({ target, onClose, onSaved }: UserDrawerProps) {
  const { token } = useAuth();
  const ids = useId();
  const editing = target && target !== "new" ? target : null;
  // The page remounts the drawer (key) for each user, so the form starts from that user.
  const [values, setValues] = useState<WorkspaceUserInput>(() =>
    editing ? { nombre: editing.nombre, apellido: editing.apellido, email: editing.email } : EMPTY_FORM,
  );
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{ user: WorkspaceUser; password: string } | null>(null);

  const set = (patch: Partial<WorkspaceUserInput>) => setValues((current) => ({ ...current, ...patch }));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token) return;
    const input = { nombre: values.nombre.trim(), apellido: values.apellido.trim(), email: values.email.trim() };
    if (!input.nombre || !input.apellido || !input.email) {
      setError("Nombre, apellido y email son obligatorios.");
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      if (editing) {
        onSaved(await strapiApi.updateWorkspaceUser(token, editing.id, input));
        onClose();
      } else {
        const result = await strapiApi.createWorkspaceUser(token, input);
        onSaved(result.user);
        setCreated({ user: result.user, password: result.temporaryPassword });
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setIsSaving(false);
    }
  };

  const title = created ? "Usuario creado" : editing ? `Editar ${fullName(editing)}` : "Nuevo usuario";

  return (
    <Drawer
      isOpen={target !== null}
      // While the temporary password is on screen, only "Listo" closes the panel.
      onClose={isSaving || created ? () => {} : onClose}
      title={title}
      size="md"
      className="!w-full sm:!w-[480px] !min-w-0"
    >
      {created ? (
        <CreatedPanel user={created.user} password={created.password} onClose={onClose} />
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-5 p-5">
          <Field label="Nombre" htmlFor={`${ids}-nombre`}>
            <input
              id={`${ids}-nombre`}
              type="text"
              value={values.nombre}
              maxLength={100}
              disabled={isSaving}
              autoFocus
              onChange={(e) => set({ nombre: e.target.value })}
              className={`${FIELD} px-3 py-2`}
            />
          </Field>

          <Field label="Apellido" htmlFor={`${ids}-apellido`}>
            <input
              id={`${ids}-apellido`}
              type="text"
              value={values.apellido}
              maxLength={100}
              disabled={isSaving}
              onChange={(e) => set({ apellido: e.target.value })}
              className={`${FIELD} px-3 py-2`}
            />
          </Field>

          <Field label="Email" htmlFor={`${ids}-email`}>
            <input
              id={`${ids}-email`}
              type="email"
              value={values.email}
              maxLength={254}
              disabled={isSaving}
              onChange={(e) => set({ email: e.target.value })}
              placeholder="nombre@empresa.com"
              className={`${FIELD} px-3 py-2`}
            />
            <p className="text-xs text-neutral-800">El usuario ingresa al campus con este email.</p>
          </Field>

          {!editing && (
            <p className="text-sm text-neutral-800">
              Se generará una contraseña temporal que verás una sola vez. El usuario deberá cambiarla en su primer ingreso.
            </p>
          )}

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex justify-end gap-3">
            <Button type="button" variant="ghost" hasBorder onClick={onClose} disabled={isSaving}>
              Cancelar
            </Button>
            <Button type="submit" variant="info" iconName="save" disabled={isSaving}>
              {isSaving ? "Guardando…" : editing ? "Guardar cambios" : "Crear usuario"}
            </Button>
          </div>
        </form>
      )}
    </Drawer>
  );
}

export default function AdminUsuariosPage() {
  const { token, user } = useAuth();
  const [users, setUsers] = useState<WorkspaceUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [target, setTarget] = useState<WorkspaceUser | "new" | null>(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    strapiApi
      .getWorkspaceUsers(token)
      .then((data) => {
        if (!cancelled) setUsers(data);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const visible = useMemo(() => {
    const q = normalize(search.trim());
    if (!q) return users;
    return users.filter((u) => normalize(`${u.nombre} ${u.apellido} ${u.email}`).includes(q));
  }, [users, search]);

  const handleSaved = (saved: WorkspaceUser) => {
    setUsers((current) =>
      [...current.filter((u) => u.id !== saved.id), saved].sort((a, b) =>
        fullName(a).localeCompare(fullName(b), "es", { sensitivity: "base" }),
      ),
    );
  };

  const columns: Column<WorkspaceUser>[] = [
    {
      key: "nombre",
      header: "Usuario",
      render: (u) => (
        <div className="flex flex-col">
          <span className="flex items-center gap-2 font-medium text-neutral-900">
            {fullName(u)}
            {u.esAdmin && <Chip variant="info" label="Admin" />}
          </span>
          <span className="text-sm text-neutral-800">{u.email}</span>
        </div>
      ),
    },
    { key: "estado", header: "Estado", width: "230px", render: (u) => <StatusChip user={u} /> },
    {
      key: "cursos",
      header: "Cursos iniciados",
      width: "150px",
      align: "center",
      render: (u) => <span className="text-neutral-900">{u.cursos}</span>,
    },
    {
      key: "certificados",
      header: "Certificados",
      width: "130px",
      align: "center",
      render: (u) => <span className="text-neutral-900">{u.certificados}</span>,
    },
    {
      key: "createdAt",
      header: "Alta",
      width: "140px",
      render: (u) => <span className="text-neutral-800">{dateFormat.format(new Date(u.createdAt))}</span>,
    },
  ];

  const students = users.filter((u) => !u.esAdmin).length;

  return (
    <RoleGuard allow={[ROLES.workspaceAdmin]}>
      <div className="flex flex-col gap-6 w-full">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <p className="text-neutral-800 text-sm font-medium">Administrador</p>
            <h1 className="text-2xl font-semibold text-neutral-900">Usuarios</h1>
            <p className="text-neutral-800">
              Usuarios de {user?.workspace?.nombre || "tu workspace"}. Haz clic en un usuario para editarlo.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Nombre o email"
              aria-label="Buscar usuarios"
              className="h-10 w-64 rounded-md border border-neutral-800 bg-neutral-400 px-3 text-neutral-900 placeholder:text-neutral-800 focus:outline-none focus:ring-2 focus:ring-info-main/40"
            />
            <Button variant="info" size="lg" iconName="plus" onClick={() => setTarget("new")}>
              Nuevo usuario
            </Button>
          </div>
        </div>

        {isLoading ? (
          <p className="text-neutral-800">Cargando usuarios…</p>
        ) : error ? (
          <p className="text-red-600">{error}</p>
        ) : students === 0 && !search ? (
          <p className="text-neutral-800">Todavía no hay usuarios en tu workspace. Crea el primero con “Nuevo usuario”.</p>
        ) : (
          <>
            <p className="text-sm text-neutral-800">
              {search ? `${visible.length} de ${users.length} usuarios` : `${users.length} ${users.length === 1 ? "usuario" : "usuarios"}`}
            </p>
            {visible.length === 0 ? (
              <p className="text-neutral-800">Ningún usuario coincide con la búsqueda.</p>
            ) : (
              <Table
                data={visible}
                columns={columns}
                hasBorder
                className="!shadow-md"
                // Admins are managed from Strapi; only students are edited here.
                onRowClick={(u) => {
                  if (!u.esAdmin) setTarget(u);
                }}
              />
            )}
          </>
        )}
      </div>

      <UserDrawer
        key={target === null ? "closed" : target === "new" ? "new" : target.id}
        target={target}
        onClose={() => setTarget(null)}
        onSaved={handleSaved}
      />
    </RoleGuard>
  );
}
