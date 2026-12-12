import { useState, useEffect, useCallback } from 'react';
import {
  Shield,
  LogOut,
  RefreshCw,
  Calculator,
  Trash2,
  Plus,
  Lock,
  MessageSquare,
  CalendarDays,
  Bell,
} from 'lucide-react';
import {
  AY_VERILERI,
  ENF_AYLAR,
  SOSYAL_TANIMLAR,
  DAMGA_VERGISI_ORANI,
  kumulatifVergiHesapla,
  sayiParse,
  type AppSettingsData,
  type ResmiTatilItem,
} from '@/lib/bordro';
import {
  ADMIN_OTURUM_KEY,
  loginAdmin,
  saveLiveSettings,
  fetchAdminUsers,
  fetchPublicMessages,
  deletePublicMessage,
  fetchAdminPrivateMessages,
  deletePrivateAdminMessage,
  type AdminUserItem,
  type AppMessageItem,
} from '@/lib/firebase';

interface AdminScreenProps {
  aktifVeri: AppSettingsData;
  onSettingsUpdated: (data: AppSettingsData, savedAt: string) => void;
}

type AdminTab =
  | 'duyuru'
  | 'sosyal'
  | 'enf'
  | 'formul'
  | 'mesaj'
  | 'tatil'
  | 'popbildirim'
  | 'kullanici';

const MAX_FIRESTORE_GORSEL_KARAKTER = 700000;
const TATIL_YILLAR = ['2025', '2026', '2027', '2028'];

export function AdminScreen({ aktifVeri, onSettingsUpdated }: AdminScreenProps) {
  const [loggedIn, setLoggedIn] = useState(
    () => sessionStorage.getItem(ADMIN_OTURUM_KEY) === '1',
  );
  const [kadi, setKadi] = useState('');
  const [sifre, setSifre] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const [tab, setTab] = useState<AdminTab>('duyuru');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{
    type: 'success' | 'warning' | 'error';
    message: string;
  } | null>(null);

  // Duyuru state
  const [duyuru1, setDuyuru1] = useState('');
  const [duyuru2, setDuyuru2] = useState('');
  const [duyuru3, setDuyuru3] = useState('');
  const [duyuruFoto, setDuyuruFoto] = useState('');
  const [gorselBilgi, setGorselBilgi] = useState('');

  // Sosyal state
  const [yil1, setYil1] = useState('2026');
  const [yil2, setYil2] = useState('2027');
  const [sosyalMap, setSosyalMap] = useState<Record<string, { _yil1: string; _yil2: string }>>({});

  // Enflasyon state
  const [enfSene, setEnfSene] = useState('2026');
  const [enfMap, setEnfMap] = useState<Record<number, string>>({});

  // Formül state
  const [asgariUcret, setAsgariUcret] = useState('');
  const [geceSaat, setGeceSaat] = useState('');
  const [o1, setO1] = useState('15');
  const [s1, setS1] = useState('190000');
  const [o2, setO2] = useState('20');
  const [s2, setS2] = useState('400000');
  const [o3, setO3] = useState('27');
  const [s3, setS3] = useState('1500000');
  const [o4, setO4] = useState('35');
  const [istisnalar, setIstisnalar] = useState<Record<number, { gv: string; dv: string }>>({});

  // Mesajlar state
  const [privateMsgs, setPrivateMsgs] = useState<AppMessageItem[]>([]);
  const [publicMsgs, setPublicMsgs] = useState<AppMessageItem[]>([]);
  const [msgsLoading, setMsgsLoading] = useState(false);

  // Resmi Tatil state
  const [tatilYilFilter, setTatilYilFilter] = useState('2026');
  const [resmiTatillerMap, setResmiTatillerMap] = useState<Record<string, ResmiTatilItem>>({});
  const [yeniTatilTarih, setYeniTatilTarih] = useState('');
  const [yeniTatilSure, setYeniTatilSure] = useState<'tam' | 'yarim'>('tam');
  const [yeniTatilTur, setYeniTatilTur] = useState<'resmi' | 'dini'>('resmi');

  // Popup Bildirim state
  const [popAktif, setPopAktif] = useState('0');
  const [popBaslik, setPopBaslik] = useState('');
  const [popMetin, setPopMetin] = useState('');

  // Kullanıcılar state
  const [users, setUsers] = useState<AdminUserItem[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersNote, setUsersNote] = useState<string | undefined>();

  useEffect(() => {
    setDuyuru1(aktifVeri.duyuru1 || '');
    setDuyuru2(aktifVeri.duyuru2 || '');
    setDuyuru3(aktifVeri.duyuru3 || '');
    setDuyuruFoto(aktifVeri.duyuruFoto || '');

    setPopAktif(String(aktifVeri.popAktif || '0') === '1' ? '1' : '0');
    setPopBaslik(aktifVeri.popBaslik || '');
    setPopMetin(aktifVeri.popMetin || '');

    setResmiTatillerMap({ ...(aktifVeri.resmiTatiller || {}) });

    setYil1(aktifVeri.yil1 || '2026');
    setYil2(aktifVeri.yil2 || '2027');
    const sInit: Record<string, { _yil1: string; _yil2: string }> = {};
    SOSYAL_TANIMLAR.forEach((item) => {
      const k = aktifVeri.sosyal?.[item.id];
      sInit[item.id] = { _yil1: k?._yil1 || '', _yil2: k?._yil2 || '' };
    });
    setSosyalMap(sInit);

    setEnfSene(aktifVeri.enflasyonSene || aktifVeri.yil1 || '2026');
    const eInit: Record<number, string> = {};
    ENF_AYLAR.forEach((_, idx) => {
      eInit[idx] = aktifVeri.enflasyon?.[idx] ?? '';
    });
    setEnfMap(eInit);

    const f = aktifVeri.formuller || {};
    setAsgariUcret(f.asgariUcret !== undefined ? String(f.asgariUcret) : '');
    setGeceSaat(f.geceCalismaSaatUcreti !== undefined ? String(f.geceCalismaSaatUcreti) : '');
    setO1(String(f.gelirVergisiOranlari?.d1 ?? 15));
    setO2(String(f.gelirVergisiOranlari?.d2 ?? 20));
    setO3(String(f.gelirVergisiOranlari?.d3 ?? 27));
    setO4(String(f.gelirVergisiOranlari?.d4 ?? 35));
    setS1(String(f.gelirVergisiSinirlari?.s1 ?? 190000));
    setS2(String(f.gelirVergisiSinirlari?.s2 ?? 400000));
    setS3(String(f.gelirVergisiSinirlari?.s3 ?? 1500000));

    const istInit: Record<number, { gv: string; dv: string }> = {};
    for (let m = 0; m < 12; m++) {
      const kayit = f.aylikIstisnalar?.[String(m)];
      istInit[m] = {
        gv: String(kayit?.gelirVergisiIstisnasi ?? AY_VERILERI[m + 1].gv),
        dv: String(kayit?.damgaVergisiIstisnasi ?? AY_VERILERI[m + 1].dv),
      };
    }
    setIstisnalar(istInit);
  }, [aktifVeri]);

  const loadUsers = useCallback(async () => {
    setUsersLoading(true);
    const res = await fetchAdminUsers();
    setUsers(res.users);
    setUsersNote(res.note);
    setUsersLoading(false);
  }, []);

  const loadMessages = useCallback(async () => {
    setMsgsLoading(true);
    try {
      const [priv, pub] = await Promise.all([
        fetchAdminPrivateMessages(),
        fetchPublicMessages(),
      ]);
      setPrivateMsgs(priv);
      setPublicMsgs(pub);
    } catch (err) {
      setNotice({
        type: 'error',
        message: `Mesajlar okunamadı: ${err instanceof Error ? err.message : 'Hata'}`,
      });
    } finally {
      setMsgsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!loggedIn) return;
    if (tab === 'kullanici') {
      loadUsers();
    } else if (tab === 'mesaj') {
      loadMessages();
    }
  }, [loggedIn, tab, loadUsers, loadMessages]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError(null);
    try {
      const ok = await loginAdmin(kadi, sifre);
      if (ok) {
        setLoggedIn(true);
      } else {
        setLoginError('Kullanıcı adı veya şifre hatalı.');
      }
    } catch (err) {
      setLoginError(
        `Giriş doğrulanamadı (${err instanceof Error ? err.message : 'bağlantı hatası'}).`,
      );
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem(ADMIN_OTURUM_KEY);
    setLoggedIn(false);
    setSifre('');
  };

  const handleFileCompress = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setNotice({ type: 'warning', message: 'Lütfen geçerli bir görsel dosyası seçin.' });
      return;
    }
    setGorselBilgi('Görsel sıkıştırılıyor...');
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let maxW = 960;
        let quality = 0.78;
        for (let attempt = 0; attempt < 6; attempt++) {
          let w = img.width || maxW;
          let h = img.height || Math.round((w * 9) / 16);
          if (w > maxW) {
            h = Math.round((h * maxW) / w);
            w = maxW;
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);
          }
          const out = canvas.toDataURL('image/jpeg', quality);
          if (out.length <= MAX_FIRESTORE_GORSEL_KARAKTER) {
            const kb = Math.round((out.length * 0.75) / 1024);
            setDuyuruFoto(out);
            setGorselBilgi(`Sıkıştırıldı: ${w}x${h}px (~${kb} KB, JPEG)`);
            return;
          }
          if (quality > 0.45) {
            quality = Number((quality - 0.12).toFixed(2));
          } else {
            maxW = Math.max(540, Math.round(maxW * 0.78));
            quality = 0.65;
          }
        }
        setGorselBilgi('');
        setNotice({ type: 'error', message: 'Görsel boyutu çok büyük; daha küçük bir görsel seçin.' });
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const handleIstisnaAsgariHesapla = () => {
    const brut = sayiParse(asgariUcret);
    if (Number.isNaN(brut) || brut <= 0) {
      setNotice({ type: 'warning', message: 'Önce geçerli bir Brüt Asgari Ücret girin.' });
      return;
    }
    const r1 = (sayiParse(o1) || 15) / 100;
    const r2 = (sayiParse(o2) || 20) / 100;
    const r3 = (sayiParse(o3) || 27) / 100;
    const r4 = (sayiParse(o4) || 35) / 100;
    const l1 = Math.max(0, sayiParse(s1) || 190000);
    const l2 = Math.max(l1, sayiParse(s2) || 400000);
    const l3 = Math.max(l2, sayiParse(s3) || 1500000);

    const dilimler = [
      { limit: l1, oran: r1, etiket: `%${r1 * 100}` },
      { limit: l2, oran: r2, etiket: `%${r2 * 100}` },
      { limit: l3, oran: r3, etiket: `%${r3 * 100}` },
      { limit: Infinity, oran: r4, etiket: `%${r4 * 100}` },
    ];

    const aylikMatrah = brut * 0.85;
    const dvIstisna = Number((brut * DAMGA_VERGISI_ORANI).toFixed(2));
    let kumulatif = 0;
    const nextIst: Record<number, { gv: string; dv: string }> = {};

    for (let m = 0; m < 12; m++) {
      const sonuc = kumulatifVergiHesapla(kumulatif, aylikMatrah, dilimler);
      kumulatif = sonuc.yeniMatrah;
      nextIst[m] = {
        gv: String(Number(sonuc.vergi.toFixed(2))),
        dv: String(dvIstisna),
      };
    }
    setIstisnalar(nextIst);
    setNotice({ type: 'success', message: '12 aylık GVİ ve DVİ istisnaları hesaplandı.' });
  };

  const handleAddTatil = () => {
    if (!yeniTatilTarih) {
      setNotice({ type: 'warning', message: 'Lütfen resmi veya dini tatil tarihi seçin.' });
      return;
    }
    setResmiTatillerMap((prev) => ({
      ...prev,
      [yeniTatilTarih]: { sure: yeniTatilSure, tur: yeniTatilTur },
    }));
    const yilPart = yeniTatilTarih.slice(0, 4);
    if (TATIL_YILLAR.includes(yilPart)) {
      setTatilYilFilter(yilPart);
    }
    setYeniTatilTarih('');
    setNotice({
      type: 'success',
      message: `${yeniTatilTarih} listeye eklendi. Kaydetmeyi unutmayın.`,
    });
  };

  const handleDeleteTatil = (tarihKey: string) => {
    setResmiTatillerMap((prev) => {
      const copy = { ...prev };
      delete copy[tarihKey];
      return copy;
    });
  };

  const handleDeletePrivateMsg = async (id: string) => {
    try {
      await deletePrivateAdminMessage(id);
      setPrivateMsgs((prev) => prev.filter((m) => m.id !== id));
      setNotice({ type: 'success', message: 'Özel mesaj silindi.' });
    } catch (err) {
      setNotice({
        type: 'error',
        message: `Mesaj silinemedi: ${err instanceof Error ? err.message : 'Hata'}`,
      });
    }
  };

  const handleDeletePublicMsg = async (id: string) => {
    try {
      await deletePublicMessage(id);
      setPublicMsgs((prev) => prev.filter((m) => m.id !== id));
      setNotice({ type: 'success', message: 'Genel mesaj silindi.' });
    } catch (err) {
      setNotice({
        type: 'error',
        message: `Mesaj silinemedi: ${err instanceof Error ? err.message : 'Hata'}`,
      });
    }
  };

  const handleSaveSection = async (bolum: AdminTab) => {
    setSaving(true);
    setNotice(null);
    try {
      const guncel: AppSettingsData = {
        ...aktifVeri,
        sosyal: { ...(aktifVeri.sosyal || {}) },
        enflasyon: { ...(aktifVeri.enflasyon || {}) },
        formuller: { ...(aktifVeri.formuller || {}) },
        resmiTatiller: { ...(aktifVeri.resmiTatiller || {}) },
      };

      if (bolum === 'duyuru') {
        guncel.duyuru1 = duyuru1;
        guncel.duyuru2 = duyuru2;
        guncel.duyuru3 = duyuru3;
        guncel.duyuruFoto = duyuruFoto;
      } else if (bolum === 'popbildirim') {
        guncel.popAktif = popAktif;
        guncel.popBaslik = popBaslik.trim();
        guncel.popMetin = popMetin.trim();
      } else if (bolum === 'tatil') {
        guncel.resmiTatiller = { ...resmiTatillerMap };
      } else if (bolum === 'sosyal') {
        guncel.yil1 = yil1.trim() || '2026';
        guncel.yil2 = yil2.trim() || '2027';
        SOSYAL_TANIMLAR.forEach((item) => {
          guncel.sosyal![item.id] = {
            ...(guncel.sosyal![item.id] || {}),
            _yil1: sosyalMap[item.id]?._yil1?.trim() || '',
            _yil2: sosyalMap[item.id]?._yil2?.trim() || '',
          };
        });
      } else if (bolum === 'enf') {
        guncel.enflasyonSene = enfSene.trim();
        ENF_AYLAR.forEach((_, idx) => {
          guncel.enflasyon![idx] = (enfMap[idx] || '').trim();
        });
      } else if (bolum === 'formul') {
        guncel.formuller!.asgariUcret = asgariUcret;
        guncel.formuller!.geceCalismaSaatUcreti = geceSaat;
        guncel.formuller!.gelirVergisiOranlari = {
          d1: sayiParse(o1) || 15,
          d2: sayiParse(o2) || 20,
          d3: sayiParse(o3) || 27,
          d4: sayiParse(o4) || 35,
        };
        guncel.formuller!.gelirVergisiSinirlari = {
          s1: sayiParse(s1) || 190000,
          s2: sayiParse(s2) || 400000,
          s3: sayiParse(s3) || 1500000,
        };
        const mapIst: Record<string, { gelirVergisiIstisnasi: number; damgaVergisiIstisnasi: number }> = {};
        for (let m = 0; m < 12; m++) {
          const gvParsed = sayiParse(istisnalar[m]?.gv);
          const dvParsed = sayiParse(istisnalar[m]?.dv);
          mapIst[String(m)] = {
            gelirVergisiIstisnasi: !Number.isNaN(gvParsed) ? gvParsed : AY_VERILERI[m + 1].gv,
            damgaVergisiIstisnasi: !Number.isNaN(dvParsed) ? dvParsed : AY_VERILERI[m + 1].dv,
          };
        }
        guncel.formuller!.aylikIstisnalar = mapIst;
      }

      const savedAt = await saveLiveSettings(guncel);
      onSettingsUpdated(guncel, savedAt);
      setNotice({ type: 'success', message: `Değişiklikler kaydedildi (${savedAt}).` });
    } catch (err) {
      setNotice({
        type: 'error',
        message: `Kaydedilemedi: ${err instanceof Error ? err.message : 'Hata'}`,
      });
    } finally {
      setSaving(false);
    }
  };

  if (!loggedIn) {
    return (
      <div className="view-enter">
        <section className="p-card stagger-1" style={{ width: '100%', maxWidth: 440, margin: '0 auto' }}>
          <div className="p-card-header">
            <h2 className="p-card-title">Yönetim Paneli Girişi</h2>
            <Shield size={18} color="var(--primary-text)" />
          </div>

          {loginError && (
            <div className="notice-banner error">
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleAdminLogin} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="field-group">
              <label className="field-label" htmlFor="adm-kadi">
                Kullanıcı Adı
              </label>
              <input
                id="adm-kadi"
                type="text"
                required
                className="input-control"
                value={kadi}
                onChange={(e) => setKadi(e.target.value)}
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="adm-sifre">
                Şifre
              </label>
              <input
                id="adm-sifre"
                type="password"
                required
                className="input-control"
                value={sifre}
                onChange={(e) => setSifre(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-primary btn-full" disabled={loginLoading}>
              {loginLoading ? 'Doğrulanıyor...' : 'Yönetim Paneline Giriş'}
            </button>
          </form>
        </section>
      </div>
    );
  }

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

      <section className="p-card stagger-1">
        <div className="p-card-header" style={{ flexWrap: 'wrap' }}>
          <h2 className="p-card-title">Yönetim Paneli</h2>
          <button type="button" className="btn btn-danger btn-sm" onClick={handleLogout}>
            <LogOut size={13} />
            <span>Çıkış</span>
          </button>
        </div>

        <div className="segmented-bar" style={{ width: '100%', flexWrap: 'wrap', marginBottom: 14 }}>
          {(
            [
              { id: 'duyuru', label: 'Duyuru' },
              { id: 'sosyal', label: 'Sosyal Hak' },
              { id: 'enf', label: 'Enflasyon' },
              { id: 'formul', label: 'Formül' },
              { id: 'mesaj', label: 'Mesajlar' },
              { id: 'tatil', label: 'Resmi Tatil' },
              { id: 'popbildirim', label: 'Popup Bildirim' },
              { id: 'kullanici', label: 'Kullanıcılar' },
            ] as { id: AdminTab; label: string }[]
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              className={`segmented-btn ${tab === t.id ? 'active' : ''}`}
              style={{ flex: '1 1 auto' }}
              onClick={() => setTab(t.id)}>
              {t.label}
            </button>
          ))}
        </div>

        <div>
          {tab === 'duyuru' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="field-group">
                <label className="field-label">Duyuru 1</label>
                <input
                  type="text"
                  className="input-control"
                  value={duyuru1}
                  onChange={(e) => setDuyuru1(e.target.value)}
                />
              </div>
              <div className="field-group">
                <label className="field-label">Duyuru 2</label>
                <input
                  type="text"
                  className="input-control"
                  value={duyuru2}
                  onChange={(e) => setDuyuru2(e.target.value)}
                />
              </div>
              <div className="field-group">
                <label className="field-label">Duyuru 3</label>
                <input
                  type="text"
                  className="input-control"
                  value={duyuru3}
                  onChange={(e) => setDuyuru3(e.target.value)}
                />
              </div>
              <div className="fields-grid-2">
                <div className="field-group">
                  <label className="field-label">Görsel Yükle (Otomatik Sıkıştırma)</label>
                  <input
                    type="file"
                    accept="image/*"
                    className="input-control"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFileCompress(f);
                    }}
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">veya Görsel URL</label>
                  <input
                    type="text"
                    className="input-control"
                    placeholder="https://..."
                    value={duyuruFoto}
                    onChange={(e) => setDuyuruFoto(e.target.value)}
                  />
                </div>
              </div>
              {gorselBilgi && (
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{gorselBilgi}</div>
              )}
              {duyuruFoto && (
                <img
                  src={duyuruFoto}
                  alt="Duyuru Önizleme"
                  style={{
                    maxHeight: 150,
                    objectFit: 'cover',
                    borderRadius: 10,
                    border: '1px solid var(--border-hairline)',
                  }}
                />
              )}
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => handleSaveSection('duyuru')}
                disabled={saving}>
                {saving ? 'Kaydediliyor...' : 'Duyuruları Kaydet'}
              </button>
            </div>
          )}

          {tab === 'sosyal' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                <div className="fields-grid-2" style={{ flex: 1, maxWidth: 320 }}>
                  <div className="field-group">
                    <label className="field-label">1. Dönem Yılı</label>
                    <input
                      type="text"
                      className="input-control"
                      value={yil1}
                      onChange={(e) => setYil1(e.target.value)}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">2. Dönem Yılı</label>
                    <input
                      type="text"
                      className="input-control"
                      value={yil2}
                      onChange={(e) => setYil2(e.target.value)}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => handleSaveSection('sosyal')}
                  disabled={saving}>
                  {saving ? 'Kaydediliyor...' : 'Sosyal Hakları Kaydet'}
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                {SOSYAL_TANIMLAR.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'minmax(0, 1.3fr) 1fr 1fr',
                      gap: 6,
                      alignItems: 'center',
                      padding: '6px 8px',
                      borderRadius: 10,
                      backgroundColor: 'var(--bg-subtle)',
                      border: '1px solid var(--border-hairline)',
                    }}>
                    <span
                      style={{
                        fontSize: 11.5,
                        fontWeight: 600,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                      title={item.adi}>
                      {item.adi}
                    </span>
                    <input
                      type="text"
                      aria-label={`${item.adi} ${yil1}`}
                      placeholder={yil1}
                      className="input-control num"
                      value={sosyalMap[item.id]?._yil1 || ''}
                      onChange={(e) =>
                        setSosyalMap((prev) => ({
                          ...prev,
                          [item.id]: {
                            ...(prev[item.id] || { _yil1: '', _yil2: '' }),
                            _yil1: e.target.value,
                          },
                        }))
                      }
                    />
                    <input
                      type="text"
                      aria-label={`${item.adi} ${yil2}`}
                      placeholder={yil2}
                      className="input-control num"
                      value={sosyalMap[item.id]?._yil2 || ''}
                      onChange={(e) =>
                        setSosyalMap((prev) => ({
                          ...prev,
                          [item.id]: {
                            ...(prev[item.id] || { _yil1: '', _yil2: '' }),
                            _yil2: e.target.value,
                          },
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'enf' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10 }}>
                <div className="field-group" style={{ maxWidth: 200 }}>
                  <label className="field-label">Sene / Yıl</label>
                  <input
                    type="text"
                    className="input-control"
                    value={enfSene}
                    onChange={(e) => setEnfSene(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => handleSaveSection('enf')}
                  disabled={saving}>
                  {saving ? 'Kaydediliyor...' : 'Enflasyon Tablosunu Kaydet'}
                </button>
              </div>

              <div className="fields-grid-4">
                {ENF_AYLAR.map((ayAd, idx) => (
                  <div key={ayAd} className="field-group">
                    <label className="field-label">{ayAd} (%)</label>
                    <input
                      type="text"
                      className="input-control num"
                      value={enfMap[idx] ?? ''}
                      onChange={(e) => setEnfMap((prev) => ({ ...prev, [idx]: e.target.value }))}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'formul' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="fields-grid-2">
                <div className="field-group">
                  <label className="field-label">Asgari Ücret (Brüt)</label>
                  <input
                    type="number"
                    step="0.01"
                    className="input-control num"
                    value={asgariUcret}
                    onChange={(e) => setAsgariUcret(e.target.value)}
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Gece Saat Ücreti (TL)</label>
                  <input
                    type="number"
                    step="0.01"
                    className="input-control num"
                    value={geceSaat}
                    onChange={(e) => setGeceSaat(e.target.value)}
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">1. Dilim % / Sınırı</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '60px 1fr', gap: 5 }}>
                    <input
                      type="number"
                      step="0.1"
                      className="input-control num"
                      value={o1}
                      onChange={(e) => setO1(e.target.value)}
                    />
                    <input
                      type="number"
                      className="input-control num"
                      value={s1}
                      onChange={(e) => setS1(e.target.value)}
                    />
                  </div>
                </div>
                <div className="field-group">
                  <label className="field-label">2. Dilim % / Sınırı</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '60px 1fr', gap: 5 }}>
                    <input
                      type="number"
                      step="0.1"
                      className="input-control num"
                      value={o2}
                      onChange={(e) => setO2(e.target.value)}
                    />
                    <input
                      type="number"
                      className="input-control num"
                      value={s2}
                      onChange={(e) => setS2(e.target.value)}
                    />
                  </div>
                </div>
                <div className="field-group">
                  <label className="field-label">3. Dilim % / Sınırı</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '60px 1fr', gap: 5 }}>
                    <input
                      type="number"
                      step="0.1"
                      className="input-control num"
                      value={o3}
                      onChange={(e) => setO3(e.target.value)}
                    />
                    <input
                      type="number"
                      className="input-control num"
                      value={s3}
                      onChange={(e) => setS3(e.target.value)}
                    />
                  </div>
                </div>
                <div className="field-group">
                  <label className="field-label">4. Dilim %</label>
                  <input
                    type="number"
                    step="0.1"
                    className="input-control num"
                    value={o4}
                    onChange={(e) => setO4(e.target.value)}
                  />
                </div>
              </div>

              <div className="fields-grid-2">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleIstisnaAsgariHesapla}>
                  <Calculator size={13} />
                  <span>Asgariden Hesapla</span>
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => handleSaveSection('formul')}
                  disabled={saving}>
                  {saving ? 'Kaydediliyor...' : 'Formülleri Kaydet'}
                </button>
              </div>

              <div
                style={{
                  paddingTop: 8,
                  borderTop: '1px solid var(--border-hairline)',
                }}>
                <div style={{ fontSize: 11.5, fontWeight: 700, marginBottom: 6 }}>
                  Aylık GVİ ve DVİ İstisnaları (TL)
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {Array.from({ length: 12 }, (_, m) => (
                    <div
                      key={m}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '68px 1fr 1fr',
                        gap: 6,
                        alignItems: 'center',
                        padding: '5px 8px',
                        borderRadius: 9,
                        backgroundColor: 'var(--bg-subtle)',
                        border: '1px solid var(--border-hairline)',
                      }}>
                      <span style={{ fontSize: 11.5, fontWeight: 700 }}>{AY_VERILERI[m + 1].ad}</span>
                      <input
                        type="number"
                        step="0.01"
                        aria-label={`${AY_VERILERI[m + 1].ad} GVİ`}
                        className="input-control num"
                        value={istisnalar[m]?.gv ?? ''}
                        onChange={(e) =>
                          setIstisnalar((prev) => ({
                            ...prev,
                            [m]: { ...(prev[m] || { gv: '', dv: '' }), gv: e.target.value },
                          }))
                        }
                      />
                      <input
                        type="number"
                        step="0.01"
                        aria-label={`${AY_VERILERI[m + 1].ad} DVİ`}
                        className="input-control num"
                        value={istisnalar[m]?.dv ?? ''}
                        onChange={(e) =>
                          setIstisnalar((prev) => ({
                            ...prev,
                            [m]: { ...(prev[m] || { gv: '', dv: '' }), dv: e.target.value },
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'mesaj' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  flexWrap: 'wrap',
                }}>
                <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-secondary)' }}>
                  Özel mesajlar sadece bu panelde görüntülenir.
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={loadMessages}
                  disabled={msgsLoading}>
                  <RefreshCw size={13} />
                  <span>Yenile</span>
                </button>
              </div>

              {msgsLoading ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: 30 }}>
                  <div className="spinner" />
                </div>
              ) : (
                <>
                  {/* YÖNETİCİYE GELEN ÖZEL MESAJLAR */}
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: 13,
                        fontWeight: 800,
                        color: 'var(--primary-text)',
                        marginBottom: 8,
                      }}>
                      <Lock size={14} />
                      <span>Yöneticiye Gelen Özel Mesajlar ({privateMsgs.length})</span>
                    </div>

                    {privateMsgs.length === 0 ? (
                      <div
                        style={{
                          padding: 16,
                          borderRadius: 12,
                          backgroundColor: 'var(--bg-subtle)',
                          textAlign: 'center',
                          fontSize: 12.5,
                          color: 'var(--text-muted)',
                        }}>
                        Henüz yöneticiye gönderilen özel mesaj yok.
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {privateMsgs.map((m) => (
                          <div key={m.id} className="msg-card">
                            <div className="msg-card-head">
                              <div>
                                <div className="msg-card-author">{m.adSoyad}</div>
                                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                                  {m.email ? `${m.email} · ` : ''}
                                  {m.konu || 'Konu belirtilmedi'}
                                </div>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <span className="msg-card-date">
                                  {m.tarih && !Number.isNaN(Date.parse(m.tarih))
                                    ? new Date(m.tarih).toLocaleDateString('tr-TR')
                                    : '-'}
                                </span>
                                <button
                                  type="button"
                                  className="btn btn-danger btn-sm"
                                  aria-label="Özel mesajı sil"
                                  onClick={() => handleDeletePrivateMsg(m.id)}>
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            </div>
                            <div className="msg-card-body">{m.mesaj}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* GENEL MESAJ PANOSU */}
                  <div style={{ paddingTop: 10, borderTop: '1px solid var(--border-hairline)' }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: 13,
                        fontWeight: 800,
                        color: 'var(--text-primary)',
                        marginBottom: 8,
                      }}>
                      <MessageSquare size={14} />
                      <span>Genel Mesajlar ({publicMsgs.length})</span>
                    </div>

                    {publicMsgs.length === 0 ? (
                      <div
                        style={{
                          padding: 16,
                          borderRadius: 12,
                          backgroundColor: 'var(--bg-subtle)',
                          textAlign: 'center',
                          fontSize: 12.5,
                          color: 'var(--text-muted)',
                        }}>
                        Genel mesaj panosu boş.
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {publicMsgs.map((m) => (
                          <div key={m.id} className="msg-card">
                            <div className="msg-card-head">
                              <div>
                                <div className="msg-card-author">{m.adSoyad}</div>
                                {m.email && (
                                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                                    {m.email}
                                  </div>
                                )}
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                <span className="msg-card-date">
                                  {m.tarih && !Number.isNaN(Date.parse(m.tarih))
                                    ? new Date(m.tarih).toLocaleDateString('tr-TR')
                                    : '-'}
                                </span>
                                <button
                                  type="button"
                                  className="btn btn-danger btn-sm"
                                  aria-label="Genel mesajı sil"
                                  onClick={() => handleDeletePublicMsg(m.id)}>
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            </div>
                            <div className="msg-card-body">{m.mesaj}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {tab === 'tatil' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  flexWrap: 'wrap',
                }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700 }}>
                  <CalendarDays size={15} color="var(--primary-text)" />
                  <span>Resmi &amp; Dini Tatil Günleri</span>
                </div>
                <div className="segmented-bar">
                  {TATIL_YILLAR.map((y) => (
                    <button
                      key={y}
                      type="button"
                      className={`segmented-btn ${tatilYilFilter === y ? 'active' : ''}`}
                      onClick={() => setTatilYilFilter(y)}>
                      {y}
                    </button>
                  ))}
                </div>
              </div>

              <div
                style={{
                  padding: 11,
                  borderRadius: 14,
                  backgroundColor: 'var(--bg-subtle)',
                  border: '1px solid var(--border-hairline)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 9,
                }}>
                <div className="fields-grid-2">
                  <div className="field-group">
                    <label className="field-label" htmlFor="tatil-tarih">
                      Tatil Tarihi
                    </label>
                    <input
                      id="tatil-tarih"
                      type="date"
                      className="input-control num"
                      value={yeniTatilTarih}
                      onChange={(e) => setYeniTatilTarih(e.target.value)}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label" htmlFor="tatil-tur">
                      Tatil Türü
                    </label>
                    <select
                      id="tatil-tur"
                      className="select-control"
                      value={yeniTatilTur}
                      onChange={(e) => setYeniTatilTur(e.target.value as 'resmi' | 'dini')}>
                      <option value="resmi">Resmi Tatil (UBGT %100)</option>
                      <option value="dini">Dini Bayram (%150)</option>
                    </select>
                  </div>
                </div>

                <div className="fields-grid-2" style={{ alignItems: 'end' }}>
                  <div className="field-group">
                    <label className="field-label" htmlFor="tatil-sure">
                      Gün Süresi
                    </label>
                    <select
                      id="tatil-sure"
                      className="select-control"
                      value={yeniTatilSure}
                      onChange={(e) => setYeniTatilSure(e.target.value as 'tam' | 'yarim')}>
                      <option value="tam">Tam Gün (7,5 Sa)</option>
                      <option value="yarim">Yarım Gün / Arefe (3 Sa)</option>
                    </select>
                  </div>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={handleAddTatil}>
                    <Plus size={14} />
                    <span>Gün Ekle</span>
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                {Object.entries(resmiTatillerMap)
                  .filter(([tarih]) => tarih.startsWith(tatilYilFilter))
                  .sort(([a], [b]) => a.localeCompare(b))
                  .map(([tarih, info]) => (
                    <div
                      key={tarih}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        padding: '8px 10px',
                        borderRadius: 12,
                        backgroundColor: 'var(--bg-subtle)',
                        border: '1px solid var(--border-hairline)',
                      }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span className="num" style={{ fontSize: 12.5, fontWeight: 800 }}>
                          {tarih.split('-').reverse().join('.')}
                        </span>
                        <span className={`tatil-chip ${info.tur}`}>
                          {info.tur === 'dini' ? 'Dini Bayram' : 'Resmi Tatil'} ·{' '}
                          {info.sure === 'yarim' ? 'Yarım Gün (3s)' : 'Tam Gün (7,5s)'}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        aria-label={`${tarih} sil`}
                        onClick={() => handleDeleteTatil(tarih)}>
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                {Object.keys(resmiTatillerMap).filter((t) => t.startsWith(tatilYilFilter)).length ===
                  0 && (
                  <div
                    style={{
                      padding: 20,
                      textAlign: 'center',
                      fontSize: 12.5,
                      color: 'var(--text-muted)',
                    }}>
                    {tatilYilFilter} yılı için ekli tatil bulunmuyor.
                  </div>
                )}
              </div>

              <button
                type="button"
                className="btn btn-primary"
                onClick={() => handleSaveSection('tatil')}
                disabled={saving}>
                {saving ? 'Kaydediliyor...' : 'Resmi Tatilleri Kaydet'}
              </button>
            </div>
          )}

          {tab === 'popbildirim' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700 }}>
                <Bell size={15} color="var(--primary-text)" />
                <span>Uygulama Açılış Popup Bildirimi</span>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="pop-aktif">
                  Bildirim Durumu
                </label>
                <select
                  id="pop-aktif"
                  className="select-control"
                  value={popAktif}
                  onChange={(e) => setPopAktif(e.target.value)}>
                  <option value="0">Pasif (Gösterme)</option>
                  <option value="1">Aktif (Kullanıcıya Göster)</option>
                </select>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="pop-baslik">
                  Popup Başlığı
                </label>
                <input
                  id="pop-baslik"
                  type="text"
                  className="input-control"
                  placeholder="Önemli Duyuru"
                  value={popBaslik}
                  onChange={(e) => setPopBaslik(e.target.value)}
                />
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="pop-metin">
                  Popup Mesajı
                </label>
                <textarea
                  id="pop-metin"
                  className="textarea-control"
                  placeholder="Kullanıcılara gösterilecek bildirim metnini yazın..."
                  value={popMetin}
                  onChange={(e) => setPopMetin(e.target.value)}
                />
              </div>

              <button
                type="button"
                className="btn btn-primary"
                onClick={() => handleSaveSection('popbildirim')}
                disabled={saving}>
                {saving ? 'Kaydediliyor...' : 'Popup Bildirimi Kaydet'}
              </button>
            </div>
          )}

          {tab === 'kullanici' && (
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 12,
                }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' }}>
                  {users.length} kayıtlı kullanıcı
                </span>
                <button type="button" className="btn btn-secondary btn-sm" onClick={loadUsers}>
                  <RefreshCw size={14} />
                  <span>Listeyi Yenile</span>
                </button>
              </div>

              {usersNote && (
                <div className="notice-banner warning">
                  <span>{usersNote}</span>
                </div>
              )}

              {usersLoading ? (
                <div style={{ display: 'flex', justifyContent: 'center', padding: 36 }}>
                  <div className="spinner" />
                </div>
              ) : users.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>
                  Kayıtlı kullanıcı bulunamadı.
                </div>
              ) : (
                <div className="data-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Ad Soyad</th>
                        <th>E-posta</th>
                        <th>Tarih</th>
                        <th>Kaynak</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((u) => (
                        <tr key={u.email}>
                          <td style={{ fontWeight: 600 }}>{u.adSoyad}</td>
                          <td>{u.email}</td>
                          <td className="num">{u.tarih}</td>
                          <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>{u.kaynak}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
