import { useEffect, useRef } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import { Markdown } from 'tiptap-markdown';
import {
  Bold,
  Italic,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Link as LinkIcon,
  ImagePlus,
  Undo,
  Redo,
} from 'lucide-react';

import { apiClient, extractErrorMessage, resolveAssetUrl } from '../../services/api';

interface MarkdownEditorProps {
  value: string;
  onChange: (markdown: string) => void;
  onError?: (message: string) => void;
  placeholder?: string;
  minHeight?: number;
}

function ToolbarButton({
  onClick,
  active,
  disabled,
  label,
  children,
}: {
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors ${
        active ? 'bg-foreground text-background' : 'text-foreground hover:bg-muted'
      } disabled:opacity-40 disabled:cursor-not-allowed`}
    >
      {children}
    </button>
  );
}

export function MarkdownEditor({ value, onChange, onError, placeholder, minHeight = 320 }: MarkdownEditorProps) {
  // Tracks whether the last content push into the editor came from our own
  // onUpdate (user typing) vs. an external value change (e.g. AI-generated
  // content applied, or the initial article load) — avoids fighting the
  // editor's own state on every keystroke.
  const lastEmitted = useRef<string>(value);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Link.configure({ openOnClick: false, autolink: true }),
      Image,
      Markdown.configure({ html: false, transformPastedText: true, transformCopiedText: true }),
      Placeholder.configure({ placeholder: placeholder || '' }),
    ],
    content: value,
    editorProps: {
      attributes: {
        class: 'markdown-editor-prose',
      },
    },
    onUpdate: ({ editor: e }) => {
      const markdown = (e.storage as any).markdown.getMarkdown();
      lastEmitted.current = markdown;
      onChange(markdown);
    },
  });

  useEffect(() => {
    if (!editor) return;
    if (value === lastEmitted.current) return;
    lastEmitted.current = value;
    editor.commands.setContent(value);
  }, [value, editor]);

  if (!editor) return null;

  const handleImageUpload = async (file: File | null) => {
    if (!file) return;
    try {
      const data = await apiClient.adminUploadArticleImage(file);
      editor.chain().focus().setImage({ src: resolveAssetUrl(data.image_url) }).run();
    } catch (err: any) {
      onError?.(extractErrorMessage(err, 'Could not upload image.'));
    }
  };

  const handleSetLink = () => {
    const previousUrl = editor.getAttributes('link').href as string | undefined;
    const url = window.prompt('Link URL', previousUrl || 'https://');
    if (url === null) return;
    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  };

  return (
    <div className="rounded-lg border bg-card">
      {/* overflow-hidden is deliberately NOT on this wrapper — it silently
          breaks position: sticky on the toolbar below for any descendant,
          even without visible scrolling. Corners are rounded individually
          on the toolbar/content pieces instead. */}
      <div
        className="flex flex-wrap items-center gap-0.5 border-b bg-muted px-2 py-1.5"
        style={{ position: 'sticky', top: 60, zIndex: 5, borderRadius: 'var(--radius) var(--radius) 0 0' }}
      >
        <ToolbarButton label="Bold" active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()}>
          <Bold size={15} />
        </ToolbarButton>
        <ToolbarButton label="Italic" active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()}>
          <Italic size={15} />
        </ToolbarButton>
        <div className="w-px h-5 bg-border mx-1" />
        <ToolbarButton label="Heading 2" active={editor.isActive('heading', { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>
          <Heading2 size={15} />
        </ToolbarButton>
        <ToolbarButton label="Heading 3" active={editor.isActive('heading', { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>
          <Heading3 size={15} />
        </ToolbarButton>
        <div className="w-px h-5 bg-border mx-1" />
        <ToolbarButton label="Bullet list" active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()}>
          <List size={15} />
        </ToolbarButton>
        <ToolbarButton label="Numbered list" active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
          <ListOrdered size={15} />
        </ToolbarButton>
        <ToolbarButton label="Quote" active={editor.isActive('blockquote')} onClick={() => editor.chain().focus().toggleBlockquote().run()}>
          <Quote size={15} />
        </ToolbarButton>
        <div className="w-px h-5 bg-border mx-1" />
        <ToolbarButton label="Link" active={editor.isActive('link')} onClick={handleSetLink}>
          <LinkIcon size={15} />
        </ToolbarButton>
        <label className="w-8 h-8 rounded-md flex items-center justify-center text-foreground hover:bg-muted cursor-pointer" title="Insert image">
          <ImagePlus size={15} />
          <input
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={(e) => {
              handleImageUpload(e.target.files?.[0] ?? null);
              e.target.value = '';
            }}
          />
        </label>
        <div className="w-px h-5 bg-border mx-1" />
        <ToolbarButton label="Undo" disabled={!editor.can().undo()} onClick={() => editor.chain().focus().undo().run()}>
          <Undo size={15} />
        </ToolbarButton>
        <ToolbarButton label="Redo" disabled={!editor.can().redo()} onClick={() => editor.chain().focus().redo().run()}>
          <Redo size={15} />
        </ToolbarButton>
      </div>
      <div className="px-4 py-3 cursor-text" style={{ minHeight }} onClick={() => editor.chain().focus().run()}>
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}

export default MarkdownEditor;
