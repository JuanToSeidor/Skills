'use client';

import { useEffect } from 'react';
import { themeCss, type ThemeColors } from '@/lib/theme';

const STYLE_ID = 'workspace-theme';

/**
 * Applies the workspace's accent and primary colors to the whole page by overriding the
 * theme CSS variables. Renders nothing; removing it (or passing no colors) restores the defaults.
 */
export function WorkspaceTheme({ colors }: { colors?: ThemeColors | null }) {
  const css = colors ? themeCss(colors) : '';

  useEffect(() => {
    let style = document.getElementById(STYLE_ID) as HTMLStyleElement | null;
    if (!css) {
      style?.remove();
      return;
    }
    if (!style) {
      style = document.createElement('style');
      style.id = STYLE_ID;
      document.head.appendChild(style);
    }
    style.textContent = css;
  }, [css]);

  // On unmount (e.g. logout), back to the platform colors.
  useEffect(() => () => document.getElementById(STYLE_ID)?.remove(), []);

  return null;
}
