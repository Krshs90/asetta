import type { ReactNode } from "react";

export interface RichTextEditorProps {
  content: string;
  onChange: (content: string) => void;
  placeholder?: string;
  /** Puts the caret at the end once the editor is ready. */
  autoFocus?: boolean;
  /** Shown at the end of the toolbar. */
  toolbarEnd?: ReactNode;
}
