import type { Editor, Range } from "@tiptap/core";
import type { Icons } from "iconcaral2";

export interface SlashCommandItem {
  title: string;
  description: string;
  /** Extra words the filter matches, e.g. "h1". */
  keywords: string[];
  icon: Icons;
  run: (editor: Editor, range: Range) => void;
}

/** Blocks the "/" menu can insert. Every one of them maps to plain markdown. */
export const SLASH_COMMANDS: SlashCommandItem[] = [
  {
    title: "Texto",
    description: "Párrafo normal.",
    keywords: ["parrafo", "p", "text"],
    icon: "note",
    run: (editor, range) => editor.chain().focus().deleteRange(range).setParagraph().run(),
  },
  {
    title: "Título 1",
    description: "Encabezado grande.",
    keywords: ["h1", "titulo", "heading"],
    icon: "bookmark",
    run: (editor, range) => editor.chain().focus().deleteRange(range).setHeading({ level: 1 }).run(),
  },
  {
    title: "Título 2",
    description: "Encabezado mediano.",
    keywords: ["h2", "subtitulo", "heading"],
    icon: "bookmark",
    run: (editor, range) => editor.chain().focus().deleteRange(range).setHeading({ level: 2 }).run(),
  },
  {
    title: "Título 3",
    description: "Encabezado pequeño.",
    keywords: ["h3", "heading"],
    icon: "bookmark",
    run: (editor, range) => editor.chain().focus().deleteRange(range).setHeading({ level: 3 }).run(),
  },
  {
    title: "Lista",
    description: "Lista con viñetas.",
    keywords: ["ul", "bullet", "viñetas"],
    icon: "list",
    run: (editor, range) => editor.chain().focus().deleteRange(range).toggleBulletList().run(),
  },
  {
    title: "Lista numerada",
    description: "Lista con números.",
    keywords: ["ol", "numeros", "ordered"],
    icon: "checkList",
    run: (editor, range) => editor.chain().focus().deleteRange(range).toggleOrderedList().run(),
  },
  {
    title: "Cita",
    description: "Texto destacado como cita.",
    keywords: ["quote", "blockquote"],
    icon: "quote",
    run: (editor, range) => editor.chain().focus().deleteRange(range).toggleBlockquote().run(),
  },
  {
    title: "Código",
    description: "Bloque de código.",
    keywords: ["code", "codigo"],
    icon: "code",
    run: (editor, range) => editor.chain().focus().deleteRange(range).toggleCodeBlock().run(),
  },
  {
    title: "Separador",
    description: "Línea horizontal.",
    keywords: ["hr", "divider", "linea"],
    icon: "less",
    run: (editor, range) => editor.chain().focus().deleteRange(range).setHorizontalRule().run(),
  },
  {
    title: "Img",
    description: "Imagen desde una URL.",
    keywords: ["imagen", "image", "foto"],
    icon: "image",
    run: (editor, range) => {
      const src = window.prompt("URL de la imagen")?.trim();
      const chain = editor.chain().focus().deleteRange(range);
      if (src) chain.setImage({ src });
      chain.run();
    },
  },
];

export function filterSlashCommands(query: string): SlashCommandItem[] {
  const q = normalize(query);
  if (!q) return SLASH_COMMANDS;
  return SLASH_COMMANDS.filter(
    (item) => normalize(item.title).includes(q) || item.keywords.some((keyword) => normalize(keyword).includes(q))
  );
}

/** Lowercase and drop accents so "titulo" matches "Título". */
function normalize(text: string) {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}
