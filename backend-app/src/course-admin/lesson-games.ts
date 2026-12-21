/**
 * Lesson types and games (Juego dynamic zone) for the campus course admin.
 *
 * The editor works with a plain shape per game ("admin game") that mirrors the Strapi
 * components; this file converts both ways and validates what the client sends.
 */

export const LESSON_TYPES = ['juego', 'documentacion', 'sandbox'] as const;
export type LessonType = (typeof LESSON_TYPES)[number];

/** Components each lesson type may hold. */
export const GAME_TYPES_BY_LESSON: Record<LessonType, string[]> = {
  juego: ['juegos.multiple-choice', 'juegos.matching', 'juegos.time-attack', 'juegos.fill-blanks'],
  documentacion: [],
  sandbox: ['juegos.crestone-simulation'],
};

/** Populate for the Juego dynamic zone with every nested component the editor needs. */
export const JUEGO_POPULATE = {
  on: {
    'juegos.multiple-choice': { populate: { preguntas: { populate: ['opciones'] } } },
    'juegos.time-attack': { populate: { preguntas: { populate: ['opciones'] } } },
    'juegos.fill-blanks': { populate: { preguntas: { populate: ['opciones'] } } },
    'juegos.matching': { populate: ['parejas'] },
    'juegos.crestone-simulation': { populate: { Audio: { fields: ['url', 'name', 'mime'] } } },
  },
};

const LIMITS = { games: 30, items: 100, options: 12, requirements: 40, short: 300, long: 5000, markdown: 20000 };
const ICON_RE = /^[a-zA-Z0-9_-]{0,60}$/;

/** Saved Tipo, or a best guess for lessons created before the field existed. */
export function lessonType(tipo: unknown, juegos: any[] | undefined): LessonType {
  if (typeof tipo === 'string' && (LESSON_TYPES as readonly string[]).includes(tipo)) return tipo as LessonType;
  const uids = (juegos ?? []).map((j) => j?.__component);
  if (uids.includes('juegos.crestone-simulation')) return 'sandbox';
  if (uids.length > 0) return 'juego';
  return 'documentacion';
}

/** Optional markdown shown before (contexto) and after (explicacion) a question or game. */
const readExtras = (c: any) => ({ contexto: c?.contexto ?? null, explicacion: c?.explicacion ?? null });

/** Strapi component → admin game. */
export function toAdminGame(component: any) {
  const base = { tipo: component.__component as string, titulo: component.titulo ?? '', subtitulo: component.subtitulo ?? null };
  switch (component.__component) {
    case 'juegos.multiple-choice':
    case 'juegos.time-attack':
      return {
        ...base,
        ...(component.__component === 'juegos.time-attack' ? { tiempoSegundos: component.tiempoSegundos ?? null } : {}),
        preguntas: (component.preguntas ?? []).map((p: any) => ({
          pregunta: p.pregunta ?? '',
          ...(component.__component === 'juegos.multiple-choice' ? readExtras(p) : {}),
          opciones: (p.opciones ?? []).map((o: any) => ({ texto: o.texto ?? '', esCorrecta: Boolean(o.esCorrecta), icono: o.icono ?? null })),
        })),
      };
    case 'juegos.fill-blanks':
      return {
        ...base,
        preguntas: (component.preguntas ?? []).map((p: any) => ({
          frase: p.frase ?? '',
          ...readExtras(p),
          opciones: (p.opciones ?? []).map((o: any) => ({ texto: o.texto ?? '', encaje: typeof o.encaje === 'number' ? o.encaje : 0 })),
        })),
      };
    case 'juegos.matching':
      return {
        ...base,
        ...readExtras(component),
        parejas: (component.parejas ?? []).map((p: any) => ({ concepto: p.concepto ?? '', definicion: p.definicion ?? '', icono: p.icono ?? null })),
      };
    case 'juegos.crestone-simulation': {
      const req = component.requirementsJson;
      const isObject = req && typeof req === 'object' && !Array.isArray(req);
      const fields = isObject ? req.fields : Array.isArray(req) ? req : [];
      const audio = Array.isArray(component.Audio) ? component.Audio[0] : component.Audio;
      return {
        ...base,
        descripcion: component.descripcion ?? '',
        ...readExtras(component),
        conexion: isObject && req.type === 'destination' ? 'destination' : 'source',
        requisitos: (Array.isArray(fields) ? fields : []).map((f: any) => ({
          key: f?.key ?? '',
          label: f?.label ?? '',
          expected: f?.expected ?? '',
          iconName: f?.iconName ?? '',
          useBrand: Boolean(f?.useBrand),
        })),
        audio: audio?.id ? { id: audio.id, url: audio.url, name: audio.name ?? '' } : null,
      };
    }
    default:
      return base;
  }
}

const text = (value: unknown, max: number) => (typeof value === 'string' ? value.slice(0, max) : '');
const list = (value: unknown, max: number): any[] | null => (Array.isArray(value) && value.length <= max ? value : null);
/** Optional text: empty becomes null, as Strapi stores a field never filled. */
const optional = (value: unknown, max: number) => text(value, max) || null;
/** Optional markdown fields; empty becomes null. */
const writeExtras = (value: any) => ({
  contexto: optional(value?.contexto, LIMITS.markdown),
  explicacion: optional(value?.explicacion, LIMITS.markdown),
});
const icon = (value: unknown) => {
  const v = text(value, 60);
  return v && ICON_RE.test(v) ? v : null;
};

/**
 * Admin games → Strapi dynamic zone entries. `audioIds` maps a game index to a freshly
 * uploaded audio file id (it wins over the `audio.id` the client sent to keep the old one).
 * A kept audio must be one the lesson already uses (`currentAudioIds`).
 */
export function toDynamicZone(
  raw: unknown,
  tipo: LessonType,
  audioIds: Map<number, number>,
  currentAudioIds: Set<number>,
): { error: string } | { juegos: any[] } {
  const games = list(raw, LIMITS.games);
  if (!games) return { error: `Los juegos deben ser una lista de hasta ${LIMITS.games}.` };
  const allowed = GAME_TYPES_BY_LESSON[tipo];
  const out: any[] = [];

  for (const [index, game] of games.entries()) {
    if (!game || typeof game !== 'object' || !allowed.includes(game.tipo)) {
      return { error: `El juego ${index + 1} no es válido para este tipo de submódulo.` };
    }
    const base = { __component: game.tipo, titulo: text(game.titulo, LIMITS.short), subtitulo: optional(game.subtitulo, LIMITS.short) };

    if (game.tipo === 'juegos.multiple-choice' || game.tipo === 'juegos.time-attack') {
      const preguntas = list(game.preguntas, LIMITS.items);
      if (!preguntas) return { error: `Revisa las preguntas del juego ${index + 1}.` };
      const entry: any = {
        ...base,
        preguntas: [] as any[],
      };
      for (const p of preguntas) {
        const opciones = list(p?.opciones, LIMITS.options);
        if (!opciones) return { error: `Revisa las opciones del juego ${index + 1}.` };
        entry.preguntas.push({
          pregunta: text(p.pregunta, LIMITS.long),
          // Time attack never shows context or explanations, so it never keeps them.
          ...(game.tipo === 'juegos.multiple-choice' ? writeExtras(p) : { contexto: null, explicacion: null }),
          opciones: opciones.map((o: any) => ({ texto: text(o?.texto, LIMITS.short), esCorrecta: o?.esCorrecta === true, icono: icon(o?.icono) })),
        });
      }
      if (game.tipo === 'juegos.time-attack') {
        const seconds = Number(game.tiempoSegundos);
        entry.tiempoSegundos = Number.isInteger(seconds) && seconds >= 5 && seconds <= 3600 ? seconds : null;
      }
      out.push(entry);
    } else if (game.tipo === 'juegos.fill-blanks') {
      const preguntas = list(game.preguntas, LIMITS.items);
      if (!preguntas) return { error: `Revisa las frases del juego ${index + 1}.` };
      out.push({
        ...base,
        preguntas: preguntas.map((p: any) => ({
          frase: text(p?.frase, LIMITS.long),
          ...writeExtras(p),
          opciones: (list(p?.opciones, LIMITS.options) ?? []).map((o: any) => {
            const encaje = Number(o?.encaje);
            return { texto: text(o?.texto, LIMITS.short), encaje: [1, 2, 3].includes(encaje) ? encaje : 0 };
          }),
        })),
      });
    } else if (game.tipo === 'juegos.matching') {
      const parejas = list(game.parejas, LIMITS.items);
      if (!parejas) return { error: `Revisa las parejas del juego ${index + 1}.` };
      out.push({
        ...base,
        ...writeExtras(game),
        parejas: parejas.map((p: any) => ({ concepto: text(p?.concepto, LIMITS.short), definicion: text(p?.definicion, LIMITS.long), icono: icon(p?.icono) })),
      });
    } else if (game.tipo === 'juegos.crestone-simulation') {
      const requisitos = list(game.requisitos, LIMITS.requirements);
      if (!requisitos) return { error: `Revisa los requisitos de la simulación ${index + 1}.` };
      const keptAudio = Number(game.audio?.id);
      const audio = audioIds.get(index) ?? (currentAudioIds.has(keptAudio) ? keptAudio : null);
      out.push({
        ...base,
        descripcion: text(game.descripcion, LIMITS.long),
        ...writeExtras(game),
        requirementsJson: {
          type: game.conexion === 'destination' ? 'destination' : 'source',
          fields: requisitos.map((r: any) => ({
            key: text(r?.key, 80),
            label: text(r?.label, LIMITS.short),
            expected: text(r?.expected, LIMITS.short),
            iconName: text(r?.iconName, 80),
            useBrand: r?.useBrand === true,
          })),
        },
        Audio: audio,
      });
    }
  }
  return { juegos: out };
}
