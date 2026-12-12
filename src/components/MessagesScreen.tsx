import { useState, useEffect } from 'react';
import {
  MessageSquare,
  Send,
  ShieldAlert,
  Users,
  Plus,
  X,
  CheckCircle2,
} from 'lucide-react';
import {
  fetchPublicMessages,
  sendPublicMessage,
  sendPrivateAdminMessage,
  readStoredSession,
  type AppMessageItem,
} from '@/lib/firebase';

export function MessagesScreen() {
  const sessionUser = readStoredSession();
  const [messages, setMessages] = useState<AppMessageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Composer modal state: 'public' | 'admin' | null
  const [composerMode, setComposerMode] = useState<'public' | 'admin' | null>(null);
  const [adSoyad, setAdSoyad] = useState(() => sessionUser?.adSoyad || '');
  const [email, setEmail] = useState(() => sessionUser?.email || '');
  const [konu, setKonu] = useState('');
  const [mesajMetin, setMesajMetin] = useState('');
  const [sending, setSending] = useState(false);

  const loadMessages = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const list = await fetchPublicMessages();
      setMessages(list);
    } catch {
      setErrorMsg('Mesajlar yüklenemedi. Lütfen tekrar deneyin.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMessages();
  }, []);

  const openComposer = (mode: 'public' | 'admin') => {
    const s = readStoredSession();
    if (!adSoyad && s?.adSoyad) setAdSoyad(s.adSoyad);
    if (!email && s?.email) setEmail(s.email);
    setKonu('');
    setMesajMetin('');
    setErrorMsg(null);
    setSuccessMsg(null);
    setComposerMode(mode);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adSoyad.trim() || !mesajMetin.trim()) return;
    setSending(true);
    setErrorMsg(null);
    try {
      if (composerMode === 'admin') {
        await sendPrivateAdminMessage({
          adSoyad,
          email,
          konu,
          mesaj: mesajMetin,
        });
        setSuccessMsg('Özel mesajınız yalnızca yöneticiye iletildi.');
      } else {
        await sendPublicMessage({
          adSoyad,
          email,
          mesaj: mesajMetin,
        });
        setSuccessMsg('Mesajınız genel mesaj panosunda yayınlandı.');
        await loadMessages();
      }
      setComposerMode(null);
      setMesajMetin('');
      setKonu('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? `Gönderilemedi: ${err.message}` : 'Mesaj gönderilemedi.',
      );
    } finally {
      setSending(false);
    }
  };

  const formatTarih = (iso: string) => {
    if (!iso || Number.isNaN(Date.parse(iso))) return '-';
    return new Date(iso).toLocaleString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="view-enter">
      {successMsg && (
        <div className="notice-banner success">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <CheckCircle2 size={15} />
            <span>{successMsg}</span>
          </span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setSuccessMsg(null)}>
            Kapat
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="notice-banner error">
          <span>{errorMsg}</span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setErrorMsg(null)}>
            Kapat
          </button>
        </div>
      )}

      {/* 1. Yöneticiye Özel Mesaj & Genel Mesaj Hızlı Kartları */}
      <div className="fields-grid-2 stagger-1" style={{ marginBottom: 10 }}>
        <button
          type="button"
          className="quick-entry-card"
          style={{ marginBottom: 0, padding: '12px 11px' }}
          onClick={() => openComposer('admin')}>
          <div style={{ minWidth: 0 }}>
            <div className="quick-shift-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span className="icon-tile-sm tone-rose" style={{ width: 24, height: 24 }}>
                <ShieldAlert size={13} />
              </span>
              <span>Yöneticiye Yaz</span>
            </div>
            <p className="quick-shift-desc" style={{ marginTop: 3 }}>
              Gizli · Sadece yönetici görür
            </p>
          </div>
        </button>

        <button
          type="button"
          className="quick-entry-card"
          style={{ marginBottom: 0, padding: '12px 11px' }}
          onClick={() => openComposer('public')}>
          <div style={{ minWidth: 0 }}>
            <div className="quick-shift-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span className="icon-tile-sm tone-indigo" style={{ width: 24, height: 24 }}>
                <Plus size={14} />
              </span>
              <span>Genel Mesaj Yaz</span>
            </div>
            <p className="quick-shift-desc" style={{ marginTop: 3 }}>
              Görüş ve öneri paylaş
            </p>
          </div>
        </button>
      </div>

      {/* 2. Genel Mesaj Panosu */}
      <section className="p-card stagger-2">
        <div className="p-card-header">
          <h2 className="p-card-title">
            <span className="icon-tile-sm tone-indigo">
              <Users size={13} />
            </span>
            <span>Genel Mesajlar</span>
          </h2>
          <button type="button" className="btn btn-secondary btn-sm" onClick={loadMessages}>
            Yenile
          </button>
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 32 }}>
            <div className="spinner" />
          </div>
        ) : messages.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '28px 12px', color: 'var(--text-muted)' }}>
            <MessageSquare size={32} strokeWidth={1.5} />
            <div style={{ fontSize: 13.5, fontWeight: 700, marginTop: 8 }}>
              Henüz genel mesaj yazılmamış
            </div>
            <div style={{ fontSize: 12, marginTop: 3 }}>
              İlk mesajı paylaşabilir veya yöneticiye özel mesaj gönderebilirsiniz.
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {messages.map((m) => (
              <div key={m.id} className="msg-card">
                <div className="msg-card-head">
                  <span className="msg-card-author">{m.adSoyad}</span>
                  <span className="msg-card-date num">{formatTarih(m.tarih)}</span>
                </div>
                <div className="msg-card-body">{m.mesaj}</div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Mesaj Yazma Modalı */}
      {composerMode && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setComposerMode(null);
          }}>
          <div className="modal-card">
            <div className="modal-header">
              <div>
                <h3 className="modal-title">
                  {composerMode === 'admin'
                    ? 'Yöneticiye Özel Mesaj Gönder'
                    : 'Genel Mesaj Panosuna Yaz'}
                </h3>
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
                  {composerMode === 'admin'
                    ? 'Bu mesaj herkese açık yayınlanmaz, sadece yönetim panelinden görülür.'
                    : 'Mesajınız Mesajlar bölümünde diğer kullanıcılar tarafından da görülebilir.'}
                </div>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setComposerMode(null)}>
                <X size={15} />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="field-group">
                <label className="field-label" htmlFor="msg-ad">
                  Ad Soyad
                </label>
                <input
                  id="msg-ad"
                  type="text"
                  required
                  className="input-control"
                  placeholder="Adınız Soyadınız"
                  value={adSoyad}
                  onChange={(e) => setAdSoyad(e.target.value)}
                />
              </div>

              {composerMode === 'admin' && (
                <>
                  <div className="field-group">
                    <label className="field-label" htmlFor="msg-email">
                      E-posta (Opsiyonel)
                    </label>
                    <input
                      id="msg-email"
                      type="email"
                      className="input-control"
                      placeholder="ornek@mail.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="msg-konu">
                      Konu
                    </label>
                    <input
                      id="msg-konu"
                      type="text"
                      className="input-control"
                      placeholder="Örn: Vardiya / Bordro Hakkında"
                      value={konu}
                      onChange={(e) => setKonu(e.target.value)}
                    />
                  </div>
                </>
              )}

              <div className="field-group">
                <label className="field-label" htmlFor="msg-body">
                  Mesajınız
                </label>
                <textarea
                  id="msg-body"
                  required
                  className="textarea-control"
                  placeholder={
                    composerMode === 'admin'
                      ? 'Yöneticiye iletmek istediğiniz özel mesajı yazın...'
                      : 'Görüş, öneri veya mesajınızı yazın...'
                  }
                  value={mesajMetin}
                  onChange={(e) => setMesajMetin(e.target.value)}
                />
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setComposerMode(null)}
                  disabled={sending}>
                  İptal
                </button>
                <button type="submit" className="btn btn-primary" disabled={sending}>
                  <Send size={14} />
                  <span>
                    {sending
                      ? 'Gönderiliyor...'
                      : composerMode === 'admin'
                        ? 'Yöneticiye Gönder'
                        : 'Gönder'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
