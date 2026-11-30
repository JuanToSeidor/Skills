import { Extension } from "@tiptap/core";
import { ReactRenderer } from "@tiptap/react";
import Suggestion, { type SuggestionOptions } from "@tiptap/suggestion";
import { SlashMenu, type SlashMenuHandle, type SlashMenuProps } from "./SlashMenu";
import { filterSlashCommands, type SlashCommandItem } from "./slashCommands";

const MENU_GAP = 6;

/** Opens the block menu when typing "/" (Notion style). */
export const SlashCommand = Extension.create({
  name: "slashCommand",

  addProseMirrorPlugins() {
    const suggestion: Omit<SuggestionOptions<SlashCommandItem>, "editor"> = {
      char: "/",
      allowSpaces: false,
      startOfLine: false,
      items: ({ query }) => filterSlashCommands(query),
      command: ({ editor, range, props }) => props.run(editor, range),
      render: () => {
        let renderer: ReactRenderer<SlashMenuHandle, SlashMenuProps> | null = null;
        let popup: HTMLDivElement | null = null;

        const place = (rect: DOMRect | null | undefined) => {
          if (!popup || !rect) return;
          const menuHeight = popup.offsetHeight || 320;
          const fitsBelow = rect.bottom + MENU_GAP + menuHeight <= window.innerHeight;
          popup.style.left = `${Math.min(rect.left, window.innerWidth - 300)}px`;
          popup.style.top = fitsBelow ? `${rect.bottom + MENU_GAP}px` : `${Math.max(8, rect.top - MENU_GAP - menuHeight)}px`;
        };

        return {
          onStart: (props) => {
            renderer = new ReactRenderer(SlashMenu, {
              props: { items: props.items, command: props.command },
              editor: props.editor,
            });
            popup = document.createElement("div");
            popup.style.position = "fixed";
            popup.style.zIndex = "60";
            popup.appendChild(renderer.element);
            document.body.appendChild(popup);
            place(props.clientRect?.());
          },
          onUpdate: (props) => {
            renderer?.updateProps({ items: props.items, command: props.command });
            place(props.clientRect?.());
          },
          onKeyDown: ({ event }) => {
            if (event.key === "Escape") {
              popup?.remove();
              popup = null;
              return true;
            }
            return renderer?.ref?.onKeyDown(event) ?? false;
          },
          onExit: () => {
            popup?.remove();
            popup = null;
            renderer?.destroy();
            renderer = null;
          },
        };
      },
    };

    return [Suggestion<SlashCommandItem>({ editor: this.editor, ...suggestion })];
  },
});
