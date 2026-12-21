import { apiUrl } from "@/lib/backendUrl";
import type { Game, LessonType } from './lessonGames';
import type { CertificateConfig } from './certificateConfig';
import type { CourseRules } from './courseRules';
import type { ImportMode, ImportSummary } from './courseFile';

/** A course file the backend rejected; `errores` lists every problem with where it is. */
export class CourseImportError extends Error {
  constructor(public errores: string[]) {
    super('El archivo tiene errores.');
    this.name = 'CourseImportError';
  }
}



/** A personal access token for the MCP server, as listed by the backend (the key is never listed). */
export interface AiAssistToken {
  id: number;
  name: string;
  description: string;
  lifespanDays: number | null;
  expiresAt: string | null;
  lastUsedAt: string | null;
  createdAt: string;
}

/** Returned once, right after creating a token: the backend stores it hashed. */
export interface NewAiAssistToken extends AiAssistToken {
  accessKey: string;
}

export interface Workspace {
  id: number;
  documentId: string;
  nombre: string;
  slug: string;
  /** Extended logo (expanded sidebar, login, home). */
  logo?: {
    url: string;
  };
  /** Square logo for the collapsed sidebar. */
  logoCompacto?: {
    url: string;
  } | null;
  banner?: {
    url: string;
  };
  /** Theme colors as #RRGGBB; null keeps the platform default. */
  colorAcento?: string | null;
  colorPrincipal?: string | null;
  /** Logo heights in px in the sidebar (see lib/logoSize.ts); null keeps the default. */
  logoAlto?: number | null;
  logoCompactoAlto?: number | null;
}

export interface LoginResponse {
  jwt: string;
  user: {
    id: number;
    username: string;
    email: string;
    provider: string;
    confirmed: boolean;
    blocked: boolean;
    createdAt: string;
    updatedAt: string;
    Exp?: number;
    workspace?: Workspace;
  };
}

export interface User {
  id: number;
  username: string;
  email: string;
  provider: string;
  confirmed: boolean;
  blocked: boolean;
  nombre?: string;
  apellido?: string;
  Exp?: number;
  workspace?: Workspace;
  cursos?: any[];
  /** users-permissions role, returned by /users/me. `type` is the stable key (e.g. "course_admin"). */
  role?: { name: string; type: string } | null;
  /** Signed in with a temporary password set by the workspace admin: must choose their own. */
  mustChangePassword?: boolean;
}

export interface HelpItem {
  id: number;
  documentId: string;
  Title: string;
  Content: string;
  Order?: number;
  Padre?: HelpItem | null;
}

export interface Certificate {
  id: number;
  documentId: string;
  codigo: string;
  fecha: string;
  marca?: string;
  imagen?: {
    url: string;
  } | null;
  user?: {
    id: number;
    username: string;
    nombre?: string;
    apellido?: string;
    workspace?: {
      nombre: string;
      slug: string;
      logo?: { url: string };
    };
  };
  curso?: {
    id: number;
    Titulo: string;
    DescripcionCorta?: string;
    Miniatura?: { url: string };
    Certificado?: { url: string } | null;
    /** Certificate texts and visibility flags; read it with resolveCertificateConfig(). */
    CertificadoConfig?: unknown;
    marca?: {
      Nombre: string;
      LogoLight?: { url: string } | null;
      LogoDark?: { url: string } | null;
      Icon?: string;
      Page?: string;
    } | null;
  };
}

/** Course as listed in the campus course admin (GET /admin/cursos). */
export interface AdminCourse {
  id: number;
  documentId: string;
  titulo: string;
  descripcionCorta: string;
  /** `url` is a card-sized version, `thumbnailUrl` the small one for lists. */
  miniatura: { url: string; thumbnailUrl: string; alt: string } | null;
  /** Same meaning as in the Strapi admin. */
  status: 'draft' | 'published' | 'modified';
  updatedAt: string;
  /** Top-level lessons (modules) of the course. */
  modulos: number;
  /** Lessons inside the modules (submodules). */
  lecciones: number;
}

export interface Marca {
  id: number;
  documentId: string;
  Nombre: string;
  /** Caral icon/brand name, e.g. "Snowflake". */
  Icon?: string | null;
  LogoLight?: { url: string } | null;
  LogoDark?: { url: string } | null;
}

/** An issued certificate as the campus course admin sees it (GET /admin/certificados). */
export interface AdminCertificado {
  id: number;
  documentId: string;
  codigo: string;
  fecha: string;
  curso: { documentId: string; titulo: string } | null;
  alumno: { nombre: string; email: string; workspace: string | null } | null;
}

export interface AdminCertificadosQuery {
  start: number;
  limit: number;
  sort: { key: 'fecha' | 'codigo' | 'alumno' | 'curso' | 'workspace'; direction: 'asc' | 'desc' };
  /** Course documentIds. */
  cursos: string[];
  /** Workspace documentIds, or ADMIN_NO_WORKSPACE for students without one. */
  workspaces: string[];
  q: string;
  signal?: AbortSignal;
}

export interface AdminCertificadosPage {
  data: AdminCertificado[];
  total: number;
  hasMore: boolean;
}

export interface AdminFilterOption {
  value: string;
  label: string;
  count: number;
}

export interface AdminCertificadoFilters {
  total: number;
  cursos: AdminFilterOption[];
  workspaces: AdminFilterOption[];
}

/** A user of the admin's workspace (GET /workspace-admin/usuarios). */
export interface WorkspaceUser {
  id: number;
  nombre: string;
  apellido: string;
  email: string;
  /** Workspace admins are managed from Strapi and cannot be edited here. */
  esAdmin: boolean;
  /** Has not signed in and replaced the temporary password yet. */
  pendiente: boolean;
  bloqueado: boolean;
  /** Courses started. */
  cursos: number;
  certificados: number;
  createdAt: string;
}

/** A published course as the workspace admin sees it (GET /workspace-admin/cursos). */
export interface WorkspaceCourse {
  documentId: string;
  titulo: string;
  descripcionCorta: string;
  nivel: string | null;
  /** Brand name, e.g. "Crestone". */
  marca: string | null;
  miniatura: { url: string; alt: string } | null;
  /** Visible to the workspace's users. */
  habilitado: boolean;
  /** Users of the workspace who started it. */
  alumnos: number;
}

/** Branding of the admin's workspace (GET/PUT /workspace-admin/personalizacion). */
export interface WorkspaceBranding {
  nombre: string;
  slug: string;
  colorAcento: string | null;
  colorPrincipal: string | null;
  logoAlto: number | null;
  logoCompactoAlto: number | null;
  logo: { url: string; mime: string; name: string } | null;
  logoCompacto: { url: string; mime: string; name: string } | null;
  banner: { url: string; mime: string; name: string } | null;
}

export interface WorkspaceBrandingInput {
  nombre: string;
  slug: string;
  colorAcento: string | null;
  colorPrincipal: string | null;
  logoAlto: number | null;
  logoCompactoAlto: number | null;
  /** Remove the saved image (when no new file replaces it). */
  quitarLogo: boolean;
  quitarLogoCompacto: boolean;
  quitarBanner: boolean;
}

export interface WorkspaceBrandingFiles {
  logo: File | null;
  logoCompacto: File | null;
  banner: File | null;
}

/** GET /workspace-admin/resumen: a student's progress in one started course. */
export interface WorkspaceStudentCourse {
  documentId: string;
  titulo: string;
  lecciones: number;
  completadas: number;
  /** 0–100. */
  progreso: number;
  segundos: number;
  /** Date of the certificate, when finished. */
  certificado: string | null;
}

export interface WorkspaceStudentSummary {
  id: number;
  nombre: string;
  apellido: string;
  email: string;
  estado: 'activo' | 'pendiente' | 'bloqueado';
  ultimaActividad: string | null;
  exp: number;
  leccionesCompletadas: number;
  segundosEstudio: number;
  certificados: number;
  progresoPromedio: number | null;
  cursos: WorkspaceStudentCourse[];
}

export interface WorkspaceCourseSummary {
  documentId: string;
  titulo: string;
  habilitado: boolean;
  lecciones: number;
  alumnos: number;
  terminados: number;
  progresoPromedio: number | null;
  segundosPromedio: number | null;
}

/** Learning summary of the admin's workspace (dashboard). */
export interface WorkspaceSummary {
  generadoEn: string;
  totales: {
    alumnos: number;
    activos7: number;
    activos30: number;
    pendientes: number;
    bloqueados: number;
    cursosHabilitados: number;
    leccionesCompletadas: number;
    segundosEstudio: number;
    certificados: number;
    progresoPromedio: number | null;
  };
  cursos: WorkspaceCourseSummary[];
  alumnos: WorkspaceStudentSummary[];
  /** Last 12 months, oldest first ("YYYY-MM"). */
  certificadosPorMes: { mes: string; total: number }[];
}

export interface WorkspaceUserInput {
  nombre: string;
  apellido: string;
  email: string;
}

/** Workspace filter value for students without a workspace (same as the backend). */
export const ADMIN_NO_WORKSPACE = '__none__';

/** A brand as the campus brand admin sees it (GET /admin/marcas). */
export interface AdminMarca {
  id: number;
  documentId: string;
  nombre: string;
  /** Caral icon/brand name, e.g. "Crestone". Empty when not set. */
  icon: string;
  /** Product page URL. Empty when not set. */
  page: string;
  logoLight: { url: string; mime: string; name: string } | null;
  logoDark: { url: string; mime: string; name: string } | null;
  updatedAt: string;
}

/** Brand form: new logos are sent as files; `quitar*` removes a saved logo. */
export interface AdminMarcaInput {
  nombre: string;
  icon: string;
  page: string;
  quitarLogoLight?: boolean;
  quitarLogoDark?: boolean;
}

export interface AdminMarcaFiles {
  logoLight?: File | null;
  logoDark?: File | null;
}

async function sendMarcaForm(
  token: string,
  method: 'POST' | 'PUT',
  url: string,
  input: AdminMarcaInput,
  files: AdminMarcaFiles,
  fallbackError: string,
): Promise<AdminMarca> {
  const body = new FormData();
  body.append('data', JSON.stringify(input));
  if (files.logoLight) body.append('logoLight', files.logoLight);
  if (files.logoDark) body.append('logoDark', files.logoDark);

  const response = await fetch(url, { method, headers: { Authorization: `Bearer ${token}` }, body });
  const json = await response.json().catch(() => null);
  if (!response.ok) throw new Error(json?.error?.message || fallbackError);
  return json.data as AdminMarca;
}

/** Body of POST /admin/cursos. */
export interface NewCourseInput {
  titulo: string;
  descripcionCorta: string;
  /** Markdown, stored in the course "Contenido" field. */
  contenido: string;
  /** documentId of the brand, or null. */
  marca: string | null;
  estado: 'draft' | 'published';
  certificadoConfig: CertificateConfig;
  /** General tab rules. */
  reglas: CourseRules;
  /** Only when editing: remove the saved file of these fields. */
  quitar?: { miniatura?: boolean; video?: boolean; certificado?: boolean };
}

/** A file already stored in Strapi. */
export interface StoredMedia {
  url: string;
  mime: string;
  name: string;
}

/** GET /admin/cursos/:documentId */
export interface AdminCourseDetail {
  id: number;
  documentId: string;
  titulo: string;
  descripcionCorta: string;
  contenido: string;
  /** Raw saved value; read it with resolveCertificateConfig(). */
  certificadoConfig: unknown;
  /** Raw saved rules; read them with resolveCourseRules(). */
  reglas: unknown;
  marca: string | null;
  status: AdminCourse['status'];
  miniatura: StoredMedia | null;
  video: StoredMedia | null;
  certificado: StoredMedia | null;
}

/** GET /admin/cursos/:documentId/lecciones — flat; `padre` links a submodule to its module. */
export interface AdminLesson {
  id: number;
  documentId: string;
  titulo: string;
  descripcion: string;
  contenido: string;
  orden: number | null;
  /** documentId of the parent lesson; null for a module (top-level lesson). */
  padre: string | null;
  /** Saved type, or the backend's guess for lessons made before types existed. */
  tipo: LessonType;
  video: StoredMedia | null;
  /** Games of the lesson (Juego dynamic zone), in order: shown as its subsections. */
  juegos: AdminLessonGame[];
  status: AdminCourse['status'];
}

/** GET /admin/cursos/:documentId/lecciones/:lessonId — one lesson for the submodule editor. */
export interface AdminLessonDetail {
  documentId: string;
  titulo: string;
  tipo: LessonType;
  padre: string | null;
  contenido: string;
  video: StoredMedia | null;
  juegos: Game[];
  status: AdminCourse['status'];
}

/** Body of a lesson create/update; fields left out are not changed. */
export interface LessonInput {
  titulo?: string;
  tipo?: LessonType;
  /** Parent module (create only). */
  padre?: string | null;
  contenido?: string;
  quitarVideo?: boolean;
  /** Replaces every game of the lesson. */
  juegos?: Game[];
}

/** Files of a lesson save: its video, and new voice-overs by game index. */
export interface LessonFiles {
  video?: File | null;
  audios?: Map<number, File>;
}

export interface AdminLessonGame {
  /** Component id inside the dynamic zone. */
  id: number;
  /** Component uid, e.g. "juegos.multiple-choice". */
  tipo: string;
  titulo: string;
  subtitulo: string;
}

export interface NewCourseFiles {
  miniatura?: File | null;
  video?: File | null;
  certificado?: File | null;
}

export interface ProgressResponse {
  success: boolean;
  completedLessons: string[];
  studyTime: Record<string, number>;
  exp: number;
  bolts: number;
}

/** Lives of the user in one section (top-level lesson), as computed by the server. */
export interface LivesState {
  section: string;
  hearts: number;
  maxHearts: number;
  freeRechargesToday: number;
  maxFreeRecharges: number;
  bolts: number;
  heartPackSize: number;
  heartPackCost: number;
  recharged?: boolean;
  reason?: 'full' | 'daily_limit';
  bought?: boolean;
}

async function livesRequest(token: string, section: string, action: '' | 'lose' | 'recharge' | 'buy'): Promise<LivesState> {
  const path = `${apiUrl()}/lives/${encodeURIComponent(section)}${action ? `/${action}` : ''}`;
  const response = await fetch(path, {
    method: action ? 'POST' : 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });
  const json = await response.json().catch(() => null);
  if (!response.ok) {
    const error = new Error(json?.error?.message || 'Failed to update lives') as Error & { state?: LivesState };
    if (json && typeof json.hearts === 'number') error.state = json as LivesState;
    throw error;
  }
  return json as LivesState;
}

/** Multipart body shared by course create and update: `data` (JSON) plus the new files. */
async function sendCourseForm(
  token: string,
  method: 'POST' | 'PUT',
  url: string,
  input: NewCourseInput,
  files: NewCourseFiles,
  fallbackError: string
): Promise<{ id: number; documentId: string }> {
  const body = new FormData();
  body.append('data', JSON.stringify(input));
  if (files.miniatura) body.append('miniatura', files.miniatura);
  if (files.video) body.append('video', files.video);
  if (files.certificado) body.append('certificado', files.certificado);

  const response = await fetch(url, { method, headers: { Authorization: `Bearer ${token}` }, body });
  const json = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(json?.error?.message || fallbackError);
  }
  return json.data;
}

export const strapiApi = {
  // Lives are stored and validated by the server, per section
  getLives: (token: string, section: string) => livesRequest(token, section, ''),
  loseLife: (token: string, section: string) => livesRequest(token, section, 'lose'),
  rechargeLives: (token: string, section: string) => livesRequest(token, section, 'recharge'),
  buyLives: (token: string, section: string) => livesRequest(token, section, 'buy'),

  // Penalty for skipping the training: resets the course progress, its lives and the Bolts
  async resetCourse(token: string, courseId: string): Promise<ProgressResponse> {
    const response = await fetch(`${apiUrl()}/ranking/reset-course`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ courseId }),
    });
    if (!response.ok) {
      throw new Error('Failed to reset course');
    }
    return response.json();
  },

  // Login user
  async login(email: string, password: string): Promise<LoginResponse> {
    const response = await fetch(`${apiUrl()}/auth/local`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        identifier: email,
        password: password,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'Login failed');
    }

    return response.json();
  },

  // Get current user
  async getCurrentUser(token: string): Promise<User> {
    const response = await fetch(`${apiUrl()}/users/me`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch user');
    }

    return response.json();
  },

  // Logout
  logout(): void {
    // Strapi doesn't require a logout endpoint, just clear the token
    localStorage.removeItem('strapiToken');
    localStorage.removeItem('strapiUser');
  },

  // Register user
  async register(username: string, email: string, password: string): Promise<LoginResponse> {
    const response = await fetch(`${apiUrl()}/auth/local/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username,
        email,
        password,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'Registration failed');
    }

    return response.json();
  },

  // Get ranking list
  async getRanking(token: string): Promise<Array<{ id: number; username: string; Exp: number }>> {
    const response = await fetch(`${apiUrl()}/ranking`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch ranking');
    }

    return response.json();
  },

  // Get user progression (completed lessons and study time)
  /** All courses, drafts included. Only for the course_admin role. */
  async getAdminCourses(token: string): Promise<AdminCourse[]> {
    const response = await fetch(`${apiUrl()}/admin/cursos`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (!response.ok) {
      throw new Error('No se pudieron cargar los cursos');
    }
    const json = await response.json();
    return json.data as AdminCourse[];
  },

  /** Show (publish) or hide (unpublish) a course on the campus. Returns its new status (course_admin only). */
  async setAdminCourseVisibility(token: string, documentId: string, visible: boolean): Promise<AdminCourse['status']> {
    const response = await fetch(`${apiUrl()}/admin/cursos/${encodeURIComponent(documentId)}/visibilidad`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ visible }),
    });
    const json = await response.json().catch(() => null);
    if (!response.ok) throw new Error(json?.error?.message || 'No se pudo cambiar la visibilidad del curso');
    return json.data.status as AdminCourse['status'];
  },

  /** Delete a course and its lessons. Refused (409) when it has issued certificates (course_admin only). */
  async deleteAdminCourse(token: string, documentId: string): Promise<void> {
    const response = await fetch(`${apiUrl()}/admin/cursos/${encodeURIComponent(documentId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) {
      const json = await response.json().catch(() => null);
      throw new Error(json?.error?.message || 'No se pudo eliminar el curso');
    }
  },

  /** Create a course (course_admin only). Files are optional. */
  async createAdminCourse(token: string, input: NewCourseInput, files: NewCourseFiles): Promise<{ id: number; documentId: string }> {
    return sendCourseForm(token, 'POST', `${apiUrl()}/admin/cursos`, input, files, 'No se pudo crear el curso');
  },

  /** One course with everything the course editor needs (course_admin only). */
  async getAdminCourse(token: string, documentId: string): Promise<AdminCourseDetail> {
    const response = await fetch(`${apiUrl()}/admin/cursos/${encodeURIComponent(documentId)}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (response.status === 404) {
      throw new Error('El curso no existe o fue eliminado.');
    }
    if (!response.ok) {
      throw new Error('No se pudo cargar el curso');
    }
    const json = await response.json();
    return json.data as AdminCourseDetail;
  },

  async getAdminLessons(token: string, courseDocumentId: string): Promise<AdminLesson[]> {
    const response = await fetch(`${apiUrl()}/admin/cursos/${encodeURIComponent(courseDocumentId)}/lecciones`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (!response.ok) {
      throw new Error('No se pudieron cargar las lecciones del curso');
    }
    const json = await response.json();
    return json.data as AdminLesson[];
  },

  /** Changes a lesson's theory text and/or video. A lesson already on the campus is republished. */
  async updateAdminLesson(
    token: string,
    courseDocumentId: string,
    lessonDocumentId: string,
    input: LessonInput,
    files: LessonFiles = {},
  ): Promise<void> {
    await sendLessonForm(
      token,
      'PUT',
      `${apiUrl()}/admin/cursos/${encodeURIComponent(courseDocumentId)}/lecciones/${encodeURIComponent(lessonDocumentId)}`,
      input,
      files,
    );
  },

  /** Creates a lesson (a submodule of `input.padre`); returns its documentId. */
  async createAdminLesson(token: string, courseDocumentId: string, input: LessonInput, files: LessonFiles = {}): Promise<string> {
    const json = await sendLessonForm(
      token,
      'POST',
      `${apiUrl()}/admin/cursos/${encodeURIComponent(courseDocumentId)}/lecciones`,
      input,
      files,
    );
    return json.data.documentId as string;
  },

  async getAdminLesson(token: string, courseDocumentId: string, lessonDocumentId: string): Promise<AdminLessonDetail> {
    const response = await fetch(
      `${apiUrl()}/admin/cursos/${encodeURIComponent(courseDocumentId)}/lecciones/${encodeURIComponent(lessonDocumentId)}`,
      { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' },
    );
    if (response.status === 404) throw new Error('El submódulo no existe o fue eliminado.');
    if (!response.ok) throw new Error('No se pudo cargar el submódulo');
    const json = await response.json();
    return json.data as AdminLessonDetail;
  },

  /** Deletes a lesson and every lesson under it; returns the deleted documentIds. */
  /** One page of issued certificates, filtered and sorted by the server. course_admin: every workspace; workspace_admin: their own. */
  async getAdminCertificados(token: string, params: AdminCertificadosQuery): Promise<AdminCertificadosPage> {
    const search = new URLSearchParams({
      start: String(params.start),
      limit: String(params.limit),
      sort: `${params.sort.key}:${params.sort.direction}`,
    });
    if (params.cursos.length > 0) search.set('cursos', params.cursos.join(','));
    if (params.workspaces.length > 0) search.set('workspaces', params.workspaces.join(','));
    if (params.q) search.set('q', params.q);

    const response = await fetch(`${apiUrl()}/admin/certificados?${search}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
      signal: params.signal,
    });
    const json = await response.json().catch(() => null);
    if (!response.ok) throw new Error(json?.error?.message || 'No se pudieron cargar los certificados');
    return { data: json.data as AdminCertificado[], total: json.meta.total, hasMore: json.meta.hasMore };
  },

  /** Courses and workspaces that have certificates, with their counts, within the admin's scope. */
  async getAdminCertificadoFilters(token: string): Promise<AdminCertificadoFilters> {
    const response = await fetch(`${apiUrl()}/admin/certificados/filtros`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    const json = await response.json().catch(() => null);
    if (!response.ok) throw new Error(json?.error?.message || 'No se pudieron cargar los filtros');
    return json.data as AdminCertificadoFilters;
  },

  /** Every user of the admin's workspace (workspace_admin only). */
  /** Learning summary of the admin's workspace (workspace_admin only). */
  async getWorkspaceSummary(token: string): Promise<WorkspaceSummary> {
    const response = await fetch(`${apiUrl()}/workspace-admin/resumen`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    const json = await response.json().catch(() => null);
    if (!response.ok) throw new Error(json?.error?.message || 'No se pudo cargar el resumen');
    return json.data as WorkspaceSummary;
  },

  async getWorkspaceUsers(token: string): Promise<WorkspaceUser[]> {
    const response = await fetch(`${apiUrl()}/workspace-admin/usuarios`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    const json = await response.json().catch(() => null);
    if (!response.ok) throw new Error(json?.error?.message || 'No se pudieron cargar los usuarios');
    return json.data as WorkspaceUser[];
  },

  /** Create a student in the admin's workspace. The temporary password is only in this response. */
  async createWorkspaceUser(
    token: string,
    input: WorkspaceUserInput,
  ): Promise<{ user: WorkspaceUser; temporaryPassword: string }> {
    const response = await fetch(`${apiUrl()}/workspace-admin/usuarios`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const json = await response.json().catch(() => null);
    if (!response.ok) throw new Error(json?.error?.message || 'No se pudo crear el usuario');
    return json.data;
  },

  /** Edit the name and email of a student of the admin's workspace. */
  async updateWorkspaceUser(token: string, id: number, input: WorkspaceUserInput): Promise<WorkspaceUser> {
    const response = await fetch(`${apiUrl()}/workspace-admin/usuarios/${id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const json = await response.json().catch(() => null);
    if (!response.ok) throw new Error(json?.error?.message || 'No se pudo guardar el usuario');
    return json.data as WorkspaceUser;
  },

  /** Every published course, with whether it is enabled for the admin's workspace (workspace_admin only). */
  async getWorkspaceCourses(token: string): Promise<WorkspaceCourse[]> {
    const response = await fetch(`${apiUrl()}/workspace-admin/cursos`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    const json = await response.json().catch(() => null);
    if (!response.ok) throw new Error(json?.error?.message || 'No se pudieron cargar los cursos');
    return json.data as WorkspaceCourse[];
  },

  /** Enable or disable a course for the admin's workspace. Returns the resulting state. */
  async setWorkspaceCourseEnabled(token: string, documentId: string, habilitado: boolean): Promise<boolean> {
    const response = await fetch(`${apiUrl()}/workspace-admin/cursos/${encodeURIComponent(documentId)}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ habilitado }),
    });
    const json = await response.json().catch(() => null);
    if (!response.ok) throw new Error(json?.error?.message || 'No se pudo cambiar el curso');
    return json.data.habilitado as boolean;
  },

  /** Name, slug, colors and logos of the admin's workspace (workspace_admin only). */
  async getWorkspaceBranding(token: string): Promise<WorkspaceBranding> {
    const response = await fetch(`${apiUrl()}/workspace-admin/personalizacion`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    const json = await response.json().catch(() => null);
    if (!response.ok) throw new Error(json?.error?.message || 'No se pudo cargar la personalización');
    return json.data as WorkspaceBranding;
  },

  /** Save and publish the branding of the admin's workspace (workspace_admin only). */
  async updateWorkspaceBranding(
    token: string,
    input: WorkspaceBrandingInput,
    files: WorkspaceBrandingFiles,
  ): Promise<WorkspaceBranding> {
    const form = new FormData();
    form.append('data', JSON.stringify(input));
    if (files.logo) form.append('logo', files.logo);
    if (files.logoCompacto) form.append('logoCompacto', files.logoCompacto);
    if (files.banner) form.append('banner', files.banner);
    const response = await fetch(`${apiUrl()}/workspace-admin/personalizacion`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });
    const json = await response.json().catch(() => null);
    if (!response.ok) throw new Error(json?.error?.message || 'No se pudo guardar la personalización');
    return json.data as WorkspaceBranding;
  },

  /** Every brand, for the brand admin (course_admin only). */
  async getAdminMarcas(token: string): Promise<AdminMarca[]> {
    const response = await fetch(`${apiUrl()}/admin/marcas`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    const json = await response.json().catch(() => null);
    if (!response.ok) throw new Error(json?.error?.message || 'No se pudieron cargar las marcas');
    return json.data as AdminMarca[];
  },

  /** Create a brand; it is published right away (course_admin only). */
  async createAdminMarca(token: string, input: AdminMarcaInput, files: AdminMarcaFiles): Promise<AdminMarca> {
    return sendMarcaForm(token, 'POST', `${apiUrl()}/admin/marcas`, input, files, 'No se pudo crear la marca');
  },

  /** Edit a brand; the changes are published right away (course_admin only). */
  async updateAdminMarca(token: string, documentId: string, input: AdminMarcaInput, files: AdminMarcaFiles): Promise<AdminMarca> {
    return sendMarcaForm(
      token,
      'PUT',
      `${apiUrl()}/admin/marcas/${encodeURIComponent(documentId)}`,
      input,
      files,
      'No se pudo guardar la marca',
    );
  },

  /** MCP tokens of the logged-in course admin (course_admin only). */
  async getAiAssistTokens(token: string): Promise<AiAssistToken[]> {
    const response = await fetch(`${apiUrl()}/ai-assist/tokens`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    const json = await response.json().catch(() => null);
    if (!response.ok) throw new Error(json?.error?.message || 'No se pudieron cargar los tokens');
    return json.data as AiAssistToken[];
  },

  /** Create an MCP token. The access key is only in this response. */
  async createAiAssistToken(
    token: string,
    input: { name: string; lifespanDays: number | null },
  ): Promise<NewAiAssistToken> {
    const response = await fetch(`${apiUrl()}/ai-assist/tokens`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const json = await response.json().catch(() => null);
    if (!response.ok) throw new Error(json?.error?.message || 'No se pudo crear el token');
    return json.data as NewAiAssistToken;
  },

  /** Revoke an MCP token: AI clients using it lose access right away. */
  async revokeAiAssistToken(token: string, tokenId: number): Promise<void> {
    const response = await fetch(`${apiUrl()}/ai-assist/tokens/${tokenId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) {
      const json = await response.json().catch(() => null);
      throw new Error(json?.error?.message || 'No se pudo revocar el token');
    }
  },

  async deleteAdminLesson(token: string, courseDocumentId: string, lessonDocumentId: string): Promise<string[]> {
    const response = await fetch(
      `${apiUrl()}/admin/cursos/${encodeURIComponent(courseDocumentId)}/lecciones/${encodeURIComponent(lessonDocumentId)}`,
      { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } },
    );
    const json = await response.json().catch(() => null);
    if (!response.ok) throw new Error(json?.error?.message || 'No se pudo eliminar');
    return (json?.data?.eliminadas ?? []) as string[];
  },

  /** Sets Order = position + 1 on each lesson, in the given order (siblings of one level). */
  async reorderAdminLessons(token: string, courseDocumentId: string, orden: string[]): Promise<void> {
    const response = await fetch(`${apiUrl()}/admin/cursos/${encodeURIComponent(courseDocumentId)}/lecciones/orden`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ orden }),
    });
    if (!response.ok) {
      const json = await response.json().catch(() => null);
      throw new Error(json?.error?.message || 'No se pudo guardar el orden de los módulos');
    }
  },

  /** The course with all its lessons and games as one JSON file (no videos, images or audio). */
  async exportAdminCourse(token: string, courseDocumentId: string): Promise<unknown> {
    const response = await fetch(`${apiUrl()}/admin/cursos/${encodeURIComponent(courseDocumentId)}/exportar`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (!response.ok) throw new Error('No se pudo exportar el curso');
    const json = await response.json();
    return json.data;
  },

  /**
   * Imports a course file: into `courseDocumentId` (with `modo`), or as a new draft course when it is null.
   * `simular` only validates and returns what would be created. A file with problems throws
   * CourseImportError with every problem listed.
   */
  async importAdminCourse(
    token: string,
    courseDocumentId: string | null,
    options: { archivo: unknown; modo?: ImportMode; incluirCurso?: boolean; simular?: boolean },
  ): Promise<{ documentId?: string; resumen: ImportSummary }> {
    const url = courseDocumentId
      ? `${apiUrl()}/admin/cursos/${encodeURIComponent(courseDocumentId)}/importar`
      : `${apiUrl()}/admin/cursos/importar`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(options),
    });
    const json = await response.json().catch(() => null);
    if (!response.ok) {
      const errores = json?.error?.details?.errores;
      if (Array.isArray(errores)) throw new CourseImportError(errores);
      if (response.status === 413) throw new Error('El archivo es demasiado grande.');
      throw new Error(json?.error?.message || 'No se pudo importar el curso');
    }
    return json.data;
  },

  /** Save the edits of a course. Files that are not sent stay as they are, unless listed in `input.quitar`. */
  async updateAdminCourse(
    token: string,
    documentId: string,
    input: NewCourseInput,
    files: NewCourseFiles
  ): Promise<{ id: number; documentId: string }> {
    return sendCourseForm(
      token,
      'PUT',
      `${apiUrl()}/admin/cursos/${encodeURIComponent(documentId)}`,
      input,
      files,
      'No se pudo guardar el curso'
    );
  },

  /** Brands a course can belong to. */
  async getMarcas(token: string): Promise<Marca[]> {
    const response = await fetch(`${apiUrl()}/marcas?fields[0]=Nombre&fields[1]=Icon&populate[0]=LogoLight&populate[1]=LogoDark&sort=Nombre:asc&pagination[limit]=100`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) {
      throw new Error('No se pudieron cargar las marcas');
    }
    const json = await response.json();
    return json.data as Marca[];
  },

  async getProgress(token: string): Promise<{ completedLessons: string[]; studyTime: Record<string, number>; exp: number; bolts: number }> {
    const response = await fetch(`${apiUrl()}/ranking/progress`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch progression');
    }

    return response.json();
  },

  // Update user progression. XP and Bolts are granted by the server (once per newly
  // completed lesson); the response carries the authoritative progress and balances.
  async updateProgress(token: string, completedLessons: string[], studyTime: Record<string, number>): Promise<ProgressResponse & { expGained: number; boltsGained: number }> {
    const response = await fetch(`${apiUrl()}/ranking/progress`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ completedLessons, studyTime }),
    });

    if (!response.ok) {
      throw new Error('Failed to update progression');
    }

    return response.json();
  },

  // Start / assign a course to the user
  /** `courseId`: the documentId (preferred: the same for draft and published) or the numeric id. */
  async startCourse(token: string, courseId: number | string): Promise<{ success: boolean }> {
    const response = await fetch(`${apiUrl()}/ranking/start-course`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ courseId }),
    });

    if (!response.ok) {
      throw new Error('Failed to start course');
    }

    return response.json();
  },

  // Update user profile (nombre, apellido, password)
  async updateProfile(
    token: string,
    data: {
      nombre?: string;
      apellido?: string;
      currentPassword?: string;
      newPassword?: string;
    }
  ): Promise<{ success: boolean; user: User }> {
    const response = await fetch(`${apiUrl()}/ranking/update-profile`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || error.message || 'Failed to update profile');
    }

    return response.json();
  },

  // Get all help documentation items
  async getHelpItems(token: string): Promise<HelpItem[]> {
    const response = await fetch(`${apiUrl()}/helps?populate=Padre&pagination[limit]=100`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch help items');
    }

    const json = await response.json();
    return json.data || [];
  },

  // Verify a certificate using its unique code/hash (public route)
  async verifyCertificate(codigo: string): Promise<Certificate> {
    const response = await fetch(`${apiUrl()}/certificados/verify/${codigo}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || error.message || 'Error verifying certificate');
    }

    const json = await response.json();
    return json.data;
  },

  // Get all certificates for the authenticated user
  async getUserCertificates(token: string): Promise<Certificate[]> {
    const response = await fetch(`${apiUrl()}/certificados?populate[user][populate][workspace][populate][0]=logo&populate[user][populate][workspace][populate][1]=banner&populate[curso][populate][0]=Miniatura&populate[curso][populate][1]=Mapa&populate[curso][populate][2]=Certificado&populate[curso][populate][3]=marca&populate[curso][populate][4]=marca.LogoLight&populate[curso][populate][5]=marca.LogoDark&populate[imagen]=true`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch user certificates');
    }

    const json = await response.json();
    return json.data || [];
  },
};

async function sendLessonForm(token: string, method: 'POST' | 'PUT', url: string, input: LessonInput, files: LessonFiles) {
  const body = new FormData();
  body.append('data', JSON.stringify(input));
  if (files.video) body.append('video', files.video);
  files.audios?.forEach((file, index) => body.append(`audio_${index}`, file));
  const response = await fetch(url, { method, headers: { Authorization: `Bearer ${token}` }, body });
  const json = await response.json().catch(() => null);
  if (!response.ok) throw new Error(json?.error?.message || 'No se pudo guardar el submódulo');
  return json;
}
