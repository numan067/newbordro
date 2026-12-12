import { useState, useMemo } from 'react';
import { Plus, Trash2, Scale, TrendingUp } from 'lucide-react';
import {
  hesaplaFark,
  yillikOrtalamaHesapla,
  formatTL,
  type AppSettingsData,
  type CocukKademe,
  type FarkAyInput,
} from '@/lib/bordro';

interface DiffScreenProps {
  aktifVeri: AppSettingsData;
}

const DEFAULT_AYLAR: FarkAyInput[] = [
  { id: 1, cs: 232.5, fm: 0, gz: 0, ub: 0, db: 0, rfm: 0, yol: 0 },
  { id: 2, cs: 210, fm: 0, gz: 0, ub: 0, db: 0, rfm: 0, yol: 0 },
  { id: 3, cs: 232.5, fm: 0, gz: 0, ub: 0, db: 0, rfm: 0, yol: 0 },
];

export function DiffScreen({ aktifVeri }: DiffScreenProps) {
  const [mode, setMode] = useState<'fark' | 'yillik'>('fark');

  // --- FARK STATE ---
  const [eskiSu, setEskiSu] = useState('');
  const [yeniSu, setYeniSu] = useState('');
  const [vergiDilimi, setVergiDilimi] = useState(0.15);
  const [aylar, setAylar] = useState<FarkAyInput[]>(DEFAULT_AYLAR);

  // --- YILLIK STATE ---
  const [yillikSu, setYillikSu] = useState('');
  const [servisVar, setServisVar] = useState(false);
  const [cocuklar, setCocuklar] = useState<{ id: number; kademe: CocukKademe }[]>([]);

  const handleEskiSuChange = (val: string) => {
    setEskiSu(val);
    const num = parseFloat(val) || 0;
    setYeniSu(num > 0 ? (num * 1.16).toFixed(2) : '');
  };

  const updateAyField = (id: number, field: keyof Omit<FarkAyInput, 'id'>, value: number) => {
    setAylar((prev) => prev.map((a) => (a.id === id ? { ...a, [field]: value } : a)));
  };

  const addAy = () => {
    const nextId = aylar.length > 0 ? Math.max(...aylar.map((a) => a.id)) + 1 : 1;
    setAylar((prev) => [
      ...prev,
      { id: nextId, cs: 225, fm: 0, gz: 0, ub: 0, db: 0, rfm: 0, yol: 0 },
    ]);
  };

  const removeAy = (id: number) => {
    setAylar((prev) => prev.filter((a) => a.id !== id));
  };

  const farkSonuc = useMemo(
    () =>
      hesaplaFark(
        parseFloat(eskiSu) || 0,
        parseFloat(yeniSu) || 0,
        vergiDilimi,
        aylar,
        aktifVeri.sosyal || {},
      ),
    [eskiSu, yeniSu, vergiDilimi, aylar, aktifVeri.sosyal],
  );

  const yillikSonuc = useMemo(
    () =>
      yillikOrtalamaHesapla(
        parseFloat(yillikSu) || 0,
        servisVar,
        cocuklar.map((c) => c.kademe),
        aktifVeri,
      ),
    [yillikSu, servisVar, cocuklar, aktifVeri],
  );

  const addCocuk = () => {
    const nextId = cocuklar.length > 0 ? Math.max(...cocuklar.map((c) => c.id)) + 1 : 1;
    setCocuklar((prev) => [...prev, { id: nextId, kademe: 'ana_ilkokul' }]);
  };

  return (
    <div className="view-enter">
      <div style={{ marginBottom: 10 }}>
        <div className="segmented-bar" style={{ width: '100%' }}>
          <button
            type="button"
            className={`segmented-btn ${mode === 'fark' ? 'active' : ''}`}
            style={{ flex: 1 }}
            onClick={() => setMode('fark')}>
            Fark Hesaplaması
          </button>
          <button
            type="button"
            className={`segmented-btn ${mode === 'yillik' ? 'active' : ''}`}
            style={{ flex: 1 }}
            onClick={() => setMode('yillik')}>
            Yıllık Ortalama
          </button>
        </div>
      </div>

      {mode === 'fark' ? (
        <>
          <section className="p-card stagger-1">
            <div className="p-card-header">
              <div>
                <h2 className="p-card-title">
                  <span className="icon-tile-sm tone-indigo">
                    <Scale size={13} />
                  </span>
                  <span>Fark Hesaplaması</span>
                </h2>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                  Otomatik +%16 zam oranı uygulanır
                </div>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={addAy}>
                <Plus size={13} />
                <span>Ay Ekle</span>
              </button>
            </div>

            <div className="fields-grid-2" style={{ marginBottom: 12 }}>
              <div className="field-group">
                <label className="field-label" htmlFor="diff-eski">
                  Eski Saat Ücreti (TL)
                </label>
                <input
                  id="diff-eski"
                  type="number"
                  step="0.01"
                  className="input-control num"
                  placeholder="0.00"
                  value={eskiSu}
                  onChange={(e) => handleEskiSuChange(e.target.value)}
                />
              </div>
              <div className="field-group">
                <label className="field-label" htmlFor="diff-yeni">
                  Yeni Saat Ücreti (TL)
                </label>
                <input
                  id="diff-yeni"
                  type="number"
                  step="0.01"
                  className="input-control num"
                  placeholder="Otomatik"
                  value={yeniSu}
                  onChange={(e) => setYeniSu(e.target.value)}
                />
              </div>
              <div className="field-group" style={{ gridColumn: 'span 2' }}>
                <label className="field-label" htmlFor="diff-tax">
                  Vergi Dilimi
                </label>
                <select
                  id="diff-tax"
                  className="select-control"
                  value={vergiDilimi}
                  onChange={(e) => setVergiDilimi(Number(e.target.value))}>
                  <option value={0.15}>%15</option>
                  <option value={0.2}>%20</option>
                  <option value={0.27}>%27</option>
                  <option value={0.35}>%35</option>
                </select>
              </div>
            </div>

            {/* YATAY KAYDIRMASIZ MOBİL DÖNEM KARTLARI */}
            <div className="fark-ay-list">
              {aylar.map((item, idx) => (
                <div key={item.id} className="fark-ay-card">
                  <div className="fark-ay-head">
                    <span className="fark-ay-title num">{idx + 1}. Ay Kalemleri</span>
                    {idx > 0 && (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        aria-label="Ayı sil"
                        onClick={() => removeAy(item.id)}>
                        <Trash2 size={12} />
                        <span>Sil</span>
                      </button>
                    )}
                  </div>

                  <div className="fields-grid-3" style={{ marginBottom: 7 }}>
                    <div className="field-group">
                      <label className="field-label">Çalışma (Sa)</label>
                      <input
                        type="number"
                        step="0.5"
                        className="input-control num"
                        value={item.cs}
                        onChange={(e) =>
                          updateAyField(item.id, 'cs', parseFloat(e.target.value) || 0)
                        }
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">F.Mesai (Sa)</label>
                      <input
                        type="number"
                        step="0.5"
                        className="input-control num"
                        value={item.fm}
                        onChange={(e) =>
                          updateAyField(item.id, 'fm', parseFloat(e.target.value) || 0)
                        }
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">Gece (Sa)</label>
                      <input
                        type="number"
                        step="0.5"
                        className="input-control num"
                        value={item.gz}
                        onChange={(e) =>
                          updateAyField(item.id, 'gz', parseFloat(e.target.value) || 0)
                        }
                      />
                    </div>
                  </div>

                  <div className="fields-grid-2">
                    <div className="field-group">
                      <label className="field-label">U. Bayram (Sa)</label>
                      <input
                        type="number"
                        step="0.5"
                        className="input-control num"
                        value={item.ub}
                        onChange={(e) =>
                          updateAyField(item.id, 'ub', parseFloat(e.target.value) || 0)
                        }
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">D. Bayram (Sa)</label>
                      <input
                        type="number"
                        step="0.5"
                        className="input-control num"
                        value={item.db}
                        onChange={(e) =>
                          updateAyField(item.id, 'db', parseFloat(e.target.value) || 0)
                        }
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">R. Tatil FM (Sa)</label>
                      <input
                        type="number"
                        step="0.5"
                        className="input-control num"
                        value={item.rfm}
                        onChange={(e) =>
                          updateAyField(item.id, 'rfm', parseFloat(e.target.value) || 0)
                        }
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">Yol Ücreti</label>
                      <select
                        className="select-control"
                        value={item.yol}
                        onChange={(e) =>
                          updateAyField(item.id, 'yol', Number(e.target.value))
                        }>
                        <option value={0}>Yok</option>
                        <option value={1}>Var</option>
                      </select>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="p-card stagger-2">
            <div className="net-salary-hero">
              <div className="net-salary-label">Toplam Net Fark</div>
              <div className="net-salary-value">{formatTL(farkSonuc.toplamNetFark)}</div>
            </div>

            <div className="ledger-table">
              {farkSonuc.aySonuclari.map((ayRes, idx) => (
                <div key={ayRes.id} className="ledger-row">
                  <span className="ledger-label">{idx + 1}. Ay Net Fark</span>
                  <span className="ledger-val">{formatTL(ayRes.netFark)}</span>
                </div>
              ))}
              <div className="ledger-row">
                <span className="ledger-label">İkramiye Farkı</span>
                <span className="ledger-val">{formatTL(farkSonuc.ikramiyeFarki)}</span>
              </div>
              <div className="ledger-row">
                <span className="ledger-label">Bayram Farkı (Sabit)</span>
                <span className="ledger-val pos">{formatTL(farkSonuc.sabitBayramFarki)}</span>
              </div>
              <div className="ledger-row">
                <span className="ledger-label">Gece Zammı Birim Farkı</span>
                <span className="ledger-val">{formatTL(farkSonuc.geceZammiBirimFark)}</span>
              </div>
            </div>
          </section>
        </>
      ) : (
        <>
          <section className="p-card stagger-1">
            <div className="p-card-header">
              <div>
                <h2 className="p-card-title">
                  <span className="icon-tile-sm tone-emerald">
                    <TrendingUp size={13} />
                  </span>
                  <span>Yıllık Maaş Simülasyonu</span>
                </h2>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                  Kümülatif vergi matrahı · Nisan, Temmuz, Ekim ikramiyeli
                </div>
              </div>
              <button type="button" className="btn btn-secondary btn-sm" onClick={addCocuk}>
                <Plus size={13} />
                <span>Çocuk Ekle</span>
              </button>
            </div>

            <div className="fields-grid-2">
              <div className="field-group">
                <label className="field-label" htmlFor="yillik-su">
                  Saat Ücreti (TL)
                </label>
                <input
                  id="yillik-su"
                  type="number"
                  step="0.01"
                  className="input-control num"
                  placeholder="Örn: 200.00"
                  value={yillikSu}
                  onChange={(e) => setYillikSu(e.target.value)}
                />
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="yillik-servis">
                  Servis Ücreti
                </label>
                <select
                  id="yillik-servis"
                  className="select-control"
                  value={servisVar ? '1' : '0'}
                  onChange={(e) => setServisVar(e.target.value === '1')}>
                  <option value="0">Yok</option>
                  <option value="1">Var</option>
                </select>
              </div>
            </div>

            {cocuklar.length > 0 && (
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 6,
                  marginTop: 10,
                  paddingTop: 10,
                  borderTop: '1px solid var(--border-hairline)',
                }}>
                {cocuklar.map((c) => (
                  <div key={c.id} style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
                    <select
                      className="select-control"
                      style={{ width: 140 }}
                      value={c.kademe}
                      onChange={(e) =>
                        setCocuklar((prev) =>
                          prev.map((row) =>
                            row.id === c.id ? { ...row, kademe: e.target.value as CocukKademe } : row,
                          ),
                        )
                      }>
                      <option value="ana_ilkokul">Ana-İlkokul</option>
                      <option value="ortaogretim">Ortaöğretim</option>
                      <option value="lise">Lise</option>
                      <option value="universite">Üniversite</option>
                    </select>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => setCocuklar((prev) => prev.filter((row) => row.id !== c.id))}>
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="p-card stagger-2">
            <div className="net-salary-hero">
              <div className="net-salary-label">Ortalama Aylık Net Maaş</div>
              <div className="net-salary-value">{formatTL(yillikSonuc.ortalamaAylikMaas)}</div>
            </div>

            <div className="ledger-table">
              {yillikSonuc.dilimDagilimi.map((d) => (
                <div
                  key={d.etiket}
                  className="ledger-row"
                  style={{ alignItems: 'flex-start', gap: 12 }}>
                  <span className="ledger-label" style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                    {d.etiket} Dilimi
                  </span>
                  <span
                    style={{
                      fontSize: 12,
                      textAlign: 'right',
                      color: d.aylar.length > 0 ? 'var(--text-primary)' : 'var(--text-muted)',
                    }}>
                    {d.aylar.length > 0 ? d.aylar.join(', ') : 'Bu yıl girilmedi'}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="p-card stagger-3">
            <div className="p-card-header">
              <h3 className="p-card-title">12 Aylık Dağılım</h3>
              <span className="p-card-meta">Kümülatif tablo</span>
            </div>
            {yillikSonuc.aylikDetaylar.length === 0 ? (
              <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: 12.5 }}>
                12 aylık simülasyonu görmek için saat ücretinizi girin.
              </div>
            ) : (
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Ay</th>
                      <th>Dilim</th>
                      <th className="text-right">Brüt</th>
                      <th className="text-right">Net Maaş</th>
                    </tr>
                  </thead>
                  <tbody>
                    {yillikSonuc.aylikDetaylar.map((m) => (
                      <tr key={m.ay}>
                        <td style={{ fontWeight: 700 }}>{m.ad}</td>
                        <td className="num">{m.dilimEtiket}</td>
                        <td className="text-right num">{formatTL(m.brut)}</td>
                        <td
                          className="text-right num"
                          style={{ fontWeight: 700, color: 'var(--success-text)' }}>
                          {formatTL(m.net)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
