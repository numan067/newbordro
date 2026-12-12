import { useState, useMemo } from 'react';
import { Eye, Save, RotateCcw, Calculator, Receipt } from 'lucide-react';
import {
  hesapla,
  formatTL,
  f2,
  AY_ADLARI,
  AY_VERILERI,
  type AppSettingsData,
  type BordroInput,
} from '@/lib/bordro';
import { readStoredSession, saveUserBordroRecord } from '@/lib/firebase';
import { BordroSlipModal } from '@/components/BordroSlipModal';

export interface HesaplaFormState {
  saatUcreti: string;
  ay: number;
  calismaGunSaati: string;
  geceZammi: string;
  fm100: string;
  ulusal100: string;
  dini150: string;
  resmi200: string;
  yolUcreti: string;
  besKesintisi: string;
  vakifYuzde: string;
  vergiOrani: number;
}

interface HesaplaScreenProps {
  form: HesaplaFormState;
  setForm: React.Dispatch<React.SetStateAction<HesaplaFormState>>;
  aktifVeri: AppSettingsData;
  aktifYil: number;
  onReset: () => void;
}

const VERGI_ORANLARI = [
  { label: '%15', value: 0.15 },
  { label: '%20', value: 0.2 },
  { label: '%27', value: 0.27 },
  { label: '%35', value: 0.35 },
];

export function HesaplaScreen({
  form,
  setForm,
  aktifVeri,
  aktifYil,
  onReset,
}: HesaplaScreenProps) {
  const [slipOpen, setSlipOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{
    type: 'success' | 'warning' | 'error';
    message: string;
  } | null>(null);

  const input: BordroInput = useMemo(
    () => ({
      saatUcreti: parseFloat(form.saatUcreti) || 0,
      calismaGunSaati: parseFloat(form.calismaGunSaati) || 0,
      geceZammi: parseFloat(form.geceZammi) || 0,
      fm100: parseFloat(form.fm100) || 0,
      ulusal100: parseFloat(form.ulusal100) || 0,
      dini150: parseFloat(form.dini150) || 0,
      resmi200: parseFloat(form.resmi200) || 0,
      yolUcreti: parseFloat(form.yolUcreti) || 0,
      besKesintisi: parseFloat(form.besKesintisi) || 0,
      vakifYuzde: parseFloat(form.vakifYuzde) || 0,
      vergiOrani: form.vergiOrani,
      ay: form.ay,
    }),
    [form],
  );

  const sonuc = useMemo(() => hesapla(input, aktifVeri), [input, aktifVeri]);

  const updateField = <K extends keyof HesaplaFormState>(key: K, value: HesaplaFormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleAyChange = (newAy: number) => {
    setForm((prev) => ({
      ...prev,
      ay: newAy,
      calismaGunSaati: AY_VERILERI[newAy]
        ? String(AY_VERILERI[newAy].gun * 7.5)
        : prev.calismaGunSaati,
    }));
  };

  const handleSave = async () => {
    if (!form.saatUcreti || parseFloat(form.saatUcreti) <= 0) {
      setNotice({ type: 'warning', message: 'Lütfen geçerli bir saat ücreti giriniz.' });
      return;
    }
    const sessionUser = readStoredSession();
    if (!sessionUser) {
      setNotice({
        type: 'warning',
        message: 'Hesaplama geçmişi kullanıcıya özeldir. Kaydetmek için Vardiya sekmesinden giriş yapın.',
      });
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      const { cloudSaved } = await saveUserBordroRecord(sessionUser, {
        saat_ucreti: input.saatUcreti,
        ay: input.ay,
        calisma_gun_saati: input.calismaGunSaati,
        gece_zammi: input.geceZammi,
        fm_100: input.fm100,
        ulusal_100: input.ulusal100,
        dini_150: input.dini150,
        resmi_200: input.resmi200,
        yol_ucreti: input.yolUcreti,
        bes_kesintisi: input.besKesintisi,
        vakif_yuzde: input.vakifYuzde,
        vergi_orani: input.vergiOrani,
        brut_maas: sonuc.brut,
        net_maas: sonuc.net,
        ikramiye_net: sonuc.ikramiyeNet,
        sendika_kesintisi: sonuc.sendika,
        vergi_istisnasi: sonuc.vergiIstisnasi,
        vakif_net: sonuc.vakifNet,
        sgk_kesintisi: sonuc.sgk,
        issizlik_kesintisi: sonuc.issizlik,
        gv_kesintisi: sonuc.gv,
        dv_kesintisi: sonuc.dv,
      });
      setNotice({
        type: 'success',
        message: cloudSaved
          ? 'Hesaplama Vardiya Geçmişinize kaydedildi.'
          : 'Hesaplama cihazınızdaki kullanıcı geçmişine kaydedildi.',
      });
    } catch {
      setNotice({ type: 'error', message: 'Kaydetme sırasında bir sorun oluştu.' });
    } finally {
      setSaving(false);
    }
  };

  const totalBrut = sonuc.brut > 0 ? sonuc.brut : 1;
  const netPct = Math.max(0, Math.min(100, (sonuc.net / totalBrut) * 100));
  const legalPct = Math.max(
    0,
    Math.min(100 - netPct, (sonuc.yasalKesintiToplam / totalBrut) * 100),
  );
  const specialPct = Math.max(0, 100 - netPct - legalPct);

  return (
    <div className="view-enter">
      {notice && (
        <div className={`notice-banner ${notice.type}`}>
          <span>{notice.message}</span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setNotice(null)}>
            Kapat
          </button>
        </div>
      )}

      {/* 1. Parametreler Kartı */}
      <section className="p-card stagger-1">
        <div className="p-card-header">
          <h2 className="p-card-title">
            <span className="icon-tile-sm tone-indigo">
              <Calculator size={13} />
            </span>
            <span>Maaş Hesaplama</span>
          </h2>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onReset}>
            <RotateCcw size={12} />
            <span>Temizle</span>
          </button>
        </div>

        <div className="fields-grid-2">
          <div className="field-group">
            <label className="field-label" htmlFor="calc-month">
              Dönem (Ay)
            </label>
            <select
              id="calc-month"
              className="select-control"
              value={form.ay}
              onChange={(e) => handleAyChange(Number(e.target.value))}>
              {Object.entries(AY_ADLARI).map(([k, ad]) => (
                <option key={k} value={k}>
                  {ad}
                </option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="calc-tax">
              Vergi Dilimi
            </label>
            <select
              id="calc-tax"
              className="select-control"
              value={form.vergiOrani}
              onChange={(e) => updateField('vergiOrani', Number(e.target.value))}>
              {VERGI_ORANLARI.map((v) => (
                <option key={v.value} value={v.value}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="calc-su">
              Saat Ücreti (TL)
            </label>
            <input
              id="calc-su"
              type="number"
              step="0.01"
              min="0"
              className="input-control num"
              placeholder="0.00"
              value={form.saatUcreti}
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => updateField('saatUcreti', e.target.value)}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="calc-gs">
              Aylık Çalışma (Sa)
            </label>
            <input
              id="calc-gs"
              type="number"
              step="0.5"
              min="0"
              className="input-control num"
              placeholder="232.5"
              value={form.calismaGunSaati}
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => updateField('calismaGunSaati', e.target.value)}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="calc-gz">
              Gece Çalışma (Sa)
            </label>
            <input
              id="calc-gz"
              type="number"
              step="0.5"
              min="0"
              className="input-control num"
              placeholder="0"
              value={form.geceZammi}
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => updateField('geceZammi', e.target.value)}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="calc-fm">
              Fazla Mesai (%100)
            </label>
            <input
              id="calc-fm"
              type="number"
              step="0.5"
              min="0"
              className="input-control num"
              placeholder="0"
              value={form.fm100}
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => updateField('fm100', e.target.value)}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="calc-ub">
              Ulusal Bayram (%100)
            </label>
            <input
              id="calc-ub"
              type="number"
              step="0.5"
              min="0"
              className="input-control num"
              placeholder="0"
              value={form.ulusal100}
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => updateField('ulusal100', e.target.value)}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="calc-db">
              Dini Bayram (%150)
            </label>
            <input
              id="calc-db"
              type="number"
              step="0.5"
              min="0"
              className="input-control num"
              placeholder="0"
              value={form.dini150}
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => updateField('dini150', e.target.value)}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="calc-rt">
              Resmi Tatil FM (%200)
            </label>
            <input
              id="calc-rt"
              type="number"
              step="0.5"
              min="0"
              className="input-control num"
              placeholder="0"
              value={form.resmi200}
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => updateField('resmi200', e.target.value)}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="calc-yol">
              Yol Ücreti (Brüt)
            </label>
            <input
              id="calc-yol"
              type="number"
              step="0.01"
              min="0"
              className="input-control num"
              placeholder="0"
              value={form.yolUcreti}
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => updateField('yolUcreti', e.target.value)}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="calc-bes">
              Net BES Kesintisi (TL)
            </label>
            <input
              id="calc-bes"
              type="number"
              step="0.01"
              min="0"
              className="input-control num"
              placeholder="0"
              value={form.besKesintisi}
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => updateField('besKesintisi', e.target.value)}
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="calc-vakif">
              Vakıf Kesintisi (%)
            </label>
            <input
              id="calc-vakif"
              type="number"
              step="0.1"
              min="0"
              className="input-control num"
              placeholder="0"
              value={form.vakifYuzde}
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => updateField('vakifYuzde', e.target.value)}
            />
          </div>
        </div>
      </section>

      {/* 2. Sonuç Kartı */}
      <section className="p-card stagger-2">
        <div className="p-card-header">
          <h2 className="p-card-title">
            <span className="icon-tile-sm tone-emerald">
              <Receipt size={13} />
            </span>
            <span>Bordro Özeti</span>
          </h2>
          <span className="p-card-meta">
            {AY_ADLARI[form.ay]} {aktifYil}
          </span>
        </div>

        <div className="net-salary-hero">
          <div className="net-salary-label">
            Ödenecek Net Maaş · {AY_ADLARI[form.ay]} {aktifYil}
          </div>
          <div className="net-salary-value">{formatTL(sonuc.net)}</div>
        </div>

        {sonuc.brut > 0 && (
          <div style={{ marginBottom: 10 }}>
            <div className="ratio-bar" title="Net Maaş / Yasal Kesintiler / Özel Kesintiler">
              <div className="ratio-seg-net" style={{ width: `${netPct}%` }} />
              <div className="ratio-seg-legal" style={{ width: `${legalPct}%` }} />
              <div className="ratio-seg-special" style={{ width: `${specialPct}%` }} />
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 10.5,
                fontWeight: 700,
              }}>
              <span style={{ color: 'var(--success-text)' }}>Net %{Math.round(netPct)}</span>
              <span style={{ color: 'var(--warning-text)' }}>Yasal %{Math.round(legalPct)}</span>
              <span style={{ color: 'var(--danger-text)' }}>Özel %{Math.round(specialPct)}</span>
            </div>
          </div>
        )}

        <div className="output-grid">
          <div className="output-box">
            <div className="output-label">Brüt Maaş Toplamı</div>
            <div className="output-val">{formatTL(sonuc.brut)}</div>
          </div>
          <div className="output-box">
            <div className="output-label">30 Günlük İkramiye</div>
            <div className="output-val pos">{formatTL(sonuc.ikramiyeNet)}</div>
          </div>
          <div className="output-box">
            <div className="output-label">Vergi İstisnası</div>
            <div className="output-val pos">{f2(sonuc.vergiIstisnasi)} TL</div>
          </div>
          <div className="output-box">
            <div className="output-label">Sendika Kesintisi</div>
            <div className="output-val neg">-{f2(sonuc.sendika)} TL</div>
          </div>
        </div>

        <div className="ledger-table" style={{ marginBottom: 10 }}>
          <div className="ledger-row">
            <div>
              <div className="ledger-label">GVİ / DVİ İstisnası</div>
              <div className="ledger-sub">
                GVİ: {f2(sonuc.gvi)} · DVİ: {f2(sonuc.dvi)}
              </div>
            </div>
            <span className="ledger-val pos">{f2(sonuc.vergiIstisnasi)} TL</span>
          </div>
          <div className="ledger-row">
            <span className="ledger-label">Gece Birim Ücreti</span>
            <span className="ledger-val">{f2(sonuc.geceBirimUcret)} TL/sa</span>
          </div>
          <div className="ledger-row">
            <span className="ledger-label">Vakıf Net Tutar</span>
            <span className="ledger-val neg">-{f2(sonuc.vakifNet)} TL</span>
          </div>
          <div className="ledger-row">
            <span className="ledger-label">SGK (%14) + İşsizlik (%1)</span>
            <span className="ledger-val neg">-{f2(sonuc.sgk + sonuc.issizlik)} TL</span>
          </div>
          <div className="ledger-row">
            <span className="ledger-label">Gelir Vergisi + Damga</span>
            <span className="ledger-val neg">-{f2(sonuc.gv + sonuc.dv)} TL</span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          <button
            type="button"
            className="btn btn-primary btn-full"
            onClick={() => setSlipOpen(true)}>
            <Eye size={15} />
            <span>Bordro Pusulası Görüntüle ve Yazdır</span>
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-full"
            onClick={handleSave}
            disabled={saving}>
            <Save size={14} />
            <span>{saving ? 'Kaydediliyor...' : 'Hesaplamayı Geçmişe Kaydet'}</span>
          </button>
        </div>
      </section>

      <BordroSlipModal
        open={slipOpen}
        onClose={() => setSlipOpen(false)}
        input={input}
        sonuc={sonuc}
        yil={aktifYil}
      />
    </div>
  );
}
