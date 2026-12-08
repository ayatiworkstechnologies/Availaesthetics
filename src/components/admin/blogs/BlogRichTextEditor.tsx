"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import { Mark, Node, mergeAttributes, type JSONContent } from "@tiptap/core";
import { StarterKit } from "@tiptap/starter-kit";
import { TableKit } from "@tiptap/extension-table";
import { Image } from "@tiptap/extension-image";
import {
  Bold, Heading2, Heading3, ImagePlus, Italic, Link as LinkIcon,
  List, ListOrdered, Quote, Redo2, Table2, Undo2,
} from "lucide-react";
import MediaPicker from "@/components/admin/media/MediaPicker";
import type { BlogDocument } from "@/lib/cms/blog-types";
import { isSafeEditorLink, normalizeBlogDocument } from "@/lib/cms/blog-utils";

const QuickSummary = Node.create({
  name: "quickSummary", group: "block", content: "(paragraph|bulletList|orderedList)+",
  parseHTML: () => [{ tag: "section[data-blog-node='quick-summary']" }],
  renderHTML: ({ HTMLAttributes }) => ["section", mergeAttributes(HTMLAttributes, { "data-blog-node": "quick-summary", class: "blog-callout blog-summary" }), ["div", { class: "blog-node-label", contenteditable: "false" }, "Quick Summary"], ["div", 0]],
});
const KeyTakeaways = Node.create({
  name: "keyTakeaways", group: "block", content: "(bulletList|orderedList)+",
  parseHTML: () => [{ tag: "section[data-blog-node='key-takeaways']" }],
  renderHTML: ({ HTMLAttributes }) => ["section", mergeAttributes(HTMLAttributes, { "data-blog-node": "key-takeaways", class: "blog-callout blog-takeaways" }), ["div", { class: "blog-node-label", contenteditable: "false" }, "Key Takeaways"], ["div", 0]],
});
const Faq = Node.create({
  name: "faq", group: "block", content: "faqItem+",
  parseHTML: () => [{ tag: "section[data-blog-node='faq']" }],
  renderHTML: ({ HTMLAttributes }) => ["section", mergeAttributes(HTMLAttributes, { "data-blog-node": "faq", class: "blog-faq" }), ["div", { class: "blog-node-label", contenteditable: "false" }, "Frequently Asked Questions"], ["div", 0]],
});
const FaqItem = Node.create({
  name: "faqItem", content: "(paragraph|bulletList|orderedList)+",
  addAttributes: () => ({ question: { default: "Question" } }),
  parseHTML: () => [{ tag: "article[data-blog-node='faq-item']" }],
  renderHTML: ({ HTMLAttributes }) => ["article", mergeAttributes(HTMLAttributes, { "data-blog-node": "faq-item", class: "blog-faq-item" }), ["div", { class: "blog-node-label", contenteditable: "false" }, `Question: ${String(HTMLAttributes.question ?? "Question")}`], ["div", 0]],
});
const SafeLink = Mark.create({
  name: "link", inclusive: false,
  addAttributes: () => ({ href: { default: null } }),
  parseHTML: () => [{ tag: "a[href]", getAttrs: (element) => {
    const href = (element as HTMLElement).getAttribute("href") ?? "";
    return isSafeEditorLink(href) ? { href } : false;
  } }],
  renderHTML: ({ HTMLAttributes }) => ["a", { href: HTMLAttributes.href, rel: "noopener noreferrer" }, 0],
});

function ToolButton({ label, active = false, disabled = false, onClick, children }: {
  label: string; active?: boolean; disabled?: boolean; onClick: () => void; children: React.ReactNode;
}) {
  return <button type="button" title={label} aria-label={label} aria-pressed={active} disabled={disabled} onClick={onClick} className={`rounded-md border px-2.5 py-2 text-sm ${active ? "border-[#0B253B] bg-[#0B253B] text-white" : "border-slate-300 bg-white text-slate-700"} disabled:opacity-40`}>{children}</button>;
}

export default function BlogRichTextEditor({ value, onChange }: { value: BlogDocument; onChange: (value: BlogDocument) => void }) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const emittedRef = useRef("");
  const extensions = useMemo(() => [
    StarterKit.configure({
      heading: { levels: [2, 3] }, code: false, codeBlock: false,
      horizontalRule: false, strike: false, underline: false, link: false,
    }),
    SafeLink, TableKit.configure({ table: { resizable: false } }),
    Image.configure({ allowBase64: false }), QuickSummary, KeyTakeaways, Faq, FaqItem,
  ], []);
  const editor = useEditor({
    immediatelyRender: false,
    enableContentCheck: true,
    extensions,
    content: value as JSONContent,
    editorProps: {
      attributes: { class: "min-h-[420px] p-5 focus:outline-none" },
      transformPastedHTML: (html) => html.replace(/<(script|style|iframe)[^>]*>[\s\S]*?<\/\1>/gi, ""),
    },
    onUpdate: ({ editor: current }) => {
      const normalized = normalizeBlogDocument(current.getJSON());
      emittedRef.current = JSON.stringify(normalized);
      onChange(normalized);
    },
  });

  useEffect(() => {
    if (!editor) return;
    const incoming = JSON.stringify(value);
    if (incoming !== emittedRef.current && incoming !== JSON.stringify(normalizeBlogDocument(editor.getJSON()))) {
      editor.commands.setContent(value as JSONContent, { emitUpdate: false, errorOnInvalidContent: true });
    }
  }, [editor, value]);

  if (!editor) return <div className="rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500">Loading editor…</div>;

  const setLink = () => {
    const current = String(editor.getAttributes("link").href ?? "https://");
    const href = window.prompt("Enter a complete http, https, mailto, or tel URL", current);
    if (href === null) return;
    if (!href) return void editor.chain().focus().unsetMark("link").run();
    if (!isSafeEditorLink(href)) return void window.alert("That link protocol is not allowed.");
    editor.chain().focus().setMark("link", { href }).run();
  };
  const insertFaq = () => {
    const question = window.prompt("FAQ question");
    if (!question?.trim()) return;
    editor.chain().focus().insertContent({ type: "faq", content: [{ type: "faqItem", attrs: { question: question.trim() }, content: [{ type: "paragraph", content: [{ type: "text", text: "Answer" }] }] }] }).run();
  };
  const editFaqQuestion = () => {
    const current = String(editor.getAttributes("faqItem").question ?? "Question");
    const question = window.prompt("FAQ question", current);
    if (question?.trim()) editor.chain().focus().updateAttributes("faqItem", { question: question.trim() }).run();
  };

  return (
    <div className="blog-editor overflow-hidden rounded-xl border border-slate-300 bg-white">
      <div className="flex flex-wrap gap-2 border-b border-slate-200 bg-slate-50 p-3">
        <ToolButton label="Paragraph" active={editor.isActive("paragraph")} onClick={() => editor.chain().focus().setParagraph().run()}>P</ToolButton>
        <ToolButton label="Heading 2" active={editor.isActive("heading", { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}><Heading2 size={17} /></ToolButton>
        <ToolButton label="Heading 3" active={editor.isActive("heading", { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}><Heading3 size={17} /></ToolButton>
        <ToolButton label="Bold" active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}><Bold size={17} /></ToolButton>
        <ToolButton label="Italic" active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic size={17} /></ToolButton>
        <ToolButton label="Link" active={editor.isActive("link")} onClick={setLink}><LinkIcon size={17} /></ToolButton>
        <ToolButton label="Bullet list" active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()}><List size={17} /></ToolButton>
        <ToolButton label="Numbered list" active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered size={17} /></ToolButton>
        <ToolButton label="Blockquote" active={editor.isActive("blockquote")} onClick={() => editor.chain().focus().toggleBlockquote().run()}><Quote size={17} /></ToolButton>
        <ToolButton label="Insert 3 by 3 table" onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}><Table2 size={17} /></ToolButton>
        <ToolButton label="Add row" disabled={!editor.isActive("table")} onClick={() => editor.chain().focus().addRowAfter().run()}>+ Row</ToolButton>
        <ToolButton label="Add column" disabled={!editor.isActive("table")} onClick={() => editor.chain().focus().addColumnAfter().run()}>+ Column</ToolButton>
        <ToolButton label="Delete row" disabled={!editor.isActive("table")} onClick={() => editor.chain().focus().deleteRow().run()}>− Row</ToolButton>
        <ToolButton label="Delete column" disabled={!editor.isActive("table")} onClick={() => editor.chain().focus().deleteColumn().run()}>− Column</ToolButton>
        <ToolButton label="Delete table" disabled={!editor.isActive("table")} onClick={() => editor.chain().focus().deleteTable().run()}>Delete table</ToolButton>
        <ToolButton label="Quick Summary" onClick={() => editor.chain().focus().insertContent({ type: "quickSummary", content: [{ type: "paragraph", content: [{ type: "text", text: "Summary" }] }] }).run()}>Summary</ToolButton>
        <ToolButton label="Key Takeaways" onClick={() => editor.chain().focus().insertContent({ type: "keyTakeaways", content: [{ type: "bulletList", content: [{ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Takeaway" }] }] }] }] }).run()}>Takeaways</ToolButton>
        <ToolButton label="FAQ" onClick={insertFaq}>FAQ</ToolButton>
        <ToolButton label="Edit FAQ question" disabled={!editor.isActive("faqItem")} onClick={editFaqQuestion}>Edit question</ToolButton>
        <ToolButton label="Inline image" onClick={() => setPickerOpen(true)}><ImagePlus size={17} /></ToolButton>
        <ToolButton label="Undo" disabled={!editor.can().chain().focus().undo().run()} onClick={() => editor.chain().focus().undo().run()}><Undo2 size={17} /></ToolButton>
        <ToolButton label="Redo" disabled={!editor.can().chain().focus().redo().run()} onClick={() => editor.chain().focus().redo().run()}><Redo2 size={17} /></ToolButton>
      </div>
      <EditorContent editor={editor} />
      <MediaPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        scope="global"
        title="Insert inline article image"
        onSelect={(media) => editor.chain().focus().setImage({ src: `/api/media/${media.id}`, alt: media.alt_text || media.title }).run()}
      />
    </div>
  );
}
