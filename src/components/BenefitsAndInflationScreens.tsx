import { useState, useMemo } from 'react';
import { Search, Calculator, Gift, TrendingUp, X } from 'lucide-react';
import { SOSYAL_TANIMLAR, ENF_AYLAR, type AppSettingsData } from '@/lib/bordro';

const BENEFIT_TONES = ['tone-indigo', 'tone-emerald', 'tone-sky', 'tone-violet', 'tone-amber', 'tone-rose'];

export function BenefitsScreen({ aktifVeri }: { aktifVeri: AppSettingsData }) {
  const [arama, setArama] = useState('');

  const yil1 = aktifVeri.yil1 || '2026';
  const yil2 = aktifVeri.yil2 || '2027';
  const sosyalKayitlari = aktifVeri.sosyal || {};

  const filtered = useMemo(() => {
    const q = arama.toLocaleLowerCase('tr').trim();
    if (!q) return SOSYAL_TANIMLAR;
    return SOSYAL_TANIMLAR.filter((item) => item.adi.toLocaleLowerCase('tr').includes(q));
  }, [arama]);

  return (
    <div className="view-enter">
      <section className="p-card stagger-1">
        <div className="p-card-header" style={{ flexWrap: 'wrap' }}>
          <h2 className="p-card-title">
            <span className="icon-tile-sm tone-emerald">
              <Gift size={13} />
            </span>
            <span>Sosyal Haklar ve Yardımlar</span>
          </h2>
          <span className="p-card-meta">
            {yil1} / {yil2} · {filtered.length} kalem
          </span>
        </div>

        <div style={{ position: 'relative', marginBottom: 10 }}>
          <Search
            size={14}
            color="var(--text-muted)"
            style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }}
          />
          <input
            type="text"
            className="input-control"
            style={{ paddingLeft: 32 }}
            placeholder="Yardım adı ara..."
            value={arama}
            onChange={(e) => setArama(e.target.value)}
          />
        </div>

        {filtered.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 28 }}>
            Aramanızla eşleşen sosyal yardım bulunamadı.
          </div>
        ) : (
          <div>
            <div className="benefits-header-row">
              <span>Sosyal Yardım Kalemi</span>
              <div className="benefits-header-years">
                <span className="benefits-header-yr num">{yil1}</span>
                <span className="benefits-header-yr highlight num">{yil2}</span>
              </div>
            </div>

            <div className="benefits-list">
              {filtered.map((item, idx) => {
                const kayit = sosyalKayitlari[item.id] || {};
                const tone = BENEFIT_TONES[idx % BENEFIT_TONES.length];
                return (
                  <div key={item.id} className="benefit-card">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                      <span
                        className={`icon-tile-sm ${tone} num`}
                        style={{ width: 20, height: 20, fontSize: 10, fontWeight: 700, borderRadius: 6 }}>
                        {idx + 1}
                      </span>
                      <div className="benefit-card-name">{item.adi}</div>
                    </div>
                    <div className="benefit-cols">
                      <div className="benefit-col-box">
                        <div className="benefit-col-val">{kayit._yil1 || '-'}</div>
                      </div>
                      <div className="benefit-col-box highlight">
                        <div className="benefit-col-val">{kayit._yil2 || '-'}</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export function InflationScreen({ aktifVeri }: { aktifVeri: AppSettingsData }) {
  const [saatUcreti, setSaatUcreti] = useState('');
  const [sonucModalOpen, setSonucModalOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const enfData = aktifVeri.enflasyon || {};
  const seneEtiket = (aktifVeri.enflasyonSene || aktifVeri.yil1 || '2026').toString().trim();

  const { rows, maxAylik, ilk6AyOran, ikinci6AyOran } = useMemo(() => {
    let birikimli = 1;
    let basladi = false;
    let ilk6AyBirikimli = 1;
    let basladiIlk6 = false;
    let ikinci6AyBirikimli = 1;
    let basladi6 = false;
    let maxVal = 1;

    const computedRows = ENF_AYLAR.map((ay, index) => {
      const valStr = enfData[index];
      const aylikVal =
        valStr !== undefined && valStr !== ''
          ? parseFloat(valStr.toString().replace(',', '.'))
          : NaN;

      let aylikGosterim = '-';
      let birikimliGosterim = '-';
      let aylikNum = 0;

      if (!Number.isNaN(aylikVal)) {
        aylikNum = aylikVal;
        if (aylikVal > maxVal) maxVal = aylikVal;
        aylikGosterim = aylikVal.toFixed(2).replace('.', ',');
        if (!basladi) {
          birikimli = 1 + aylikVal / 100;
          basladi = true;
        } else {
          birikimli = birikimli * (1 + aylikVal / 100);
        }
        const birikimliVal = (birikimli - 1) * 100;
        birikimliGosterim = birikimliVal.toFixed(2).replace('.', ',');

        if (index >= 0 && index <= 5) {
          if (!basladiIlk6) {
            ilk6AyBirikimli = 1 + aylikVal / 100;
            basladiIlk6 = true;
          } else {
            ilk6AyBirikimli = ilk6AyBirikimli * (1 + aylikVal / 100);
          }
        }

        if (index >= 6 && index <= 11) {
          if (!basladi6) {
            ikinci6AyBirikimli = 1 + aylikVal / 100;
            basladi6 = true;
          } else {
            ikinci6AyBirikimli = ikinci6AyBirikimli * (1 + aylikVal / 100);
          }
        }
      }

      return {
        ay,
        aylikNum,
        aylikGosterim,
        birikimliGosterim,
      };
    });

    return {
      rows: computedRows,
      maxAylik: maxVal,
      ilk6AyOran: basladiIlk6 ? (ilk6AyBirikimli - 1) * 100 : 0,
      ikinci6AyOran: basladi6 ? (ikinci6AyBirikimli - 1) * 100 : 0,
    };
  }, [enfData]);

  const handleHesapla = () => {
    const val = parseFloat(saatUcreti);
    if (!saatUcreti || Number.isNaN(val) || val <= 0) {
      setErrorMsg('Lütfen geçerli bir mevcut saat ücreti girin.');
      return;
    }
    setErrorMsg(null);
    setSonucModalOpen(true);
  };

  const mevcutUcret = parseFloat(saatUcreti) || 0;
  const toplamArtisOrani = ikinci6AyOran + 2;
  const yeniUcret = mevcutUcret * (1 + toplamArtisOrani / 100);

  return (
    <div className="view-enter">
      {/* 1. İkinci 6 Aylık Saat Ücreti Hesaplayıcı */}
      <section className="p-card stagger-1">
        <div className="p-card-header">
          <h2 className="p-card-title">
            <span className="icon-tile-sm tone-indigo">
              <Calculator size={13} />
            </span>
            <span>İkinci 6 Aylık Saat Ücreti</span>
          </h2>
          <span className="p-card-meta">Temmuz–Aralık + %2</span>
        </div>

        {errorMsg && (
          <div className="notice-banner warning">
            <span>{errorMsg}</span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setErrorMsg(null)}>
              Kapat
            </button>
          </div>
        )}

        <div className="net-salary-hero">
          <div className="net-salary-label">Tahmini Yeni Saat Ücreti</div>
          <div className="net-salary-value">
            {mevcutUcret > 0 ? `${yeniUcret.toFixed(2).replace('.', ',')} TL` : '0,00 TL'}
          </div>
        </div>

        <div className="field-group" style={{ marginBottom: 10 }}>
          <label className="field-label" htmlFor="enf-su">
            Mevcut Saat Ücreti (TL)
          </label>
          <input
            id="enf-su"
            type="number"
            step="0.01"
            className="input-control num"
            placeholder="Örn: 150.00"
            value={saatUcreti}
            onChange={(e) => setSaatUcreti(e.target.value)}
          />
        </div>

        <button type="button" className="btn btn-primary btn-full" onClick={handleHesapla}>
          <Calculator size={14} />
          <span>Detaylı Sonucu Aç</span>
        </button>

        <div className="ledger-table" style={{ marginTop: 10 }}>
          <div className="ledger-row">
            <span className="ledger-label">Temmuz–Aralık Birleşik</span>
            <span className="ledger-val">%{ikinci6AyOran.toFixed(2).replace('.', ',')}</span>
          </div>
          <div className="ledger-row">
            <span className="ledger-label">Ek Refah Payı</span>
            <span className="ledger-val pos">+%2,00</span>
          </div>
          <div className="ledger-row">
            <span className="ledger-label">Toplam Artış Oranı</span>
            <span className="ledger-val">%{toplamArtisOrani.toFixed(2).replace('.', ',')}</span>
          </div>
        </div>
      </section>

      {/* 2. TÜFE Tablosu */}
      <section className="p-card stagger-2">
        <div className="p-card-header">
          <h2 className="p-card-title">
            <span className="icon-tile-sm tone-amber">
              <TrendingUp size={13} />
            </span>
            <span>Enflasyon Takibi (TÜFE)</span>
          </h2>
          <span className="p-card-meta">Dönem: {seneEtiket}</span>
        </div>

        <div className="output-grid" style={{ marginBottom: 10 }}>
          <div className="output-box">
            <div className="output-label">Ocak – Haziran Bileşik TÜFE</div>
            <div className="output-val pos">%{ilk6AyOran.toFixed(2).replace('.', ',')}</div>
          </div>
          <div className="output-box">
            <div className="output-label">Temmuz – Aralık Bileşik TÜFE</div>
            <div className="output-val pos">%{ikinci6AyOran.toFixed(2).replace('.', ',')}</div>
          </div>
        </div>

        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Ay</th>
                <th className="text-right">Aylık TÜFE (%)</th>
                <th className="text-right">Birikimli (%)</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const barPct =
                  r.aylikNum > 0 ? Math.min(100, Math.round((r.aylikNum / maxAylik) * 100)) : 0;
                return (
                  <tr key={r.ay}>
                    <td style={{ fontWeight: 700 }}>{r.ay}</td>
                    <td className="text-right num">
                      {r.aylikNum > 0 && (
                        <span className="tufe-bar-track">
                          <span className="tufe-bar-fill" style={{ width: `${barPct}%` }} />
                        </span>
                      )}
                      {r.aylikGosterim}
                    </td>
                    <td
                      className="text-right num"
                      style={{ fontWeight: 700, color: 'var(--success-text)' }}>
                      {r.birikimliGosterim}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {sonucModalOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSonucModalOpen(false);
          }}>
          <div className="modal-card">
            <div className="modal-header">
              <h3 className="modal-title">İkinci 6 Aylık Saat Ücreti Sonucu</h3>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ minHeight: 30, padding: '4px 8px' }}
                aria-label="Kapat"
                onClick={() => setSonucModalOpen(false)}>
                <X size={14} />
              </button>
            </div>
            <div className="ledger-table">
              <div className="ledger-row">
                <span className="ledger-label">Temmuz - Aralık Birleşik Enflasyon</span>
                <span className="ledger-val">%{ikinci6AyOran.toFixed(2).replace('.', ',')}</span>
              </div>
              <div className="ledger-row">
                <span className="ledger-label">Hesaplamaya Eklenen Pay</span>
                <span className="ledger-val pos">+2,00</span>
              </div>
              <div className="ledger-row">
                <span className="ledger-label">Toplam Artış Oranı</span>
                <span className="ledger-val">%{toplamArtisOrani.toFixed(2).replace('.', ',')}</span>
              </div>
              <div className="ledger-row">
                <span className="ledger-label" style={{ fontWeight: 700 }}>
                  Yeni Saat Ücreti
                </span>
                <span className="ledger-val" style={{ fontSize: 18, color: 'var(--success-text)' }}>
                  {yeniUcret.toFixed(2).replace('.', ',')} TL
                </span>
              </div>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-primary btn-full"
                onClick={() => setSonucModalOpen(false)}>
                Tamam
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
