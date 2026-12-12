import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Save,
  FileSpreadsheet,
  ArrowRightCircle,
  User,
  LogOut,
  BookOpen,
  ArrowLeft,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Calendar,
  List,
  History,
  RefreshCw,
  ArrowUpRight,
  CalendarCheck,
  X,
} from 'lucide-react';
import {
  AY_ADLARI,
  formatTL,
  gunSaatleriniHesapla,
  type AppSettingsData,
  type VardiyaSecim,
} from '@/lib/bordro';
import {
  readStoredSession,
  loginVardiyaUser,
  registerVardiyaUser,
  resetVardiyaPassword,
  changeVardiyaPassword,
  logoutVardiyaUser,
  deleteVardiyaAccount,
  vardiyaBelgeIdAdaylariAl,
  readLocalShiftDoc,
  writeLocalShiftDoc,
  loadShiftMonthFromCloud,
  saveShiftMonthToCloud,
  fetchUserBordroHistory,
  deleteUserBordroRecord,
  loadUserAnnualLeaveRecords,
  type VardiyaKullanici,
  type VardiyaGunKayit,
  type VardiyaAyBelgesi,
  type AnnualLeaveRecord,
} from '@/lib/firebase';
import type { BordroKayit } from '@/lib/supabase';

interface DayRowState {
  gun: number;
  isoTarih: string;
  tarihKisa: string;
  gunAdi: string;
  gunHaftaIdx: number;
  secim: VardiyaSecim;
  hamMesai: string;
  eksik: string;
  tamGun: boolean;
}

interface VardiyaScreenProps {
  aktifVeri: AppSettingsData;
  onTransferToSalary: (payload: {
    ay: number;
    saatUcreti: number;
    toplamCalisma: number;
    toplamGece: number;
    toplamMesai: number;
    ulusal100?: number;
    dini150?: number;
    resmi200?: number;
  }) => void;
  onLoadHistoryRecord: (record: BordroKayit) => void;
}

const GUN_ADLARI = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const TAKVIM_BASLIKLAR = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
const YILLAR = Array.from({ length: 13 }, (_, i) => 2025 + i);

const VARDIYA_KOD_KISA: Record<VardiyaSecim, string> = {
  v1: '1V',
  v2: '2V',
  v3: '3V',
  izin: 'İZN',
  tatil: 'HT',
  sendika: 'Sİ',
};

const VARDIYA_SECENEKLERI: { val: VardiyaSecim; label: string }[] = [
  { val: 'v1', label: '1.Vardiya' },
  { val: 'v2', label: '2.Vardiya' },
  { val: 'v3', label: '3.Vardiya' },
  { val: 'izin', label: 'İzin' },
  { val: 'tatil', label: 'H.tatili' },
  { val: 'sendika', label: 'Sendika' },
];

function buildDaysForMonth(
  yil: number,
  ay: number,
  haftaTatiliIdx: number,
  kayitliGunler: Record<string, VardiyaGunKayit> = {},
): DayRowState[] {
  const gunSayisi = new Date(yil, ay, 0).getDate();
  const ayPad = String(ay).padStart(2, '0');
  const rows: DayRowState[] = [];

  for (let g = 1; g <= gunSayisi; g++) {
    const tarih = new Date(yil, ay - 1, g);
    const gunHaftaIdx = tarih.getDay();
    const gunAdi = GUN_ADLARI[gunHaftaIdx];
    const gunPad = String(g).padStart(2, '0');
    const isoTarih = `${yil}-${ayPad}-${gunPad}`;
    const tarihKisa = `${gunPad}.${ayPad}.${yil}`;

    const d = (kayitliGunler[g] ||
      kayitliGunler[String(g)] ||
      kayitliGunler[gunPad] ||
      {}) as Partial<VardiyaGunKayit> & {
      fMesai?: number;
      eksikSaat?: number;
    };

    const varsayilanSecim: VardiyaSecim = gunHaftaIdx === haftaTatiliIdx ? 'tatil' : 'v1';
    let secim: VardiyaSecim = varsayilanSecim;
    if (d.secim) {
      secim = d.secim;
    } else if (d.kod === 'G') {
      secim = 'v2';
    } else if (d.kod === 'Ü') {
      secim = 'v3';
    } else if (d.kod === 'Sİ') {
      secim = 'sendika';
    } else if (d.kod === 'Yİ' || d.kod === 'Mİ' || d.kod === 'Üİ' || d.kod === 'R') {
      secim = 'izin';
    } else if (d.kod === 'T' || d.kod === 'RT' || d.kod === 'B') {
      secim = 'tatil';
    }

    const mesaiVal =
      d.hamMesai !== undefined && d.hamMesai !== null && d.hamMesai !== 0
        ? String(d.hamMesai)
        : d.mesai !== undefined && d.mesai !== null && d.mesai !== 0
          ? String(d.mesai)
          : d.fMesai !== undefined && d.fMesai !== null && d.fMesai !== 0
            ? String(d.fMesai)
            : '';

    const eksikVal =
      d.eksik !== undefined && d.eksik !== null && d.eksik !== 0
        ? String(d.eksik)
        : d.eksikSaat !== undefined && d.eksikSaat !== null && d.eksikSaat !== 0
          ? String(d.eksikSaat)
          : '';

    rows.push({
      gun: g,
      isoTarih,
      tarihKisa,
      gunAdi,
      gunHaftaIdx,
      secim,
      hamMesai: mesaiVal,
      eksik: eksikVal,
      tamGun: Boolean(d.tamGun),
    });
  }

  return rows;
}

export function VardiyaScreen({
  aktifVeri,
  onTransferToSalary,
  onLoadHistoryRecord,
}: VardiyaScreenProps) {
  const [kullanici, setKullanici] = useState<VardiyaKullanici | null>(() => readStoredSession());
  const [subView, setSubView] = useState<'schedule' | 'account'>('schedule');
  const [viewMode, setViewMode] = useState<'calendar' | 'list' | 'history'>('calendar');

  // Auth states
  const [authMode, setAuthMode] = useState<'giris' | 'uye'>('giris');
  const [girisEmail, setGirisEmail] = useState('');
  const [girisSifre, setGirisSifre] = useState('');
  const [uyeAdSoyad, setUyeAdSoyad] = useState('');
  const [uyeEmail, setUyeEmail] = useState('');
  const [uyeSifre, setUyeSifre] = useState('');
  const [aydinlatmaOnay, setAydinlatmaOnay] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);

  // Modals & notices
  const [aydinlatmaOpen, setAydinlatmaOpen] = useState(false);
  const [rehberOpen, setRehberOpen] = useState(false);
  const [notice, setNotice] = useState<{
    type: 'success' | 'warning' | 'error';
    message: string;
  } | null>(null);

  // Schedule state
  const [yil, setYil] = useState(2026);
  const [ay, setAy] = useState(() => {
    const simdi = new Date();
    let m = simdi.getMonth() + 1;
    if (simdi.getDate() <= 5) {
      m -= 1;
      if (m < 1) m = 12;
    }
    return m;
  });
  const [haftaTatili, setHaftaTatili] = useState(6);
  const [saatUcreti, setSaatUcreti] = useState('');
  const [days, setDays] = useState<DayRowState[]>(() => buildDaysForMonth(2026, ay, 6));
  const [selectedGun, setSelectedGun] = useState(1);
  const [kayitDurumu, setKayitDurumu] = useState('Hazır');
  const [saving, setSaving] = useState(false);
  const [dayFilter, setDayFilter] = useState<'all' | 'extras' | 'off'>('all');

  // User-specific Calculation History state
  const [historyRecords, setHistoryRecords] = useState<BordroKayit[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [pendingDeleteHistoryId, setPendingDeleteHistoryId] = useState<string | null>(null);
  const [deletingHistory, setDeletingHistory] = useState(false);

  // Yıllık İzin Bilgileri Modal state
  const [izinModalOpen, setIzinModalOpen] = useState(false);
  const [izinYil, setIzinYil] = useState(2026);
  const [izinLoading, setIzinLoading] = useState(false);
  const [izinRecords, setIzinRecords] = useState<AnnualLeaveRecord[]>([]);
  const [izinStats, setIzinStats] = useState({ toplamIzin: 0, toplamSendika: 0 });
  const [izinError, setIzinError] = useState<string | null>(null);

  // Account management state
  const [yeniSifre, setYeniSifre] = useState('');
  const [yeniSifreTekrar, setYeniSifreTekrar] = useState('');
  const [pwLoading, setPwLoading] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const loadMonthData = useCallback(
    async (targetUser: VardiyaKullanici, targetYil: number, targetAy: number) => {
      const adayIdler = vardiyaBelgeIdAdaylariAl(targetUser, targetYil, targetAy);
      const ayEtiket = `${targetYil}-${String(targetAy).padStart(2, '0')}`;

      const localDoc = readLocalShiftDoc(adayIdler);
      const localTatil =
        localDoc && localDoc.haftaTatili !== undefined
          ? parseInt(String(localDoc.haftaTatili), 10)
          : 6;
      const localSu =
        localDoc && localDoc.saatUcreti !== undefined && localDoc.saatUcreti !== 0
          ? String(localDoc.saatUcreti)
          : '';
      const localGunler =
        localDoc && localDoc.gunler
          ? (localDoc.gunler as Record<string, VardiyaGunKayit>)
          : {};

      setHaftaTatili(localTatil);
      setSaatUcreti(localSu);
      setDays(buildDaysForMonth(targetYil, targetAy, localTatil, localGunler));
      setSelectedGun(1);
      setKayitDurumu(localDoc ? `${ayEtiket} yüklendi` : 'Yükleniyor...');

      try {
        const { belge, gunler } = await loadShiftMonthFromCloud(targetUser, targetYil, targetAy);
        if (gunler) {
          const cloudTatil =
            belge && belge.haftaTatili !== undefined
              ? parseInt(String(belge.haftaTatili), 10)
              : 6;
          setHaftaTatili(cloudTatil);
          if (belge && belge.saatUcreti !== undefined && belge.saatUcreti !== '') {
            setSaatUcreti(String(belge.saatUcreti));
          }
          setDays(buildDaysForMonth(targetYil, targetAy, cloudTatil, gunler));
          setKayitDurumu(`${ayEtiket} yüklendi`);
        } else if (!localDoc) {
          setKayitDurumu(`${ayEtiket} hazır`);
        }
      } catch {
        setKayitDurumu(localDoc ? `${ayEtiket} yüklendi` : 'Yüklenemedi');
      }
    },
    [],
  );

  const loadUserHistory = useCallback(async (targetUser: VardiyaKullanici) => {
    setHistoryLoading(true);
    try {
      const data = await fetchUserBordroHistory(targetUser);
      setHistoryRecords(data);
    } catch {
      setHistoryRecords([]);
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  const confirmDeleteHistory = async () => {
    if (!kullanici || !pendingDeleteHistoryId) return;
    setDeletingHistory(true);
    try {
      await deleteUserBordroRecord(kullanici, pendingDeleteHistoryId);
      setHistoryRecords((prev) => prev.filter((r) => r.id !== pendingDeleteHistoryId));
      setPendingDeleteHistoryId(null);
    } finally {
      setDeletingHistory(false);
    }
  };

  useEffect(() => {
    if (kullanici) {
      loadMonthData(kullanici, yil, ay);
    }
  }, [kullanici, yil, ay, loadMonthData]);

  useEffect(() => {
    if (kullanici && viewMode === 'history') {
      loadUserHistory(kullanici);
    }
  }, [kullanici, viewMode, loadUserHistory]);

  const loadAnnualLeaveData = useCallback(
    async (targetUser: VardiyaKullanici, targetYil: number) => {
      setIzinLoading(true);
      setIzinError(null);
      try {
        const res = await loadUserAnnualLeaveRecords(
          targetUser,
          targetYil,
          targetYil === yil
            ? {
                ay,
                days: days.map((d) => ({ gun: d.gun, secim: d.secim })),
              }
            : undefined,
        );
        setIzinRecords(res.kayitlar);
        setIzinStats({ toplamIzin: res.toplamIzin, toplamSendika: res.toplamSendika });
      } catch (err) {
        setIzinError(err instanceof Error ? err.message : 'Veriler alınamadı.');
        setIzinRecords([]);
        setIzinStats({ toplamIzin: 0, toplamSendika: 0 });
      } finally {
        setIzinLoading(false);
      }
    },
    [yil, ay, days],
  );

  const openAnnualLeaveModal = () => {
    if (!kullanici) return;
    setIzinYil(yil);
    setIzinModalOpen(true);
    loadAnnualLeaveData(kullanici, yil);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setNotice(null);
    try {
      const user = await loginVardiyaUser(girisEmail, girisSifre);
      setKullanici(user);
      setSubView('schedule');
    } catch (err) {
      setNotice({
        type: 'error',
        message: err instanceof Error ? err.message : 'E-posta veya parola hatalı!',
      });
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aydinlatmaOnay) {
      setNotice({
        type: 'warning',
        message: "Üyelik için Aydınlatma Metni'ni kabul etmelisiniz.",
      });
      return;
    }
    if (uyeSifre.trim().length < 6) {
      setNotice({ type: 'warning', message: 'Parola en az 6 karakter olmalıdır.' });
      return;
    }
    setAuthLoading(true);
    setNotice(null);
    try {
      const user = await registerVardiyaUser(uyeAdSoyad, uyeEmail, uyeSifre.trim());
      setKullanici(user);
      setSubView('schedule');
      setRehberOpen(true);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      setNotice({
        type: 'error',
        message:
          code === 'auth/email-already-in-use'
            ? 'Bu e-posta adresi ile zaten üyelik bulunuyor. Giriş Yap sekmesini kullanın.'
            : err instanceof Error
              ? `Üyelik oluşturulamadı: ${err.message}`
              : 'Üyelik oluşturulamadı.',
      });
    } finally {
      setAuthLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!girisEmail.trim()) {
      setNotice({ type: 'warning', message: 'Şifre sıfırlamak için e-posta adresinizi yazın.' });
      return;
    }
    try {
      await resetVardiyaPassword(girisEmail);
      setNotice({
        type: 'success',
        message: 'Şifre sıfırlama bağlantısı e-posta adresinize gönderildi.',
      });
    } catch (err) {
      setNotice({
        type: 'error',
        message: err instanceof Error ? err.message : 'Sıfırlama e-postası gönderilemedi.',
      });
    }
  };

  const handleLogout = async () => {
    await logoutVardiyaUser();
    setKullanici(null);
    setSubView('schedule');
    setDeleteConfirmOpen(false);
  };

  const updateDay = (gun: number, patch: Partial<DayRowState>) => {
    setDays((prev) => prev.map((d) => (d.gun === gun ? { ...d, ...patch } : d)));
  };

  const handleHaftaTatiliChange = (newTatil: number) => {
    setHaftaTatili(newTatil);
    setDays((prev) =>
      prev.map((d) => ({
        ...d,
        secim: d.gunHaftaIdx === newTatil ? 'tatil' : 'v1',
      })),
    );
    if (kullanici) {
      const adayIdler = vardiyaBelgeIdAdaylariAl(kullanici, yil, ay);
      const mevcut = readLocalShiftDoc(adayIdler) || {};
      writeLocalShiftDoc(adayIdler[0], { ...mevcut, haftaTatili: newTatil });
    }
  };

  const handleSaatUcretiChange = (val: string) => {
    setSaatUcreti(val);
    if (kullanici) {
      const adayIdler = vardiyaBelgeIdAdaylariAl(kullanici, yil, ay);
      const mevcut = readLocalShiftDoc(adayIdler) || {};
      writeLocalShiftDoc(adayIdler[0], { ...mevcut, saatUcreti: parseFloat(val) || 0 });
    }
  };

  const summary = useMemo(() => {
    let toplamGece = 0;
    let toplamMesai = 0;
    let toplamCalisma = 0;
    let toplamEksik = 0;

    const computedDays = days.map((d) => {
      const fMesai = parseFloat(d.hamMesai) || 0;
      const eksik = parseFloat(d.eksik) || 0;
      const haftaTatiliMi = d.secim === 'tatil' || d.gunHaftaIdx === haftaTatili;
      const saatler = gunSaatleriniHesapla(d.secim, fMesai, eksik, haftaTatiliMi);
      toplamCalisma += saatler.calisma;
      toplamGece += saatler.gece;
      toplamMesai += saatler.mesai;
      toplamEksik += saatler.eksik;
      return { ...d, saatler, haftaTatiliMi };
    });

    return {
      computedDays,
      toplamGece: Math.round(toplamGece * 10) / 10,
      toplamMesai: Math.round(toplamMesai * 10) / 10,
      toplamCalisma: Math.round(toplamCalisma * 10) / 10,
      toplamEksik: Math.round(toplamEksik * 10) / 10,
    };
  }, [days, haftaTatili]);

  const filteredDays = useMemo(() => {
    if (dayFilter === 'extras') {
      return summary.computedDays.filter(
        (d) => (parseFloat(d.hamMesai) || 0) > 0 || (parseFloat(d.eksik) || 0) > 0,
      );
    }
    if (dayFilter === 'off') {
      return summary.computedDays.filter(
        (d) => d.secim === 'izin' || d.secim === 'tatil' || d.secim === 'sendika',
      );
    }
    return summary.computedDays;
  }, [summary.computedDays, dayFilter]);

  const mondayOffset = useMemo(() => {
    const firstDay = new Date(yil, ay - 1, 1).getDay();
    return (firstDay + 6) % 7;
  }, [yil, ay]);

  const selectedDay = useMemo(() => {
    return (
      summary.computedDays.find((d) => d.gun === selectedGun) || summary.computedDays[0] || null
    );
  }, [summary.computedDays, selectedGun]);

  const handleTransferToSalary = () => {
    let normalMesai = 0;
    let topUlusal = 0;
    let topDini = 0;
    let topResmiFm = 0;

    summary.computedDays.forEach((d) => {
      const tatilBilgi = aktifVeri.resmiTatiller?.[d.isoTarih];
      if (tatilBilgi) {
        if (d.tamGun) {
          const eklenecek = tatilBilgi.sure === 'yarim' ? 3 : 7.5;
          if (tatilBilgi.tur === 'dini') {
            topDini += eklenecek;
          } else {
            topUlusal += eklenecek;
          }
        }
        if (d.saatler.hamMesai > 0) {
          topResmiFm += d.saatler.hamMesai;
        }
      } else {
        normalMesai += d.saatler.mesai;
      }
    });

    onTransferToSalary({
      ay,
      saatUcreti: parseFloat(saatUcreti) || 0,
      toplamCalisma: summary.toplamCalisma,
      toplamGece: summary.toplamGece,
      toplamMesai: Math.round(normalMesai * 10) / 10,
      ulusal100: Math.round(topUlusal * 10) / 10,
      dini150: Math.round(topDini * 10) / 10,
      resmi200: Math.round(topResmiFm * 10) / 10,
    });
  };

  const handleSaveSchedule = async () => {
    if (!kullanici) return;
    setSaving(true);
    setKayitDurumu('Kaydediliyor...');
    setNotice(null);

    const kodMap: Record<VardiyaSecim, string> = {
      v1: 'N',
      v2: 'G',
      v3: 'Ü',
      izin: 'Yİ',
      tatil: 'T',
      sendika: 'Sİ',
    };

    const gunler: Record<string, VardiyaGunKayit> = {};
    summary.computedDays.forEach((d) => {
      gunler[d.gun] = {
        secim: d.secim,
        kod: kodMap[d.secim] || 'N',
        calisma: d.saatler.calisma,
        mesai: d.saatler.mesai,
        hamMesai: d.saatler.hamMesai,
        eksik: d.saatler.eksik,
        gece: d.saatler.gece,
        tamGun: d.tamGun,
      };
    });

    const belge: VardiyaAyBelgesi = {
      uid: kullanici.uid || kullanici.email,
      email: kullanici.email || '',
      adSoyad: kullanici.adSoyad || '',
      yil,
      ay,
      haftaTatili,
      saatUcreti: parseFloat(saatUcreti) || 0,
      gunler,
      guncellemeTarihi: new Date().toISOString(),
    };

    const res = await saveShiftMonthToCloud(kullanici, belge);
    const ayEtiket = `${yil}-${String(ay).padStart(2, '0')}`;
    if (res.cloudSaved) {
      setKayitDurumu(`${ayEtiket} kaydedildi`);
      setNotice({ type: 'success', message: 'Vardiya çizelgesi buluta ve cihaza kaydedildi.' });
    } else {
      setKayitDurumu('Cihazda kaydedildi');
      setNotice({
        type: 'warning',
        message: `Bulut kaydı tamamlanamadı (${res.error || 'bağlantı'}), veriler cihazınıza kaydedildi.`,
      });
    }
    setSaving(false);
  };

  const handleExportExcel = () => {
    if (!kullanici) return;
    const secimAdlari: Record<VardiyaSecim, string> = {
      v1: '1.Vardiya',
      v2: '2.Vardiya',
      v3: '3.Vardiya',
      izin: 'İzin',
      tatil: 'H.tatili',
      sendika: 'Sendika İzni',
    };

    const satirHtml = summary.computedDays
      .map((d) => {
        const durumEtiketi =
          d.haftaTatiliMi && d.secim === 'tatil' ? 'H.tatili' : secimAdlari[d.secim];
        let satirStil = 'background-color:#ffffff; color:#0f172a;';
        if (d.secim === 'tatil' || d.haftaTatiliMi) {
          satirStil = 'background-color:#fecdd3; color:#881337; font-weight:bold;';
        } else if (d.secim === 'izin') {
          satirStil = 'background-color:#fef08a; color:#713f12; font-weight:bold;';
        }
        const mesaiStil =
          d.saatler.mesai > 0
            ? 'background-color:#bbf7d0; color:#14532d; font-weight:bold;'
            : 'background-color:inherit;';
        const eksikStil =
          d.saatler.eksik > 0
            ? 'background-color:#e9d5ff; color:#581c87; font-weight:bold;'
            : 'background-color:inherit;';

        return `
          <tr style="${satirStil}">
            <td style="text-align:center; padding:6px 8px; border:1px solid #cbd5e1;">${d.gun}.gün</td>
            <td style="text-align:center; padding:6px 8px; border:1px solid #cbd5e1;">${d.tarihKisa}</td>
            <td style="text-align:center; padding:6px 8px; border:1px solid #cbd5e1;">${d.gunAdi}</td>
            <td style="text-align:center; padding:6px 8px; border:1px solid #cbd5e1;">${durumEtiketi}</td>
            <td style="text-align:right; padding:6px 8px; border:1px solid #cbd5e1;">${d.saatler.calisma}</td>
            <td style="text-align:right; padding:6px 8px; border:1px solid #cbd5e1;">${d.saatler.gece}</td>
            <td style="text-align:right; padding:6px 8px; border:1px solid #cbd5e1; ${mesaiStil}">${d.saatler.mesai}</td>
            <td style="text-align:right; padding:6px 8px; border:1px solid #cbd5e1; ${eksikStil}">${d.saatler.eksik}</td>
          </tr>`;
      })
      .join('');

    const ayAdi = AY_ADLARI[ay] || String(ay);
    const excelIcerik = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head><meta charset="UTF-8"></head>
      <body style="font-family:Calibri, Arial, sans-serif; background:#ffffff; color:#0f172a;">
        <table border="1" cellspacing="0" cellpadding="6" style="border-collapse:collapse; width:100%;">
          <tr>
            <th colspan="8" style="background-color:#2e1b87; color:#ffffff; font-size:16px; padding:12px; text-align:center; border:1px solid #1e1b4b;">
              BORDROAPP — KİŞİSEL VARDİYA ÇİZELGESİ (${ayAdi.toLocaleUpperCase('tr')} ${yil})
            </th>
          </tr>
          <tr>
            <td colspan="2" style="background-color:#f1f5f9; padding:7px 10px; border:1px solid #cbd5e1;"><strong>Kullanıcı:</strong> ${kullanici.adSoyad || '-'}</td>
            <td colspan="3" style="background-color:#f1f5f9; padding:7px 10px; border:1px solid #cbd5e1;"><strong>E-posta:</strong> ${kullanici.email || '-'}</td>
            <td colspan="3" style="background-color:#f1f5f9; padding:7px 10px; border:1px solid #cbd5e1;"><strong>Saat Ücreti:</strong> ${parseFloat(saatUcreti) || 0} TL</td>
          </tr>
          <tr>
            <td colspan="2" style="background-color:#dbeafe; color:#1e3a8a; font-weight:bold; text-align:center; padding:7px; border:1px solid #93c5fd;">Toplam Çalışma: ${summary.toplamCalisma} Sa</td>
            <td colspan="2" style="background-color:#e2e8f0; color:#0f172a; font-weight:bold; text-align:center; padding:7px; border:1px solid #94a3b8;">Toplam Gece: ${summary.toplamGece} Sa</td>
            <td colspan="2" style="background-color:#bbf7d0; color:#14532d; font-weight:bold; text-align:center; padding:7px; border:1px solid #86efac;">Toplam Mesai: ${summary.toplamMesai} Sa</td>
            <td colspan="2" style="background-color:#e9d5ff; color:#581c87; font-weight:bold; text-align:center; padding:7px; border:1px solid #d8b4fe;">Toplam Eksik: ${summary.toplamEksik} Sa</td>
          </tr>
          <tr>
            <th style="background-color:#4c2fd0; color:#ffffff; padding:8px; border:1px solid #312e81;">Gün</th>
            <th style="background-color:#4c2fd0; color:#ffffff; padding:8px; border:1px solid #312e81;">Tarih</th>
            <th style="background-color:#4c2fd0; color:#ffffff; padding:8px; border:1px solid #312e81;">Haftanın Günü</th>
            <th style="background-color:#4c2fd0; color:#ffffff; padding:8px; border:1px solid #312e81;">Vardiya / Durum</th>
            <th style="background-color:#4c2fd0; color:#ffffff; padding:8px; border:1px solid #312e81;">Çalışma (Sa)</th>
            <th style="background-color:#4c2fd0; color:#ffffff; padding:8px; border:1px solid #312e81;">Gece (Sa)</th>
            <th style="background-color:#047857; color:#ffffff; padding:8px; border:1px solid #065f46;">F.Mesai (Sa)</th>
            <th style="background-color:#6b21a8; color:#ffffff; padding:8px; border:1px solid #581c87;">Eksik (Sa)</th>
          </tr>
          ${satirHtml}
          <tr style="background-color:#e0e7ff; font-weight:bold; color:#1e1b4b;">
            <td colspan="4" style="padding:8px 10px; border:1px solid #94a3b8; text-align:right;">AYLIK GENEL TOPLAM</td>
            <td style="padding:8px; border:1px solid #94a3b8; text-align:right;">${summary.toplamCalisma}</td>
            <td style="padding:8px; border:1px solid #94a3b8; text-align:right;">${summary.toplamGece}</td>
            <td style="padding:8px; border:1px solid #94a3b8; text-align:right; background-color:#bbf7d0; color:#14532d;">${summary.toplamMesai}</td>
            <td style="padding:8px; border:1px solid #94a3b8; text-align:right; background-color:#e9d5ff; color:#581c87;">${summary.toplamEksik}</td>
          </tr>
        </table>
      </body>
      </html>`;

    const blob = new Blob(['\ufeff' + excelIcerik], {
      type: 'application/vnd.ms-excel;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vardiya_${yil}_${String(ay).padStart(2, '0')}.xls`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      a.remove();
      URL.revokeObjectURL(url);
    }, 1000);
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (yeniSifre.length < 6) {
      setNotice({ type: 'warning', message: 'Yeni şifre en az 6 karakter olmalıdır.' });
      return;
    }
    if (yeniSifre !== yeniSifreTekrar) {
      setNotice({ type: 'warning', message: 'Şifreler birbiriyle eşleşmiyor.' });
      return;
    }
    setPwLoading(true);
    setNotice(null);
    try {
      await changeVardiyaPassword(yeniSifre);
      setYeniSifre('');
      setYeniSifreTekrar('');
      setNotice({ type: 'success', message: 'Şifreniz başarıyla güncellendi.' });
    } catch (err) {
      setNotice({
        type: 'error',
        message: err instanceof Error ? err.message : 'Şifre güncellenemedi.',
      });
    } finally {
      setPwLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!kullanici) return;
    setDeleteLoading(true);
    try {
      await deleteVardiyaAccount(kullanici);
      setKullanici(null);
      setDeleteConfirmOpen(false);
      setSubView('schedule');
      setNotice({ type: 'success', message: 'Hesabınız ve vardiya kayıtlarınız silindi.' });
    } finally {
      setDeleteLoading(false);
    }
  };

  if (!kullanici) {
    return (
      <div className="view-enter">
        <div style={{ width: '100%', maxWidth: 460, margin: '0 auto' }}>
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
            <div className="p-card-header">
              <h2 className="p-card-title">Kişisel Vardiya Çizelgesi</h2>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setRehberOpen(true)}>
                <BookOpen size={14} />
                <span>Rehber</span>
              </button>
            </div>

            <div className="segmented-bar" style={{ width: '100%', marginBottom: 14 }}>
              <button
                type="button"
                className={`segmented-btn ${authMode === 'giris' ? 'active' : ''}`}
                style={{ flex: 1 }}
                onClick={() => setAuthMode('giris')}>
                Giriş Yap
              </button>
              <button
                type="button"
                className={`segmented-btn ${authMode === 'uye' ? 'active' : ''}`}
                style={{ flex: 1 }}
                onClick={() => setAuthMode('uye')}>
                Üye Ol
              </button>
            </div>

            {authMode === 'giris' ? (
              <form
                onSubmit={handleLogin}
                style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
                <div className="field-group">
                  <label className="field-label" htmlFor="v-giris-email">
                    E-posta
                  </label>
                  <input
                    id="v-giris-email"
                    type="email"
                    required
                    className="input-control"
                    placeholder="ornek@mail.com"
                    value={girisEmail}
                    onChange={(e) => setGirisEmail(e.target.value)}
                  />
                </div>

                <div className="field-group">
                  <label className="field-label" htmlFor="v-giris-sifre">
                    Parola
                  </label>
                  <input
                    id="v-giris-sifre"
                    type="password"
                    required
                    className="input-control"
                    placeholder="••••••"
                    value={girisSifre}
                    onChange={(e) => setGirisSifre(e.target.value)}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    onClick={handleResetPassword}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--accent-text)',
                      fontSize: 12.5,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}>
                    Şifremi Unuttum
                  </button>
                </div>

                <button type="submit" className="btn btn-primary btn-full" disabled={authLoading}>
                  {authLoading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
                </button>
              </form>
            ) : (
              <form
                onSubmit={handleRegister}
                style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
                <div className="field-group">
                  <label className="field-label" htmlFor="v-uye-ad">
                    Ad Soyad
                  </label>
                  <input
                    id="v-uye-ad"
                    type="text"
                    required
                    className="input-control"
                    placeholder="Adınız Soyadınız"
                    value={uyeAdSoyad}
                    onChange={(e) => setUyeAdSoyad(e.target.value)}
                  />
                </div>

                <div className="field-group">
                  <label className="field-label" htmlFor="v-uye-email">
                    E-posta
                  </label>
                  <input
                    id="v-uye-email"
                    type="email"
                    required
                    className="input-control"
                    placeholder="ornek@mail.com"
                    value={uyeEmail}
                    onChange={(e) => setUyeEmail(e.target.value)}
                  />
                </div>

                <div className="field-group">
                  <label className="field-label" htmlFor="v-uye-sifre">
                    Parola (En az 6 karakter)
                  </label>
                  <input
                    id="v-uye-sifre"
                    type="password"
                    required
                    minLength={6}
                    className="input-control"
                    placeholder="••••••"
                    value={uyeSifre}
                    onChange={(e) => setUyeSifre(e.target.value)}
                  />
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
                  <input
                    type="checkbox"
                    checked={aydinlatmaOnay}
                    onChange={(e) => setAydinlatmaOnay(e.target.checked)}
                  />
                  <span>
                    <button
                      type="button"
                      onClick={() => setAydinlatmaOpen(true)}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        color: 'var(--accent-text)',
                        fontWeight: 600,
                        textDecoration: 'underline',
                        cursor: 'pointer',
                      }}>
                      Aydınlatma Metni
                    </button>
                    &apos;ni okudum ve kabul ediyorum.
                  </span>
                </label>

                <button type="submit" className="btn btn-primary btn-full" disabled={authLoading}>
                  {authLoading ? 'Hesap oluşturuluyor...' : 'Üye Ol'}
                </button>
              </form>
            )}
          </section>
        </div>

        {aydinlatmaOpen && (
          <div
            className="modal-backdrop"
            role="dialog"
            aria-modal="true"
            onClick={(e) => {
              if (e.target === e.currentTarget) setAydinlatmaOpen(false);
            }}>
            <div className="modal-card">
              <div className="modal-header">
                <h3 className="modal-title">
                  Kişisel Verilerin İşlenmesine İlişkin Aydınlatma Metni
                </h3>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ minHeight: 30, padding: '4px 8px' }}
                  aria-label="Kapat"
                  onClick={() => setAydinlatmaOpen(false)}>
                  <X size={14} />
                </button>
              </div>
              <div style={{ fontSize: 13.5, lineHeight: 1.6, color: 'var(--text-secondary)' }}>
                <p>
                  <strong>1. Veri Sorumlusu:</strong> BordroApp kapsamında oluşturulan kişisel
                  vardiya çizelgesi ve hesaplama modülleri, kullanıcı hesabınıza özel aylık
                  kayıtların tutulması amacıyla işletilmektedir.
                </p>
                <p>
                  <strong>2. İşlenen Veriler:</strong> Üyelik sırasında sağladığınız ad soyad,
                  e-posta adresi ile aylık vardiya girişleriniz (vardiya/izin/tatil seçimi, çalışma
                  saati, fazla mesai, eksik saat, saat ücreti) işlenmektedir.
                </p>
                <p>
                  <strong>3. İşleme Amacı ve Saklama:</strong> Verileriniz yalnızca seçtiğiniz yıl
                  ve ay bazında kişisel vardiya çizelgenizi görüntülemek, kaydetmek ve maaş/fark
                  hesaplamalarını kolaylaştırmak için saklanır; izniniz dışında üçüncü kişilerle
                  paylaşılmaz.
                </p>
                <p>
                  <strong>4. Haklarınız:</strong> Kayıtlı vardiya verilerinizi güncelleyebilir,{' '}
                  <strong>Hesabım</strong> ekranından şifrenizi değiştirebilir veya{' '}
                  <strong>Hesabımı Sil</strong> seçeneğiyle hesabınızı silebilirsiniz.
                </p>
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setAydinlatmaOpen(false)}>
                  Kapat
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    setAydinlatmaOnay(true);
                    setAydinlatmaOpen(false);
                  }}>
                  Anladım, Onaylıyorum
                </button>
              </div>
            </div>
          </div>
        )}

        <RehberModal open={rehberOpen} onClose={() => setRehberOpen(false)} />
      </div>
    );
  }

  if (subView === 'account') {
    return (
      <div className="view-enter">
        <div style={{ maxWidth: 560, width: '100%', margin: '0 auto' }}>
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
            <div className="p-card-header">
              <h2 className="p-card-title">Hesabım</h2>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setSubView('schedule')}>
                  <ArrowLeft size={14} />
                  <span>Çizelge</span>
                </button>
                <button type="button" className="btn btn-danger btn-sm" onClick={handleLogout}>
                  <LogOut size={14} />
                  <span>Çıkış</span>
                </button>
              </div>
            </div>

            <div className="ledger-table">
              <div className="ledger-row">
                <span className="ledger-label">Ad Soyad</span>
                <span className="ledger-val" style={{ fontFamily: 'var(--font-sans)' }}>
                  {kullanici.adSoyad}
                </span>
              </div>
              <div className="ledger-row">
                <span className="ledger-label">E-posta</span>
                <span className="ledger-val" style={{ fontFamily: 'var(--font-sans)' }}>
                  {kullanici.email}
                </span>
              </div>
              <div className="ledger-row">
                <span className="ledger-label">Kayıt Tarihi</span>
                <span className="ledger-val">{kullanici.kayitTarihi}</span>
              </div>
            </div>
          </section>

          <section className="p-card stagger-2">
            <div className="p-card-header">
              <h3 className="p-card-title">Şifre Değiştir</h3>
            </div>
            <form
              onSubmit={handlePasswordChange}
              style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="fields-grid-2">
                <div className="field-group">
                  <label className="field-label" htmlFor="acc-pw1">
                    Yeni Şifre
                  </label>
                  <input
                    id="acc-pw1"
                    type="password"
                    required
                    minLength={6}
                    className="input-control"
                    placeholder="En az 6 karakter"
                    value={yeniSifre}
                    onChange={(e) => setYeniSifre(e.target.value)}
                  />
                </div>
                <div className="field-group">
                  <label className="field-label" htmlFor="acc-pw2">
                    Yeni Şifre (Tekrar)
                  </label>
                  <input
                    id="acc-pw2"
                    type="password"
                    required
                    minLength={6}
                    className="input-control"
                    placeholder="Tekrar girin"
                    value={yeniSifreTekrar}
                    onChange={(e) => setYeniSifreTekrar(e.target.value)}
                  />
                </div>
              </div>
              <button type="submit" className="btn btn-primary btn-full" disabled={pwLoading}>
                {pwLoading ? 'Güncelleniyor...' : 'Şifreyi Güncelle'}
              </button>
            </form>
          </section>

          <section className="p-card stagger-3">
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--danger-text)' }}>
                  Hesabımı Sil
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                  Hesabınız ve tüm vardiya kayıtlarınız kalıcı olarak silinir.
                </div>
              </div>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => setDeleteConfirmOpen(!deleteConfirmOpen)}>
                <Trash2 size={14} />
                <span>Hesabımı Sil</span>
              </button>
            </div>

            {deleteConfirmOpen && (
              <div
                style={{
                  marginTop: 12,
                  paddingTop: 12,
                  borderTop: '1px solid var(--border-hairline)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  flexWrap: 'wrap',
                }}>
                <span style={{ fontSize: 13, fontWeight: 600 }}>
                  Hesabınızı kalıcı olarak silmek istiyor musunuz?
                </span>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setDeleteConfirmOpen(false)}
                    disabled={deleteLoading}>
                    Hayır
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={handleDeleteAccount}
                    disabled={deleteLoading}>
                    {deleteLoading ? 'Siliniyor...' : 'Evet, Sil'}
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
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

      {/* ÜST KONTROL KARTI */}
      <section className="p-card stagger-1">
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 4,
            marginBottom: 10,
          }}>
          <div style={{ minWidth: 0, flex: 1 }}>
            <h2
              className="p-card-title"
              style={{
                fontSize: 'clamp(11.5px, 3.2vw, 14px)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}>
              Kişisel Vardiya Çizelgesi
            </h2>
            <div
              className="p-card-meta"
              style={{
                marginTop: 2,
                fontSize: 10,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}>
              {kullanici.adSoyad} · {kayitDurumu}
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 3,
              flexShrink: 0,
              flexWrap: 'nowrap',
            }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ padding: '3px 5px', minHeight: 27, fontSize: 10, gap: 2, borderRadius: 8 }}
              onClick={() => setRehberOpen(true)}>
              <BookOpen size={10} />
              <span>Rehber</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ padding: '3px 5px', minHeight: 27, fontSize: 10, gap: 2, borderRadius: 8 }}
              onClick={() => setSubView('account')}>
              <User size={10} />
              <span>Hesabım</span>
            </button>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              style={{ padding: '3px 5px', minHeight: 27, fontSize: 10, gap: 2, borderRadius: 8 }}
              onClick={handleLogout}
              title="Çıkış">
              <LogOut size={10} />
              <span>Çıkış</span>
            </button>
          </div>
        </div>

        <div className="segmented-bar" style={{ width: '100%', marginBottom: viewMode !== 'history' ? 10 : 0 }}>
          <button
            type="button"
            className={`segmented-btn ${viewMode === 'calendar' ? 'active' : ''}`}
            style={{ flex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}
            onClick={() => setViewMode('calendar')}>
            <Calendar size={12} />
            <span>Takvim</span>
          </button>
          <button
            type="button"
            className={`segmented-btn ${viewMode === 'list' ? 'active' : ''}`}
            style={{ flex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}
            onClick={() => setViewMode('list')}>
            <List size={12} />
            <span>Liste</span>
          </button>
          <button
            type="button"
            className={`segmented-btn ${viewMode === 'history' ? 'active' : ''}`}
            style={{ flex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}
            onClick={() => setViewMode('history')}>
            <History size={12} />
            <span>Geçmiş</span>
          </button>
        </div>

        {viewMode !== 'history' && (
          <div className="fields-grid-vardiya-4">
            <div className="field-group">
              <label className="field-label" htmlFor="v-yil">
                Yıl
              </label>
              <select
                id="v-yil"
                className="select-control"
                value={yil}
                onChange={(e) => setYil(Number(e.target.value))}>
                {YILLAR.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="v-ay">
                Ay
              </label>
              <select
                id="v-ay"
                className="select-control"
                value={ay}
                onChange={(e) => setAy(Number(e.target.value))}>
                {Object.entries(AY_ADLARI).map(([k, ad]) => (
                  <option key={k} value={k}>
                    {ad}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="v-tatil">
                H.Tatili
              </label>
              <select
                id="v-tatil"
                className="select-control"
                value={haftaTatili}
                onChange={(e) => handleHaftaTatiliChange(Number(e.target.value))}>
                {GUN_ADLARI.map((gAd, idx) => (
                  <option key={idx} value={idx}>
                    {gAd}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="v-su">
                Saat Ücr.
              </label>
              <input
                id="v-su"
                type="number"
                step="0.01"
                min="0"
                className="input-control num"
                placeholder="0.00"
                value={saatUcreti}
                onFocus={(e) => e.currentTarget.select()}
                onChange={(e) => handleSaatUcretiChange(e.target.value)}
              />
            </div>
          </div>
        )}
      </section>

      {viewMode !== 'history' && (
        <button
          type="button"
          className="quick-entry-card stagger-1"
          style={{ padding: '9px 12px', marginBottom: 10 }}
          onClick={openAnnualLeaveModal}>
          <div className="quick-shift-left">
            <span className="quick-shift-icon" style={{ width: 32, height: 32, borderRadius: 10 }}>
              <CalendarCheck size={16} />
            </span>
            <div>
              <p className="quick-shift-title" style={{ fontSize: 13 }}>
                Yıllık İzin Bilgileri
              </p>
              <p className="quick-shift-desc" style={{ fontSize: 10.5 }}>
                {yil} yılı senelik izin ve sendika izni tarih dökümü
              </p>
            </div>
          </div>
          <span className="quick-shift-cta" style={{ padding: '5px 10px', fontSize: 11 }}>
            Gör →
          </span>
        </button>
      )}

      {viewMode === 'history' ? (
        <section className="p-card stagger-2">
          <div className="p-card-header">
            <div>
              <h3 className="p-card-title">
                <span className="icon-tile-sm tone-indigo">
                  <History size={13} />
                </span>
                <span>Kişisel Hesaplama Geçmişim</span>
              </h3>
              <div className="p-card-meta" style={{ marginTop: 2 }}>
                {kullanici.adSoyad} · {historyRecords.length} kayıt
              </div>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => loadUserHistory(kullanici)}>
              <RefreshCw size={13} />
              <span>Yenile</span>
            </button>
          </div>

          {historyLoading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: 36 }}>
              <div className="spinner" />
            </div>
          ) : historyRecords.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '28px 12px' }}>
              <History size={34} color="var(--text-muted)" strokeWidth={1.6} />
              <div style={{ fontSize: 14, fontWeight: 700, marginTop: 10 }}>Henüz kayıt yok</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                Maaş sekmesinden hesaplama yapıp &ldquo;Hesaplamayı Geçmişe Kaydet&rdquo; butonuna basabilirsiniz.
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {historyRecords.map((item) => (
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
                        {item.created_at
                          ? new Date(item.created_at).toLocaleDateString('tr-TR', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : '-'}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => onLoadHistoryRecord(item)}
                        title="Hesaplayıcıya Aktar">
                        <ArrowUpRight size={13} />
                        <span>Yükle</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => setPendingDeleteHistoryId(item.id)}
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
                      <div className="output-val">
                        {item.saat_ucreti.toLocaleString('tr-TR')} TL
                      </div>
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
      ) : viewMode === 'calendar' ? (
        <>
          {/* TAKVİM KARTI */}
          <section className="p-card stagger-2">
            <div className="p-card-header" style={{ flexWrap: 'wrap' }}>
              <div className="p-card-title">
                {AY_ADLARI[ay]} {yil}
              </div>
              <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                1V/2V/3V · Ortada +S: Mesai · RT/DT: Tatil
              </div>
            </div>

            <div className="calendar-weekdays">
              {TAKVIM_BASLIKLAR.map((baslik) => (
                <div key={baslik} className="calendar-weekday">
                  {baslik}
                </div>
              ))}
            </div>

            <div className="calendar-grid">
              {Array.from({ length: mondayOffset }, (_, idx) => (
                <div key={`empty-${idx}`} className="cal-day-empty" />
              ))}

              {summary.computedDays.map((d) => {
                const isSelected = selectedDay?.gun === d.gun;
                const tatilBilgi = aktifVeri.resmiTatiller?.[d.isoTarih];
                const statusClass =
                  d.secim === 'izin'
                    ? 'is-izin'
                    : d.secim === 'sendika'
                      ? 'is-sendika'
                      : d.secim === 'tatil'
                        ? 'is-tatil'
                        : d.secim === 'v2'
                          ? 'is-v2'
                          : d.secim === 'v3'
                            ? 'is-v3'
                            : 'is-v1';
                const tatilClass = tatilBilgi
                  ? tatilBilgi.tur === 'dini'
                    ? 'has-tatil-dini'
                    : 'has-tatil-resmi'
                  : '';
                return (
                  <button
                    key={d.gun}
                    type="button"
                    className={`cal-day-cell ${statusClass} ${tatilClass} ${isSelected ? 'selected' : ''}`}
                    onClick={() => setSelectedGun(d.gun)}>
                    <div className="cal-day-top">
                      <span className="num">{d.gun}</span>
                      <span className="cal-day-code">{VARDIYA_KOD_KISA[d.secim]}</span>
                    </div>
                    <div className="cal-day-center">
                      {d.saatler.mesai > 0 ? (
                        <span className="cal-mesai-center num">+{d.saatler.mesai}</span>
                      ) : d.saatler.eksik > 0 ? (
                        <span className="cal-eksik-center num">-{d.saatler.eksik}</span>
                      ) : null}
                    </div>
                    <div className="cal-day-bottom">
                      {tatilBilgi ? (
                        <span
                          style={{
                            color:
                              tatilBilgi.tur === 'dini'
                                ? 'var(--success-text)'
                                : 'var(--danger-text)',
                          }}>
                          {tatilBilgi.tur === 'dini' ? 'DT' : 'RT'}
                        </span>
                      ) : (
                        <span />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* SEÇİLİ GÜN DÜZENLEYİCİ + AYLIK ÖZET */}
          <section className="p-card stagger-3">
            {selectedDay && (
              <>
                <div className="p-card-header">
                  <div>
                    <div className="p-card-title">
                      {selectedDay.gun} {AY_ADLARI[ay]}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {selectedDay.gunAdi} · {selectedDay.tarihKisa}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 5 }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={selectedDay.gun <= 1}
                      aria-label="Önceki gün"
                      onClick={() => setSelectedGun((g) => Math.max(1, g - 1))}>
                      <ChevronLeft size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={selectedDay.gun >= days.length}
                      aria-label="Sonraki gün"
                      onClick={() => setSelectedGun((g) => Math.min(days.length, g + 1))}>
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {aktifVeri.resmiTatiller?.[selectedDay.isoTarih] && (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        flexWrap: 'wrap',
                        padding: '8px 10px',
                        borderRadius: 12,
                        background: 'var(--bg-subtle)',
                        border: '1px solid var(--border-hairline)',
                      }}>
                      <span
                        className={`tatil-chip ${aktifVeri.resmiTatiller[selectedDay.isoTarih].tur}`}>
                        {aktifVeri.resmiTatiller[selectedDay.isoTarih].tur === 'dini'
                          ? 'Dini Tatil'
                          : 'Resmi Tatil'}{' '}
                        ·{' '}
                        {aktifVeri.resmiTatiller[selectedDay.isoTarih].sure === 'yarim'
                          ? 'Yarım Gün (3s)'
                          : 'Tam Gün (7,5s)'}
                      </span>
                      <label
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}>
                        <input
                          type="checkbox"
                          checked={selectedDay.tamGun}
                          onChange={(e) =>
                            updateDay(selectedDay.gun, { tamGun: e.target.checked })
                          }
                        />
                        <span>Tam Gün Çalıştım</span>
                      </label>
                    </div>
                  )}

                  <div>
                    <div className="field-label" style={{ marginBottom: 5 }}>
                      Vardiya / Durum Seçimi
                    </div>
                    <div className="shift-options">
                      {VARDIYA_SECENEKLERI.map((opt) => {
                        const active = selectedDay.secim === opt.val;
                        const activeCls = active
                          ? opt.val === 'izin' || opt.val === 'sendika'
                            ? 'selected-izin'
                            : opt.val === 'tatil'
                              ? 'selected-tatil'
                              : 'selected'
                          : '';
                        return (
                          <button
                            key={opt.val}
                            type="button"
                            className={`shift-opt-btn ${activeCls}`}
                            onClick={() => updateDay(selectedDay.gun, { secim: opt.val })}>
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="fields-grid-2">
                    <div className="field-group">
                      <label className="field-label" htmlFor="sel-fmesai">
                        F.mesai (Sa)
                      </label>
                      <input
                        id="sel-fmesai"
                        type="number"
                        step="0.5"
                        min="0"
                        className="input-control num"
                        placeholder="0"
                        value={selectedDay.hamMesai}
                        onFocus={(e) => e.currentTarget.select()}
                        onChange={(e) => updateDay(selectedDay.gun, { hamMesai: e.target.value })}
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label" htmlFor="sel-eksik">
                        Eksik Saat (Sa)
                      </label>
                      <input
                        id="sel-eksik"
                        type="number"
                        step="0.5"
                        min="0"
                        className="input-control num"
                        placeholder="0"
                        value={selectedDay.eksik}
                        onFocus={(e) => e.currentTarget.select()}
                        onChange={(e) => updateDay(selectedDay.gun, { eksik: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="ledger-table">
                    <div className="ledger-row">
                      <span className="ledger-label">Günlük Çalışma</span>
                      <span className="ledger-val">{selectedDay.saatler.calisma} Sa</span>
                    </div>
                    <div className="ledger-row">
                      <span className="ledger-label">Günlük Gece</span>
                      <span className="ledger-val">{selectedDay.saatler.gece} Sa</span>
                    </div>
                    <div className="ledger-row">
                      <span className="ledger-label">Hesaplanan Mesai</span>
                      <span className="ledger-val pos">{selectedDay.saatler.mesai} Sa</span>
                    </div>
                  </div>
                </div>
              </>
            )}

            <div
              style={{
                marginTop: 10,
                paddingTop: 10,
                borderTop: '1px solid var(--border-hairline)',
              }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                  gap: 6,
                  marginBottom: 9,
                }}>
                <div className="tone-violet" style={{ borderRadius: 10, padding: '7px 8px', textAlign: 'center' }}>
                  <div style={{ fontSize: 10, fontWeight: 700, opacity: 0.85 }}>Gece</div>
                  <div className="num" style={{ fontSize: 13, fontWeight: 800 }}>
                    {summary.toplamGece} Sa
                  </div>
                </div>
                <div className="tone-emerald" style={{ borderRadius: 10, padding: '7px 8px', textAlign: 'center' }}>
                  <div style={{ fontSize: 10, fontWeight: 700, opacity: 0.85 }}>F.Mesai</div>
                  <div className="num" style={{ fontSize: 13, fontWeight: 800 }}>
                    {summary.toplamMesai} Sa
                  </div>
                </div>
                <div className="tone-sky" style={{ borderRadius: 10, padding: '7px 8px', textAlign: 'center' }}>
                  <div style={{ fontSize: 10, fontWeight: 700, opacity: 0.85 }}>Çalışma</div>
                  <div className="num" style={{ fontSize: 13, fontWeight: 800 }}>
                    {summary.toplamCalisma} Sa
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                <div className="fields-grid-2">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={handleSaveSchedule}
                    disabled={saving}>
                    <Save size={13} />
                    <span>{saving ? 'Kaydediliyor' : 'Kaydet'}</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={handleExportExcel}>
                    <FileSpreadsheet size={13} />
                    <span>Excel</span>
                  </button>
                </div>
                <button
                  type="button"
                  className="btn btn-success btn-full"
                  onClick={handleTransferToSalary}>
                  <ArrowRightCircle size={15} />
                  <span>Maaş Hesaplamaya Aktar</span>
                </button>
              </div>
            </div>
          </section>
        </>
      ) : (
        <section className="p-card stagger-2" style={{ padding: 0, overflow: 'hidden' }}>
          <div
            style={{
              padding: '12px 14px',
              borderBottom: '1px solid var(--border-hairline)',
              display: 'flex',
              flexDirection: 'column',
              gap: 9,
            }}>
            <div className="segmented-bar" style={{ width: '100%' }}>
              <button
                type="button"
                className={`segmented-btn ${dayFilter === 'all' ? 'active' : ''}`}
                style={{ flex: 1 }}
                onClick={() => setDayFilter('all')}>
                Tüm Günler ({days.length})
              </button>
              <button
                type="button"
                className={`segmented-btn ${dayFilter === 'extras' ? 'active' : ''}`}
                style={{ flex: 1 }}
                onClick={() => setDayFilter('extras')}>
                Mesai / Eksik
              </button>
              <button
                type="button"
                className={`segmented-btn ${dayFilter === 'off' ? 'active' : ''}`}
                style={{ flex: 1 }}
                onClick={() => setDayFilter('off')}>
                İzin &amp; Tatil
              </button>
            </div>

            <div className="p-card-meta num">
              Çalışma: {summary.toplamCalisma} · Gece: {summary.toplamGece} · Mesai:{' '}
              {summary.toplamMesai} Sa
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleSaveSchedule}
                disabled={saving}>
                <Save size={13} />
                <span>{saving ? 'Kaydediliyor...' : 'Kaydet'}</span>
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleExportExcel}>
                <FileSpreadsheet size={13} />
                <span>Excel</span>
              </button>
            </div>
            <button
              type="button"
              className="btn btn-success btn-sm btn-full"
              onClick={handleTransferToSalary}>
              <ArrowRightCircle size={14} />
              <span>Maaş Hesaplamaya Aktar</span>
            </button>
          </div>

          <div>
            {filteredDays.length === 0 ? (
              <div style={{ padding: 28, textAlign: 'center', color: 'var(--text-muted)' }}>
                Seçili filtreye uygun gün bulunamadı.
              </div>
            ) : (
              filteredDays.map((d) => {
                const tatilBilgi = aktifVeri.resmiTatiller?.[d.isoTarih];
                const rowClass = [
                  d.secim === 'izin'
                    ? 'is-izin'
                    : d.secim === 'sendika'
                      ? 'is-sendika'
                      : d.secim === 'tatil'
                        ? 'is-tatil'
                        : '',
                  d.saatler.mesai > 0 ? 'has-mesai' : '',
                  d.saatler.eksik > 0 ? 'has-eksik' : '',
                ]
                  .filter(Boolean)
                  .join(' ');
                return (
                  <div key={d.gun} className={`shift-day-row ${rowClass}`}>
                    <div className="shift-day-top">
                      <div className="shift-day-title">
                        {d.gun}. Gün · {d.gunAdi}
                      </div>
                      <div className="shift-day-sub num">
                        {d.tarihKisa}
                        {d.saatler.mesai > 0 ? ` · +${d.saatler.mesai}m` : ''}
                        {d.saatler.eksik > 0 ? ` · -${d.saatler.eksik}e` : ''}
                      </div>
                    </div>

                    {tatilBilgi && (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          flexWrap: 'wrap',
                        }}>
                        <span className={`tatil-chip ${tatilBilgi.tur}`}>
                          {tatilBilgi.tur === 'dini' ? 'Dini Tatil' : 'Resmi Tatil'} ·{' '}
                          {tatilBilgi.sure === 'yarim' ? 'Yarım Gün (3s)' : 'Tam Gün (7,5s)'}
                        </span>
                        <label
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            fontSize: 11.5,
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}>
                          <input
                            type="checkbox"
                            checked={d.tamGun}
                            onChange={(e) => updateDay(d.gun, { tamGun: e.target.checked })}
                          />
                          <span>Tam Gün Çalıştım</span>
                        </label>
                      </div>
                    )}

                    <div className="shift-options">
                      {VARDIYA_SECENEKLERI.map((opt) => {
                        const active = d.secim === opt.val;
                        const activeCls = active
                          ? opt.val === 'izin' || opt.val === 'sendika'
                            ? 'selected-izin'
                            : opt.val === 'tatil'
                              ? 'selected-tatil'
                              : 'selected'
                          : '';
                        return (
                          <button
                            key={opt.val}
                            type="button"
                            className={`shift-opt-btn ${activeCls}`}
                            onClick={() => updateDay(d.gun, { secim: opt.val })}>
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="shift-extras">
                      <div className="field-group">
                        <span className="field-label">F.mesai (Sa)</span>
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          className="input-control num"
                          placeholder="0"
                          value={d.hamMesai}
                          onChange={(e) => updateDay(d.gun, { hamMesai: e.target.value })}
                        />
                      </div>
                      <div className="field-group">
                        <span className="field-label">Eksik saat (Sa)</span>
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          className="input-control num"
                          placeholder="0"
                          value={d.eksik}
                          onChange={(e) => updateDay(d.gun, { eksik: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      )}

      <RehberModal open={rehberOpen} onClose={() => setRehberOpen(false)} />

      {izinModalOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIzinModalOpen(false);
          }}>
          <div className="modal-card">
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="icon-tile-sm tone-indigo">
                  <CalendarCheck size={14} />
                </span>
                <h3 className="modal-title">Yıllık İzin Bilgileri</h3>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <select
                  aria-label="İzin Yılı"
                  className="select-control num"
                  style={{ minHeight: 32, padding: '4px 8px', width: 78, fontSize: 12 }}
                  value={izinYil}
                  onChange={(e) => {
                    const secYil = Number(e.target.value);
                    setIzinYil(secYil);
                    if (kullanici) loadAnnualLeaveData(kullanici, secYil);
                  }}>
                  {YILLAR.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ minHeight: 32, padding: '4px 8px' }}
                  aria-label="Kapat"
                  onClick={() => setIzinModalOpen(false)}>
                  <X size={14} />
                </button>
              </div>
            </div>

            <div className="output-grid" style={{ marginBottom: 10 }}>
              <div className="output-box" style={{ background: 'var(--warning-soft)' }}>
                <div className="output-label" style={{ color: 'var(--warning-text)' }}>
                  Senelik İzin
                </div>
                <div className="output-val" style={{ color: 'var(--warning-text)' }}>
                  {izinStats.toplamIzin} Gün
                </div>
              </div>
              <div className="output-box" style={{ background: 'var(--primary-soft)' }}>
                <div className="output-label" style={{ color: 'var(--primary-text)' }}>
                  Sendika İzni
                </div>
                <div className="output-val" style={{ color: 'var(--primary-text)' }}>
                  {izinStats.toplamSendika} Gün
                </div>
              </div>
            </div>

            {izinLoading ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 26, gap: 8 }}>
                <div className="spinner" />
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  {izinYil} yılı kayıtları taranıyor...
                </span>
              </div>
            ) : izinError ? (
              <div className="notice-banner error" style={{ marginBottom: 0 }}>
                <span>{izinError}</span>
              </div>
            ) : izinRecords.length === 0 ? (
              <div
                style={{
                  textAlign: 'center',
                  padding: '24px 12px',
                  fontSize: 12.5,
                  color: 'var(--text-muted)',
                  background: 'var(--bg-subtle)',
                  borderRadius: 12,
                }}>
                {izinYil} yılında kayıtlı senelik izin veya sendika izni bulunamadı.
              </div>
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 5,
                  maxHeight: '46dvh',
                  overflowY: 'auto',
                  paddingRight: 2,
                }}>
                {izinRecords.map((k) => {
                  const isSendika = k.tur === 'sendika';
                  return (
                    <div
                      key={`${k.isoTarih}_${k.tur}`}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '7px 10px',
                        borderRadius: 10,
                        background: isSendika ? 'var(--primary-soft)' : 'var(--warning-soft)',
                        borderLeft: `4px solid ${isSendika ? 'var(--primary)' : 'var(--warning)'}`,
                        fontSize: 12,
                      }}>
                      <span style={{ fontWeight: 800, color: 'var(--text-primary)' }} className="num">
                        {k.tarih}{' '}
                        <span
                          style={{
                            fontWeight: 600,
                            fontFamily: 'var(--font-sans)',
                            color: 'var(--text-secondary)',
                          }}>
                          ({k.gunAdi})
                        </span>
                      </span>
                      <span
                        style={{
                          fontWeight: 800,
                          fontSize: 11,
                          color: isSendika ? 'var(--primary-text)' : 'var(--warning-text)',
                        }}>
                        {isSendika ? 'Sendika İzni' : 'Senelik İzin'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-primary btn-full"
                onClick={() => setIzinModalOpen(false)}>
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}

      {pendingDeleteHistoryId && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget && !deletingHistory) setPendingDeleteHistoryId(null);
          }}>
          <div className="modal-card">
            <div className="modal-header">
              <h3 className="modal-title">Silme Onayı</h3>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ minHeight: 30, padding: '4px 8px' }}
                aria-label="Kapat"
                disabled={deletingHistory}
                onClick={() => setPendingDeleteHistoryId(null)}>
                <X size={14} />
              </button>
            </div>
            <p style={{ margin: 0, fontSize: 13.5, color: 'var(--text-secondary)' }}>
              Bu hesaplama kaydını kalıcı olarak silmek istediğinize emin misiniz?
            </p>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setPendingDeleteHistoryId(null)}
                disabled={deletingHistory}>
                İptal
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={confirmDeleteHistory}
                disabled={deletingHistory}>
                {deletingHistory ? 'Siliniyor...' : 'Sil'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function RehberModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}>
      <div className="modal-card">
        <div className="modal-header">
          <h3 className="modal-title">Vardiya Çizelgesi Kullanım Rehberi</h3>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ minHeight: 30, padding: '4px 8px' }}
            aria-label="Kapat"
            onClick={onClose}>
            <X size={14} />
          </button>
        </div>
        <div style={{ fontSize: 13.5, lineHeight: 1.6, color: 'var(--text-secondary)' }}>
          <p>
            BordroApp kişisel vardiya çizelgesine hoş geldiniz. Kayıtlarınız hesabınızla
            senkronize edilir.
          </p>
          <ul style={{ paddingLeft: 18 }}>
            <li>
              <strong>1. Yıl, Ay, Hafta Tatili ve Saat Ücreti:</strong> Üst kısımdan <em>Yıl</em>,{' '}
              <em>Ay</em>, <em>Hafta Tatili</em> ve <em>Saat Ücreti</em> alanlarını ayarlayın.
            </li>
            <li>
              <strong>2. Gece Çalışması ve Tatil/İzin Kuralları:</strong> Hafta tatilleri kırmızı
              işaretlenir ve 7.5 saat çalışılmış sayılır; hafta tatilinde fazla mesai 2 katı (7.5
              saat = 15 saat), eksik saat 2 katı sayılır. İzinli günler sarı görünür ve 7.5 saat
              sayılır. <em>2.Vardiya</em> 4 saat, <em>3.Vardiya</em> 6 saat gece çalışması sayılır;{' '}
              <em>3.Vardiya</em> gününe girilen fazla mesaide 1 saate +1, 2 saate +2, 3 saate +3, 4
              saat ve üzerine +4 saat gece vardiyası eklenir.
            </li>
            <li>
              <strong>3. Takvim &amp; Liste Görünümü:</strong> Takvim üzerinden herhangi bir güne
              tıklayarak sağ panelden hızlıca düzenleme yapabilir, <strong>Kaydet</strong>,{' '}
              <strong>Excel</strong> ve <strong>Maaş Hesaplamaya Aktar</strong> butonlarını
              kullanabilirsiniz.
            </li>
          </ul>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Anladım
          </button>
        </div>
      </div>
    </div>
  );
}
