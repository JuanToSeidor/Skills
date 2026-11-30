"use client";

import { mcpUrl } from "@/lib/backendUrl";
import { useEffect, useState } from "react";
import { Alert, Button, Chip, Table, Tabs, type Column } from "caralstable";
import { RoleGuard } from "@/components/RoleGuard";
import { useAuth } from "@/context/AuthContext";
import { strapiApi, type AiAssistToken, type NewAiAssistToken } from "@/lib/api";
import { ROLES } from "@/lib/roles";

const PAT_PLACEHOLDER = "<TU_PAT>";

const LIFESPAN_OPTIONS: { value: string; label: string }[] = [
  { value: "30", label: "30 días" },
  { value: "7", label: "7 días" },
  { value: "90", label: "90 días" },
  { value: "", label: "Sin vencimiento" },
];

const dateFormat = new Intl.DateTimeFormat("es", { day: "2-digit", month: "short", year: "numeric" });
const formatDate = (iso: string | null) => (iso ? dateFormat.format(new Date(iso)) : "-");
const isExpired = (token: AiAssistToken) => !!token.expiresAt && new Date(token.expiresAt).getTime() < Date.now();

/** Connection snippets per AI client. Each one uses Strapi's MCP server over HTTP with a Bearer token. */
const CLIENTS: { label: string; hint: string; snippet: (pat: string) => string }[] = [
  {
    label: "Claude Code",
    hint: "Ejecuta este comando en tu terminal. Luego usa /mcp dentro de Claude Code para comprobar la conexión.",
    snippet: (pat) => `claude mcp add --transport http skills ${mcpUrl()} \\\n  --header "Authorization: Bearer ${pat}"`,
  },
  {
    label: "Claude Desktop",
    hint: "Agrégalo en Configuración → Desarrollador → Editar configuración (claude_desktop_config.json) y reinicia la app. Necesita Node.js.",
    snippet: (pat) =>
      JSON.stringify(
        {
          mcpServers: {
            skills: {
              command: "npx",
              args: ["-y", "mcp-remote", mcpUrl(), "--header", "Authorization:${SKILLS_AUTH}"],
              env: { SKILLS_AUTH: `Bearer ${pat}` },
            },
          },
        },
        null,
        2,
      ),
  },
  {
    label: "Cursor",
    hint: "Agrégalo en ~/.cursor/mcp.json (o .cursor/mcp.json del proyecto).",
    snippet: (pat) =>
      JSON.stringify(
        { mcpServers: { skills: { url: mcpUrl(), headers: { Authorization: `Bearer ${pat}` } } } },
        null,
        2,
      ),
  },
  {
    label: "VS Code",
    hint: "Agrégalo en .vscode/mcp.json y usa el modo Agent de Copilot Chat.",
    snippet: (pat) =>
      JSON.stringify(
        { servers: { skills: { type: "http", url: mcpUrl(), headers: { Authorization: `Bearer ${pat}` } } } },
        null,
        2,
      ),
  },
];

const CAPABILITIES: { title: string; detail: string }[] = [
  { title: "Cursos", detail: "Listar, leer, crear, editar, publicar, despublicar y eliminar cursos." },
  { title: "Lecciones", detail: "Las mismas acciones sobre lecciones, incluidos sus juegos y contenido." },
  { title: "Marcas", detail: "Solo lectura, para asociar un curso a su marca." },
  { title: "Medios", detail: "Ver y organizar imágenes, videos y archivos de la mediateca." },
];

const EXAMPLE_PROMPTS = [
  "Lista los cursos en borrador y resume qué les falta para publicarse.",
  "Crea un curso «Introducción a Power BI» con 5 lecciones y una descripción corta para cada una.",
  "Revisa la ortografía del contenido de las lecciones del curso «Excel avanzado» y corrígela.",
  "Publica el curso «Onboarding» y todas sus lecciones.",
];

function Card({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-container p-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-neutral-900">{title}</h2>
        {description && <p className="text-neutral-800 text-sm">{description}</p>}
      </div>
      {children}
    </section>
  );
}

function CopyButton({ value, label = "Copiar" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked (insecure origin, permissions): the user can still select the text.
    }
  };

  return (
    <Button variant="ghost" size="sm" iconName={copied ? "check" : "copy"} hasBorder onClick={handleCopy}>
      {copied ? "Copiado" : label}
    </Button>
  );
}

/** An example prompt with a single button that copies it. */
function PromptItem({ prompt }: { prompt: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked (insecure origin, permissions): the user can still select the text.
    }
  };

  return (
    <li className="flex items-center gap-3 rounded-lg bg-neutral-900 py-2 pl-4 pr-2 text-sm text-neutral-400">
      <span className="flex-1">{prompt}</span>
      <Button
        variant="ghost"
        size="sm"
        isIconButton
        iconName={copied ? "check" : "copy"}
        title={copied ? "Copiado" : "Copiar"}
        aria-label={copied ? "Copiado" : "Copiar idea"}
        className="shrink-0 !text-success-main hover:!bg-white/10"
        onClick={handleCopy}
      />
    </li>
  );
}

function CodeBlock({ code }: { code: string }) {
  return (
    <div className="flex flex-col gap-2">
      <pre className="overflow-x-auto rounded-xl bg-slate-900 p-4 text-[13px] leading-relaxed text-slate-100">
        <code>{code}</code>
      </pre>
      <div className="flex justify-end">
        <CopyButton value={code} />
      </div>
    </div>
  );
}

function TokenStatus({ token }: { token: AiAssistToken }) {
  if (isExpired(token)) return <Chip variant="danger" label="Vencido" />;
  return <Chip variant="success" label="Activo" />;
}

export default function AiAssistPage() {
  const { token: jwt } = useAuth();
  const [tokens, setTokens] = useState<AiAssistToken[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [lifespan, setLifespan] = useState("30");
  const [isCreating, setIsCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [created, setCreated] = useState<NewAiAssistToken | null>(null);

  const [revokingId, setRevokingId] = useState<number | null>(null);
  const [clientIndex, setClientIndex] = useState(0);
  // Closing hides the warning until the next visit, so it keeps reminding about token safety.
  const [showWarning, setShowWarning] = useState(true);
  const handleCloseWarning = () => setShowWarning(false);

  useEffect(() => {
    if (!jwt) return;
    let cancelled = false;

    strapiApi
      .getAiAssistTokens(jwt)
      .then((data) => {
        if (!cancelled) setTokens(data);
      })
      .catch((err: Error) => {
        if (!cancelled) setLoadError(err.message);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [jwt]);

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!jwt) return;
    const trimmed = name.trim();
    if (!trimmed) {
      setFormError("Ponle un nombre al token, por ejemplo «Claude Code – mi laptop».");
      return;
    }

    setIsCreating(true);
    setFormError(null);
    try {
      const newToken = await strapiApi.createAiAssistToken(jwt, {
        name: trimmed,
        lifespanDays: lifespan ? Number(lifespan) : null,
      });
      setCreated(newToken);
      setTokens((current) => [newToken, ...current]);
      setName("");
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setIsCreating(false);
    }
  };

  const handleRevoke = async (target: AiAssistToken) => {
    if (!jwt) return;
    if (!window.confirm(`¿Revocar el token «${target.name}»? Los clientes de IA que lo usan perderán el acceso.`)) return;

    setRevokingId(target.id);
    try {
      await strapiApi.revokeAiAssistToken(jwt, target.id);
      setTokens((current) => current.filter((t) => t.id !== target.id));
      if (created?.id === target.id) setCreated(null);
    } catch (err) {
      setLoadError((err as Error).message);
    } finally {
      setRevokingId(null);
    }
  };

  const columns: Column<AiAssistToken>[] = [
    {
      key: "name",
      header: "Nombre",
      render: (t) => <span className="font-medium text-neutral-900">{t.name}</span>,
    },
    { key: "status", header: "Estado", width: "120px", render: (t) => <TokenStatus token={t} /> },
    { key: "createdAt", header: "Creado", width: "130px", render: (t) => formatDate(t.createdAt) },
    {
      key: "expiresAt",
      header: "Vence",
      width: "130px",
      render: (t) => (t.expiresAt ? formatDate(t.expiresAt) : "Nunca"),
    },
    {
      key: "lastUsedAt",
      header: "Último uso",
      width: "130px",
      render: (t) => (t.lastUsedAt ? formatDate(t.lastUsedAt) : "Sin uso"),
    },
    {
      key: "actions",
      header: "",
      width: "120px",
      render: (t) => (
        <Button
          variant="ghost"
          size="sm"
          iconName="trash"
          disabled={revokingId === t.id}
          onClick={(event) => {
            event.stopPropagation();
            handleRevoke(t);
          }}
        >
          {revokingId === t.id ? "Revocando…" : "Revocar"}
        </Button>
      ),
    },
  ];

  const client = CLIENTS[clientIndex];
  const pat = created?.accessKey ?? PAT_PLACEHOLDER;

  return (
    <RoleGuard allow={[ROLES.courseAdmin]}>
      <div className="flex flex-col gap-6 w-full max-w-5xl mx-auto">
        <div className="flex flex-col gap-1">
          <p className="text-neutral-800 text-sm font-medium">Administrador</p>
          <h1 className="text-2xl font-semibold text-neutral-900">AI assist</h1>
          <p className="text-neutral-800">
            Conecta un asistente de IA (Claude, Cursor, Copilot…) a Skills mediante MCP para crear y editar cursos y
            lecciones conversando con él.
          </p>
        </div>

        {showWarning && (
          <Alert
            variant="warning"
            title="Buenas prácticas de seguridad"
            description="Trata el token como una contraseña: no lo compartas ni lo subas a un repositorio. Los cambios que haga la IA se aplican de verdad (incluido publicar y eliminar), así que revisa lo que te propone antes de aceptarlo. Si dejas de ser administrador de cursos, tus tokens dejan de funcionar automáticamente."
            onClose={handleCloseWarning}
            // caralstable's Alert is always `fixed` (a floating notice); keep this one inline in the page flow.
            // Its status icon gets both text-neutral-100 and text-warning-main, and the latter wins in
            // caralstable's CSS, so the icon is drawn orange on the orange block: force the light color.
            className="!static !z-auto !w-full !max-w-none md:!w-full !shadow-none [&_.animate-scale-up]:!text-neutral-100"
          />
        )}

        <Card
          title="1. Servidor MCP de Skills"
          description="MCP (Model Context Protocol) es el estándar con el que los asistentes de IA usan herramientas externas. Skills expone un servidor MCP por HTTP."
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <code className="flex-1 break-all rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-neutral-900">
              {mcpUrl()}
            </code>
            <CopyButton value={mcpUrl()} label="Copiar URL" />
          </div>
          <ul className="flex flex-col gap-1 text-sm text-neutral-800">
            <li>
              <span className="font-medium text-neutral-900">Transporte:</span> HTTP (Streamable HTTP)
            </li>
            <li>
              <span className="font-medium text-neutral-900">Autenticación:</span> cabecera{" "}
              <code className="rounded bg-slate-100 px-1">Authorization: Bearer &lt;TU_PAT&gt;</code>
            </li>
          </ul>
        </Card>

        <Card
          title="2. Tu token de acceso personal (PAT)"
          description="El token identifica al asistente como tú. Crea uno por cada cliente o equipo, así puedes revocarlos por separado."
        >
          <form onSubmit={handleCreate} className="flex flex-col gap-3 md:flex-row md:items-end">
            <label className="flex flex-1 flex-col gap-1 text-sm">
              <span className="font-medium text-neutral-900">Nombre</span>
              <input
                type="text"
                value={name}
                maxLength={80}
                onChange={(e) => setName(e.target.value)}
                placeholder="Claude Code – mi laptop"
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-neutral-900 outline-none focus:border-info-main"
              />
            </label>
            <label className="flex flex-col gap-1 text-sm md:w-48">
              <span className="font-medium text-neutral-900">Duración</span>
              <select
                value={lifespan}
                onChange={(e) => setLifespan(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-neutral-900 outline-none focus:border-info-main"
              >
                {LIFESPAN_OPTIONS.map((option) => (
                  <option key={option.label} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <Button type="submit" variant="info" iconName="key" disabled={isCreating}>
              {isCreating ? "Generando…" : "Generar token"}
            </Button>
          </form>

          {formError && <p className="text-sm text-red-600">{formError}</p>}

          {created && (
            <div className="flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4">
              <p className="text-sm font-medium text-amber-900">
                Copia tu token «{created.name}» ahora: no volverá a mostrarse. Si lo pierdes, revócalo y genera otro.
              </p>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <code className="flex-1 break-all rounded-lg border border-amber-200 bg-white px-3 py-2 text-xs text-neutral-900">
                  {created.accessKey}
                </code>
                <CopyButton value={created.accessKey} label="Copiar token" />
              </div>
              <p className="text-xs text-amber-900">
                Las configuraciones del paso 3 ya incluyen este token mientras no salgas de esta página.
              </p>
            </div>
          )}

          {isLoading ? (
            <p className="text-neutral-800 text-sm">Cargando tokens…</p>
          ) : loadError ? (
            <p className="text-sm text-red-600">{loadError}</p>
          ) : tokens.length === 0 ? (
            <p className="text-neutral-800 text-sm">Todavía no tienes tokens.</p>
          ) : (
            <Table data={tokens} columns={columns} hasBorder />
          )}
        </Card>

        <Card title="3. Conecta tu asistente" description="Elige tu cliente y copia la configuración.">
          <Tabs tabs={CLIENTS.map((c) => ({ label: c.label }))} activeIndex={clientIndex} onChange={setClientIndex} />
          <p className="text-sm text-neutral-800">{client.hint}</p>
          <CodeBlock code={client.snippet(pat)} />
          {!created && (
            <p className="text-xs text-neutral-800">
              Reemplaza <code className="rounded bg-slate-100 px-1">{PAT_PLACEHOLDER}</code> por tu token. Genera uno en
              el paso 2 y se completará automáticamente.
            </p>
          )}
        </Card>

        <Card
          title="Qué puede hacer la IA"
          description="El asistente tiene los mismos alcances que tú como administrador de cursos, nada más."
        >
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {CAPABILITIES.map((c) => (
              <div key={c.title} className="rounded-xl border border-slate-200 p-4">
                <p className="font-medium text-neutral-900">{c.title}</p>
                <p className="text-sm text-neutral-800">{c.detail}</p>
              </div>
            ))}
          </div>
          <p className="text-sm text-neutral-800">
            No tiene acceso a usuarios, inscripciones, certificados emitidos, workspaces ni rankings.
          </p>

          <div className="flex flex-col gap-2">
            <p className="font-medium text-neutral-900">Ideas para empezar</p>
            <ul className="flex flex-col gap-2">
              {EXAMPLE_PROMPTS.map((prompt) => (
                <PromptItem key={prompt} prompt={prompt} />
              ))}
            </ul>
          </div>
        </Card>
      </div>
    </RoleGuard>
  );
}
