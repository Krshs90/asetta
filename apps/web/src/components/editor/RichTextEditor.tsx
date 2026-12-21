import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import { ReactNode, useRef, useState } from "react";
import { Bold, Italic, Link2, List, ListOrdered, Redo2, Undo2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useDialogFocus } from "../../hooks/useDialogFocus";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { RichTextEditorProps } from "../../types/editor";
import { useScrollLock } from "../../hooks/useScrollLock";

interface LinkModalProps {
  hasSelection: boolean;
  onClose: () => void;
  onSubmit: (url: string, text: string) => void;
}

const LinkModal = ({ hasSelection, onClose, onSubmit }: LinkModalProps) => {
  const [url, setUrl] = useState("");
  const [text, setText] = useState("");
  useScrollLock();

  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(dialogRef, onClose);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url) return;
    onSubmit(url, text);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-150 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm surface-30 surface-inset-5 bg-card shadow-lg outline-hidden"
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Add link"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 pt-5 pb-1">
          <h3 className="text-heading text-foreground">Add link</h3>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground"
            onClick={onClose}
            aria-label="Close"
          >
            <X aria-hidden />
          </Button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4 px-5 pb-5">
          <div className="space-y-1.5">
            <Label htmlFor="link-url">URL</Label>
            <Input
              type="url"
              id="link-url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com"
              autoFocus
              required
            />
          </div>
          {/* Linking selected text needs no display text; the selection is the text */}
          {!hasSelection && (
            <div className="space-y-1.5">
              <Label htmlFor="link-text">Link text (optional)</Label>
              <Input
                type="text"
                id="link-text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Display text"
              />
            </div>
          )}
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Add link</Button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface ToolbarButtonProps {
  onClick: () => void;
  title: string;
  /** Toggle state for formatting buttons; omit for plain actions (undo/redo). */
  active?: boolean;
  disabled?: boolean;
  children: ReactNode;
}

/* Active state uses the amber selection tint (standards.md) rather than a surface swap. */
const ToolbarButton = ({ onClick, title, active, disabled, children }: ToolbarButtonProps) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    title={title}
    aria-label={title}
    aria-pressed={active}
    className={cn(
      "flex size-9 items-center justify-center rounded-part text-muted-foreground outline-hidden transition-colors",
      "hover:bg-accent hover:text-foreground",
      "focus-visible:ring-2 focus-visible:ring-ring",
      "disabled:pointer-events-none disabled:opacity-50",
      active && "bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary",
    )}
  >
    {children}
  </button>
);

const RichTextEditor = ({
  content,
  onChange,
  placeholder = "Start typing...",
  autoFocus = false,
  toolbarEnd,
}: RichTextEditorProps) => {
  const [showLinkModal, setShowLinkModal] = useState(false);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      Link.configure({ openOnClick: false }),
      Placeholder.configure({ placeholder }),
    ],
    content,
    onCreate: ({ editor }) => {
      // Without scrolling: a long note opens at its first line, not at the caret
      if (autoFocus) editor.commands.focus("end", { scrollIntoView: false });
    },
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
  });

  if (!editor) {
    return null;
  }

  const handleAddLink = (url: string, text: string) => {
    if (editor.state.selection.empty) {
      editor
        .chain()
        .focus()
        .insertContent({
          type: "text",
          text: text || url,
          marks: [{ type: "link", attrs: { href: url } }],
        })
        .run();
    } else {
      // extendMarkRange lets a click inside an existing link retarget the whole link
      editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
    }
  };

  return (
    /* Grows with its text, so the page is the only scroller; the toolbar sticks to the top of the
       window while the text under it scrolls */
    <div className="rich-text-editor">
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-1 rounded-t-control control-p-2 border-b border-border bg-card">
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleBold().run()}
          title="Bold"
          active={editor.isActive("bold")}
        >
          <Bold className="size-4" aria-hidden />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleItalic().run()}
          title="Italic"
          active={editor.isActive("italic")}
        >
          <Italic className="size-4" aria-hidden />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          title="Bullet list"
          active={editor.isActive("bulletList")}
        >
          <List className="size-4" aria-hidden />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          title="Numbered list"
          active={editor.isActive("orderedList")}
        >
          <ListOrdered className="size-4" aria-hidden />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => setShowLinkModal(true)}
          title="Add link"
          active={editor.isActive("link")}
        >
          <Link2 className="size-4" aria-hidden />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().undo().run()}
          title="Undo"
          disabled={!editor.can().undo()}
        >
          <Undo2 className="size-4" aria-hidden />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().redo().run()}
          title="Redo"
          disabled={!editor.can().redo()}
        >
          <Redo2 className="size-4" aria-hidden />
        </ToolbarButton>
        {toolbarEnd && <div className="ml-auto flex items-center gap-3">{toolbarEnd}</div>}
      </div>
      <EditorContent editor={editor} className="px-4 py-3" />
      {showLinkModal && (
        <LinkModal
          hasSelection={!editor.state.selection.empty}
          onClose={() => setShowLinkModal(false)}
          onSubmit={handleAddLink}
        />
      )}
    </div>
  );
};

export default RichTextEditor;
