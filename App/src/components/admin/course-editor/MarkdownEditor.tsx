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
  /**
   * Controlled markdown: when it differs from what the editor holds (e.g. the list it
   * belongs to was reordered or an item removed), the editor is reset to it.
   */
  value?: string;
  onChange: (markdown: string) => void;
  /** Read-only, used by the Preview button. */
  readOnly?: boolean;
  placeholder?: string;
  ariaLabel?: string;
}

/**
 * Notion-like editor that reads and writes markdown.
 * Type "/" to insert blocks; markdown shortcuts (#, -, 1., >, ```) also work.
 */
export function MarkdownEditor({
  initialMarkdown = "",
  value,
  onChange,
  readOnly = false,
  placeholder = "Escribe '/' para insertar un bloque…",
  ariaLabel = "Contenido del curso",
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
    content: value ?? initialMarkdown,
    contentType: "markdown",
    editable: !readOnly,
    editorProps: {
      attributes: { class: styles.content, "aria-label": ariaLabel },
    },
    onUpdate: ({ editor }) => onChange(editor.getMarkdown()),
  });

  useEffect(() => {
    // false: toggling read-only is not a content change (Tiptap emits "update" by default).
    editor?.setEditable(!readOnly, false);
  }, [editor, readOnly]);

  useEffect(() => {
    if (!editor || value === undefined || value === editor.getMarkdown()) return;
    editor.commands.setContent(value, { contentType: "markdown", emitUpdate: false });
  }, [editor, value]);

  return <EditorContent editor={editor} className={styles.root} />;
}
