import { useState } from 'react';
import { Copy, MessageCircle, Sparkles } from 'lucide-react';
import { api, errMsg } from '../api';
import { Button, ErrorBox, Modal, inputCls, waLink } from './ui';

// Alur: Buat dengan AI -> admin meninjau & menyunting -> simpan. Pengiriman tetap manual oleh admin.
export default function DraftModal({ reminder, onClose, onSaved }) {
  const [text, setText] = useState(reminder.draft || '');
  const [source, setSource] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const run = async (fn) => { setBusy(true); setError(''); try { await fn(); } catch (e) { setError(errMsg(e)); } finally { setBusy(false); } };

  const generate = () => run(async () => {
    const r = await api.post(`/reminders/${reminder.id}/generate-draft`);
    setText(r.draft); setSource(r.source);
  });
  const save = () => run(async () => { await api.put(`/reminders/${reminder.id}`, { draft: text }); onSaved(); onClose(); });
  const copy = async () => { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); };

  return (
    <Modal title={`Draft untuk ${reminder.customer_name}`} onClose={onClose}>
      <div className="space-y-3">
        <p className="text-xs text-neutral-500">{reminder.schedule_title} · pesan dikirim manual oleh admin, lalu tandai statusnya.</p>
        {reminder.draft_stale && <div className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">Jadwal berubah sejak draft dibuat. Buat ulang draft agar tanggal dan jam sesuai.</div>}
        <textarea className={inputCls} rows={7} value={text} onChange={(e) => setText(e.target.value)} placeholder="Klik “Buat dengan AI” atau tulis draft sendiri…" />
        {source && <p className="text-xs text-neutral-400">Dibuat dengan {source === 'template' ? 'template cadangan' : 'Generative AI'}. Periksa kembali sebelum dikirim.</p>}
        <ErrorBox>{error}</ErrorBox>
        <div className="flex flex-wrap gap-2">
          <Button variant="soft" onClick={generate} disabled={busy}><Sparkles size={15} />{busy ? 'Memproses…' : 'Buat dengan AI'}</Button>
          <Button variant="ghost" onClick={copy} disabled={!text.trim()}><Copy size={15} />{copied ? 'Tersalin' : 'Salin'}</Button>
          <a href={text.trim() ? waLink(reminder.customer_phone, text) : undefined} target="_blank" rel="noreferrer"
             className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-neutral-200 ${text.trim() ? 'text-neutral-700 hover:bg-neutral-50' : 'pointer-events-none opacity-50'}`}>
            <MessageCircle size={15} />WhatsApp
          </a>
        </div>
        <Button className="w-full" onClick={save} disabled={busy}>Simpan draft</Button>
      </div>
    </Modal>
  );
}
