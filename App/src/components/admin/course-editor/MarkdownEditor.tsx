"use client";

import { useEffect } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import Image from "@tiptap/extension-image";
import { Markdown } from "@tiptap/markdown";
import { SlashCommand } from "./slashExtension";
import styles from "./MarkdownEditor.module.css";

interface MarkdownEditorProps {
  /** Initial markdown. Later changes to this prop are ignored (the editor owns the text). */
  initialMarkdown?: string;
  onChange: (markdown: string) => void;
  /** Read-only, used by the Preview button. */
  readOnly?: boolean;
  placeholder?: string;
}

/**
 * Notion-like editor that reads and writes markdown.
 * Type "/" to insert blocks; markdown shortcuts (#, -, 1., >, ```) also work.
 */
export function MarkdownEditor({
  initialMarkdown = "",
  onChange,
  readOnly = false,
  placeholder = "Escribe '/' para insertar un bloque…",
}: MarkdownEditorProps) {
  const editor = useEditor({
    // Render on the client only; avoids hydration mismatches in Next.
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      Image,
      Markdown,
      Placeholder.configure({ placeholder }),
      SlashCommand,
    ],
    content: initialMarkdown,
    contentType: "markdown",
    editable: !readOnly,
    editorProps: {
      attributes: { class: styles.content, "aria-label": "Contenido del curso" },
    },
    onUpdate: ({ editor }) => onChange(editor.getMarkdown()),
  });

  useEffect(() => {
    // false: toggling read-only is not a content change (Tiptap emits "update" by default).
    editor?.setEditable(!readOnly, false);
  }, [editor, readOnly]);

  return <EditorContent editor={editor} className={styles.root} />;
}
