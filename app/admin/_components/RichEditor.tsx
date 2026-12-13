'use client';
/**
 * TinyMCE 6 rich-text editor (same version/plugins/toolbar as the blogs worker portal).
 * The underlying <textarea name={name}> always holds the HTML, so the form posts it normally.
 * Falls back to the plain textarea if the TinyMCE CDN cannot load.
 */
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { assetsApi } from './media';

const TINYMCE_SRC = 'https://cdnjs.cloudflare.com/ajax/libs/tinymce/6.8.2/tinymce.min.js';

/* eslint-disable @typescript-eslint/no-explicit-any */
type TinyEditor = any;
declare global { interface Window { tinymce?: any } }

let loader: Promise<void> | null = null;
function loadTiny(): Promise<void> {
  if (typeof window === 'undefined') return Promise.reject();
  if (window.tinymce) return Promise.resolve();
  if (!loader) {
    loader = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = TINYMCE_SRC; s.referrerPolicy = 'origin'; s.async = true;
      s.onload = () => resolve(); s.onerror = () => { loader = null; reject(new Error('TinyMCE failed to load')); };
      document.head.appendChild(s);
    });
  }
  return loader;
}

export interface RichEditorHandle {
  getHtml: () => string;
  setHtml: (html: string) => void;
  insertHtml: (html: string) => void;
  toggleCode: () => boolean;
  isCodeMode: () => boolean;
}

const RichEditor = forwardRef<RichEditorHandle, { id: string; name: string; defaultValue: string; base: string }>(
  function RichEditor({ id, name, defaultValue, base }, ref) {
    const areaRef = useRef<HTMLTextAreaElement>(null);
    const edRef = useRef<TinyEditor>(null);
    // Safety: TinyMCE normalises HTML. Until the admin really edits, the ORIGINAL stored HTML
    // is what gets saved, so opening + saving an article never rewrites its content.
    const dirtyRef = useRef(false);
    const readyRef = useRef(false);
    const codeStartRef = useRef('');
    const originalRef = useRef(defaultValue);
    const [codeMode, setCodeMode] = useState(false);
    const [status, setStatus] = useState<'loading' | 'ready' | 'fallback'>('loading');

    useEffect(() => {
      let cancelled = false;
      const api = assetsApi(base);
      loadTiny().then(() => {
        if (cancelled || !areaRef.current || !window.tinymce) return;
        window.tinymce.init({
          target: areaRef.current,
          height: window.innerWidth <= 768 ? 340 : 440,
          menubar: false,
          branding: false,
          promotion: false,
          toolbar_mode: 'sliding',
          plugins: 'advlist autolink lists link image charmap preview anchor searchreplace visualblocks code fullscreen insertdatetime media table help wordcount',
          toolbar: 'undo redo | blocks | bold italic underline strikethrough | forecolor backcolor | alignleft aligncenter alignright alignjustify | bullist numlist outdent indent | table link image code | removeformat preview',
          content_style: 'body { font-family: -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif; font-size: 15px; line-height: 1.65; padding: 8px 12px; } img { max-width: 100%; height: auto; } table { border-collapse: collapse; } td, th { border: 1px solid #cbd5e1; padding: 6px 10px; }',
          relative_urls: false,
          remove_script_host: false,
          convert_urls: false,
          automatic_uploads: true,
          // never let TinyMCE rewrite the textarea on form submit (we decide what is saved)
          add_form_submit_trigger: false,
          submit_patch: false,
          images_upload_handler: async (blobInfo: any) => {
            const raw = blobInfo.blob();
            const file = new File([raw], blobInfo.filename() || 'image.png', { type: raw.type || 'image/png' });
            const r = await api.upload(file);
            return r.url;
          },
          setup: (editor: TinyEditor) => {
            edRef.current = editor;
            const userEdit = () => {
              if (!readyRef.current) return;
              dirtyRef.current = true;
              if (areaRef.current) areaRef.current.value = editor.getContent();
            };
            editor.on('input keyup change undo redo ExecCommand', userEdit);
            editor.on('init', () => {
              if (cancelled) return;
              setStatus('ready');
              window.setTimeout(() => { readyRef.current = true; }, 400);
            });
          },
        });
      }).catch(() => { if (!cancelled) setStatus('fallback'); });
      return () => {
        cancelled = true;
        try { edRef.current?.remove(); } catch { /* ignore */ }
        edRef.current = null;
      };
    }, [base]);

    useImperativeHandle(ref, () => ({
      getHtml: () => {
        if (codeMode && areaRef.current && areaRef.current.value !== codeStartRef.current) return areaRef.current.value;
        if (!dirtyRef.current) return originalRef.current;
        return edRef.current && !codeMode ? edRef.current.getContent() : areaRef.current?.value || '';
      },
      setHtml: (html: string) => {
        dirtyRef.current = true;
        if (areaRef.current) areaRef.current.value = html;
        if (edRef.current && !codeMode) edRef.current.setContent(html);
      },
      insertHtml: (html: string) => {
        dirtyRef.current = true;
        if (edRef.current && !codeMode) { edRef.current.insertContent(html); if (areaRef.current) areaRef.current.value = edRef.current.getContent(); return; }
        if (areaRef.current) areaRef.current.value = (areaRef.current.value ? areaRef.current.value + '\n\n' : '') + html;
      },
      toggleCode: () => {
        const ed = edRef.current;
        if (!ed || !areaRef.current) return codeMode;
        if (!codeMode) {
          if (dirtyRef.current) areaRef.current.value = ed.getContent(); // else keep the original stored HTML
          codeStartRef.current = areaRef.current.value;
          ed.hide(); setCodeMode(true); return true;
        }
        if (areaRef.current.value !== codeStartRef.current) dirtyRef.current = true;
        ed.show(); readyRef.current = false; ed.setContent(areaRef.current.value);
        window.setTimeout(() => { readyRef.current = true; }, 400);
        setCodeMode(false); return false;
      },
      isCodeMode: () => codeMode,
    }), [codeMode]);

    return (
      <div className="cbt-rich-editor">
        <textarea ref={areaRef} id={id} name={name} className="form-control" rows={16} defaultValue={defaultValue}
          style={status === 'ready' && !codeMode ? { visibility: 'hidden' } : undefined} />
        {status === 'loading' && <span className="cbt-form-hint">Loading editor…</span>}
        {status === 'fallback' && <span className="cbt-form-hint">Rich editor could not load — you can still write HTML here.</span>}
      </div>
    );
  }
);

export default RichEditor;
