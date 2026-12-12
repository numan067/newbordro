import { useState, useEffect, useCallback } from 'react';
import { History, Trash2, RefreshCw, ArrowUpRight } from 'lucide-react';
import {
  fetchBordroHistory,
  deleteBordroRecord,
  type BordroKayit,
} from '@/lib/supabase';
import { formatTL, AY_ADLARI } from '@/lib/bordro';

interface HistoryScreenProps {
  onLoadRecord: (record: BordroKayit) => void;
}

export function HistoryScreen({ onLoadRecord }: HistoryScreenProps) {
  const [records, setRecords] = useState<BordroKayit[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchRecords = useCallback(async () => {
    setErrorMessage(null);
    setLoading(true);
    try {
      const data = await fetchBordroHistory();
      setRecords(data);
    } catch {
      setErrorMessage('Geçmiş kayıtları yüklenemedi.');
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const confirmDelete = async () => {
    if (!pendingDeleteId) return;
    setDeleting(true);
    try {
      await deleteBordroRecord(pendingDeleteId);
      setRecords((prev) => prev.filter((r) => r.id !== pendingDeleteId));
      setPendingDeleteId(null);
    } catch {
      setErrorMessage('Kayıt silinemedi.');
      setPendingDeleteId(null);
    } finally {
      setDeleting(false);
    }
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString('tr-TR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="view-enter">
      {errorMessage && (
        <div className="notice-banner error">
          <span>{errorMessage}</span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setErrorMessage(null)}>
            Kapat
          </button>
        </div>
      )}

      <section className="p-card stagger-1">
        <div className="p-card-header">
          <div>
            <h2 className="p-card-title">
              <span className="icon-tile-sm tone-indigo">
                <History size={13} />
              </span>
              <span>Hesaplama Geçmişi</span>
            </h2>
            <div className="p-card-meta" style={{ marginTop: 2 }}>
              {records.length} kayıtlı bordro hesaplaması
            </div>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={fetchRecords}>
            <RefreshCw size={13} />
            <span>Yenile</span>
          </button>
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 36 }}>
            <div className="spinner" />
          </div>
        ) : records.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px 14px' }}>
            <History size={34} color="var(--text-muted)" strokeWidth={1.6} />
            <div style={{ fontSize: 14.5, fontWeight: 700, marginTop: 10 }}>Henüz kayıt yok</div>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 4 }}>
              Maaş Hesaplama sekmesinden bir bordro hesaplayıp geçmişe kaydedin.
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {records.map((item) => (
              <div
                key={item.id}
                style={{
                  background: 'var(--bg-subtle)',
                  border: '1px solid var(--border-hairline)',
                  borderRadius: 14,
                  padding: '10px 12px',
                }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    marginBottom: 8,
                  }}>
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 800 }}>
                      {AY_ADLARI[item.ay] || 'Ay'}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {formatDate(item.created_at)}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => onLoadRecord(item)}
                      title="Hesaplayıcıya Aktar">
                      <ArrowUpRight size={13} />
                      <span>Yükle</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => setPendingDeleteId(item.id)}
                      aria-label="Kaydı sil">
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                <div className="output-grid" style={{ marginBottom: 0 }}>
                  <div className="output-box" style={{ background: 'var(--bg-surface)' }}>
                    <div className="output-label">Net Maaş</div>
                    <div className="output-val pos">{formatTL(item.net_maas)}</div>
                  </div>
                  <div className="output-box" style={{ background: 'var(--bg-surface)' }}>
                    <div className="output-label">Brüt Maaş</div>
                    <div className="output-val">{formatTL(item.brut_maas)}</div>
                  </div>
                  <div className="output-box" style={{ background: 'var(--bg-surface)' }}>
                    <div className="output-label">Saat Ücreti</div>
                    <div className="output-val">{item.saat_ucreti.toLocaleString('tr-TR')} TL</div>
                  </div>
                  <div className="output-box" style={{ background: 'var(--bg-surface)' }}>
                    <div className="output-label">İkramiye</div>
                    <div className="output-val">{formatTL(item.ikramiye_net)}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {pendingDeleteId && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card">
            <div className="modal-header">
              <h3 className="modal-title">Silme Onayı</h3>
            </div>
            <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)' }}>
              Bu hesaplama kaydını kalıcı olarak silmek istediğinize emin misiniz?
            </p>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setPendingDeleteId(null)}
                disabled={deleting}>
                İptal
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={confirmDelete}
                disabled={deleting}>
                {deleting ? 'Siliniyor...' : 'Sil'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
