import { initializeApp, getApps } from 'firebase/app';
import {
  getFirestore,
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc,
  setDoc,
  deleteDoc,
} from 'firebase/firestore';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  updatePassword,
  deleteUser,
  signOut,
} from 'firebase/auth';
import type { AppSettingsData, VardiyaSecim } from '@/lib/bordro';
import type { BordroKayit, NewBordroKayit } from '@/lib/supabase';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyCo4jvLP_6kSD0RS8tE5_qjNTveTQJGMDI',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'bordroapp.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'bordroapp',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'bordroapp.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '495208822576',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:495208822576:web:1c5b9a8e803ef5fcc7baf5',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-6ZRKG9HG9J',
};

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);

export const CACHE_KEY = 'bordroapp_mobil_v16';
export const VARDIYA_OTURUM_KEY = 'bordroapp_vardiya_oturum_v1';
export const VARDIYA_YEREL_KAYIT_KEY = 'bordroapp_vardiya_kayitlari_v1';
export const ADMIN_OTURUM_KEY = 'bordroapp_admin_oturum_v2';

export interface VardiyaKullanici {
  uid: string;
  authUid?: string;
  email: string;
  adSoyad: string;
  kayitTarihi: string;
}

export interface VardiyaGunKayit {
  secim: VardiyaSecim;
  kod?: string;
  calisma?: number;
  mesai?: number;
  hamMesai?: number;
  eksik?: number;
  gece?: number;
  tamGun?: boolean;
}

export interface VardiyaAyBelgesi {
  uid?: string;
  email?: string;
  adSoyad?: string;
  yil: number;
  ay: number;
  haftaTatili: number;
  saatUcreti: number;
  gunler: Record<string, VardiyaGunKayit>;
  guncellemeTarihi?: string;
}

export function kullaniciEpostaCikar(docId: string, data: Record<string, unknown> = {}): string {
  const aday =
    data.email ||
    data.eposta ||
    data.mail ||
    data.userEmail ||
    data.kullaniciEmail ||
    data.kullaniciAdi ||
    data.username ||
    '';
  if (aday && String(aday).trim() !== '') return String(aday).trim();
  if (docId && docId.includes('@')) return docId.trim();
  return '';
}

export function kullaniciAdSoyadCikar(data: Record<string, unknown> = {}): string {
  const aday =
    data.adSoyad ||
    data.ad_soyad ||
    data.fullName ||
    data.name ||
    data.isimSoyisim ||
    data.isim ||
    '';
  return aday ? String(aday).trim() : '';
}

function eskiKayitSifreEslesiyorMu(kayit: Record<string, unknown>, girilenSifre: string): boolean {
  const adaylar = [kayit.sifre, kayit.parola, kayit.password, kayit.pass].filter(
    (v) => v !== undefined && v !== null && String(v).trim() !== '',
  );
  if (adaylar.length === 0) return false;
  return adaylar.some(
    (a) => String(a) === String(girilenSifre) || String(a).trim() === String(girilenSifre).trim(),
  );
}

export function readCachedSettings(): { data: AppSettingsData; savedAt: string } | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.data) return parsed;
  } catch {
    // ignore
  }
  return null;
}

export async function fetchLiveSettings(): Promise<{
  data: AppSettingsData;
  savedAt: string;
  offline: boolean;
}> {
  try {
    const snap = await getDoc(doc(db, 'ayarlar', 'veriler'));
    if (snap.exists()) {
      const freshData = snap.data() as AppSettingsData;
      const savedAt = new Date().toLocaleTimeString('tr-TR', {
        hour: '2-digit',
        minute: '2-digit',
      });
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify({ data: freshData, savedAt }));
      } catch {
        // ignore quota
      }
      return { data: freshData, savedAt, offline: false };
    }
    const cached = readCachedSettings();
    return {
      data: cached?.data || {},
      savedAt: cached?.savedAt || '',
      offline: true,
    };
  } catch {
    const cached = readCachedSettings();
    return {
      data: cached?.data || {},
      savedAt: cached?.savedAt || '',
      offline: true,
    };
  }
}

export async function saveLiveSettings(guncel: AppSettingsData): Promise<string> {
  await setDoc(doc(db, 'ayarlar', 'veriler'), guncel, { merge: true });
  const savedAt = new Date().toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ data: guncel, savedAt }));
  } catch {
    // ignore
  }
  return savedAt;
}

async function eskiFirestoreKullaniciBul(
  email: string,
): Promise<(Record<string, unknown> & { uid: string; email: string; adSoyad: string }) | null> {
  const kucuk = String(email || '').trim().toLowerCase();
  if (!kucuk) return null;
  try {
    const snap = await getDocs(
      query(collection(db, 'vardiya_kullanicilar'), where('email', '==', kucuk)),
    );
    if (!snap.empty) {
      const d = snap.docs[0];
      const raw = d.data() || {};
      return {
        ...raw,
        uid: d.id,
        email: kullaniciEpostaCikar(d.id, raw) || kucuk,
        adSoyad: kullaniciAdSoyadCikar(raw),
      };
    }
  } catch {
    // fallback to full scan
  }
  try {
    const tum = await getDocs(collection(db, 'vardiya_kullanicilar'));
    let bulunan: (Record<string, unknown> & { uid: string; email: string; adSoyad: string }) | null =
      null;
    tum.forEach((docSnap) => {
      if (bulunan) return;
      const data = docSnap.data() || {};
      const ep = kullaniciEpostaCikar(docSnap.id, data).toLowerCase();
      if (ep === kucuk || String(docSnap.id).toLowerCase() === kucuk) {
        bulunan = {
          ...data,
          uid: docSnap.id,
          email: ep || kucuk,
          adSoyad: kullaniciAdSoyadCikar(data),
        };
      }
    });
    return bulunan;
  } catch {
    return null;
  }
}

function normalizeKullanici(obj: {
  uid?: string;
  authUid?: string;
  email?: string;
  adSoyad?: string;
  kayitTarihi?: unknown;
}): VardiyaKullanici {
  const rawTarih = obj.kayitTarihi ? String(obj.kayitTarihi) : '';
  const tarihEtiket =
    rawTarih && !Number.isNaN(Date.parse(rawTarih))
      ? new Date(rawTarih).toLocaleDateString('tr-TR')
      : rawTarih || new Date().toLocaleDateString('tr-TR');

  return {
    uid: obj.uid || obj.email || 'user',
    authUid: obj.authUid || '',
    email: obj.email || '',
    adSoyad: obj.adSoyad || obj.email || 'Kullanıcı',
    kayitTarihi: tarihEtiket,
  };
}

export function readStoredSession(): VardiyaKullanici | null {
  try {
    const raw = localStorage.getItem(VARDIYA_OTURUM_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as VardiyaKullanici;
    if (parsed && (parsed.uid || parsed.email)) return parsed;
  } catch {
    // ignore
  }
  return null;
}

export function persistSession(user: VardiyaKullanici | null): void {
  if (!user) {
    localStorage.removeItem(VARDIYA_OTURUM_KEY);
  } else {
    localStorage.setItem(VARDIYA_OTURUM_KEY, JSON.stringify(user));
  }
}

export async function loginVardiyaUser(emailRaw: string, sifre: string): Promise<VardiyaKullanici> {
  const email = emailRaw.trim().toLowerCase();
  try {
    const cred = await signInWithEmailAndPassword(auth, email, sifre);
    const mevcutDoc = await eskiFirestoreKullaniciBul(email);
    const oturumObj = normalizeKullanici({
      uid: (mevcutDoc && mevcutDoc.uid) || cred.user.uid,
      authUid: cred.user.uid,
      email,
      adSoyad:
        (mevcutDoc && mevcutDoc.adSoyad) || cred.user.displayName || email.split('@')[0],
      kayitTarihi: (mevcutDoc && mevcutDoc.olusturulmaTarihi) || '',
    });
    try {
      await setDoc(
        doc(db, 'vardiya_kullanicilar', oturumObj.uid),
        {
          email,
          adSoyad: oturumObj.adSoyad,
          authUid: cred.user.uid,
          sonGirisTarihi: new Date().toISOString(),
        },
        { merge: true },
      );
    } catch {
      // ignore non-critical profile sync error
    }
    persistSession(oturumObj);
    return oturumObj;
  } catch {
    const eskiUser = await eskiFirestoreKullaniciBul(email);
    if (eskiUser && eskiKayitSifreEslesiyorMu(eskiUser, sifre)) {
      try {
        await createUserWithEmailAndPassword(auth, email, sifre);
      } catch {
        // ignore if already migrated
      }
      const oturumObj = normalizeKullanici({
        uid: eskiUser.uid,
        email,
        adSoyad: eskiUser.adSoyad || email.split('@')[0],
        kayitTarihi: eskiUser.olusturulmaTarihi || '',
      });
      persistSession(oturumObj);
      return oturumObj;
    }
    throw new Error('E-posta veya parola hatalı!');
  }
}

export async function registerVardiyaUser(
  adSoyad: string,
  emailRaw: string,
  sifre: string,
): Promise<VardiyaKullanici> {
  const email = emailRaw.trim().toLowerCase();
  const cred = await createUserWithEmailAndPassword(auth, email, sifre);
  const docId = email.replace(/[^a-zA-Z0-9._-]/g, '_');
  const yeniKayit = {
    adSoyad: adSoyad.trim(),
    email,
    authUid: cred.user.uid,
    aydinlatmaOnay: true,
    olusturulmaTarihi: new Date().toISOString(),
  };
  await setDoc(doc(db, 'vardiya_kullanicilar', docId), yeniKayit, { merge: true });
  const oturumObj = normalizeKullanici({
    uid: docId,
    authUid: cred.user.uid,
    email,
    adSoyad: yeniKayit.adSoyad,
    kayitTarihi: yeniKayit.olusturulmaTarihi,
  });
  persistSession(oturumObj);
  return oturumObj;
}

export async function resetVardiyaPassword(emailRaw: string): Promise<void> {
  const email = emailRaw.trim().toLowerCase();
  await sendPasswordResetEmail(auth, email);
}

export async function changeVardiyaPassword(yeniSifre: string): Promise<void> {
  if (!auth.currentUser) {
    throw new Error('Şifre güncellemek için aktif oturum gerekli. Lütfen yeniden giriş yapın.');
  }
  await updatePassword(auth.currentUser, yeniSifre);
}

export async function logoutVardiyaUser(): Promise<void> {
  try {
    await signOut(auth);
  } catch {
    // ignore
  }
  persistSession(null);
}

export async function deleteVardiyaAccount(kullanici: VardiyaKullanici): Promise<void> {
  const hedefEmail = String(kullanici.email || '').trim().toLowerCase();
  const hedefUid = String(kullanici.uid || '').trim().toLowerCase();

  try {
    const kayitlarSnap = await getDocs(collection(db, 'vardiya_kayitlari'));
    const silmeIslemleri: Promise<void>[] = [];
    kayitlarSnap.forEach((docSnap) => {
      const d = docSnap.data() || {};
      const kEmail = kullaniciEpostaCikar(docSnap.id, d).toLowerCase();
      const kUid = String(d.uid || d.userId || '').trim().toLowerCase();
      if (
        (hedefEmail && (kEmail === hedefEmail || docSnap.id.toLowerCase().includes(hedefEmail))) ||
        (hedefUid && (kUid === hedefUid || docSnap.id.toLowerCase().includes(hedefUid)))
      ) {
        silmeIslemleri.push(deleteDoc(doc(db, 'vardiya_kayitlari', docSnap.id)));
      }
    });
    await Promise.allSettled(silmeIslemleri);
  } catch {
    // ignore
  }

  try {
    const userSnap = await getDocs(collection(db, 'vardiya_kullanicilar'));
    const userSilmeleri: Promise<void>[] = [];
    userSnap.forEach((docSnap) => {
      const d = docSnap.data() || {};
      const uEmail = kullaniciEpostaCikar(docSnap.id, d).toLowerCase();
      if (
        (hedefEmail && uEmail === hedefEmail) ||
        (hedefUid && docSnap.id.toLowerCase() === hedefUid)
      ) {
        userSilmeleri.push(deleteDoc(doc(db, 'vardiya_kullanicilar', docSnap.id)));
      }
    });
    await Promise.allSettled(userSilmeleri);
  } catch {
    // ignore
  }

  try {
    const yerelRaw = JSON.parse(localStorage.getItem(VARDIYA_YEREL_KAYIT_KEY) || '{}') as Record<
      string,
      unknown
    >;
    Object.keys(yerelRaw).forEach((anahtar) => {
      if (
        (hedefEmail && anahtar.toLowerCase().includes(hedefEmail)) ||
        (hedefUid && anahtar.toLowerCase().includes(hedefUid))
      ) {
        delete yerelRaw[anahtar];
      }
    });
    localStorage.setItem(VARDIYA_YEREL_KAYIT_KEY, JSON.stringify(yerelRaw));
  } catch {
    // ignore
  }

  if (auth.currentUser) {
    try {
      await deleteUser(auth.currentUser);
    } catch {
      try {
        await signOut(auth);
      } catch {
        // ignore
      }
    }
  }
  persistSession(null);
}

export function vardiyaBelgeIdAdaylariAl(
  kullanici: VardiyaKullanici,
  yil: number,
  ay: number,
): string[] {
  const yilStr = String(yil);
  const ayHam = String(ay);
  const ayPad = ayHam.padStart(2, '0');
  const adaylar: string[] = [];
  if (kullanici.uid) {
    adaylar.push(`${kullanici.uid}_${yilStr}_${ayPad}`);
    adaylar.push(`${encodeURIComponent(kullanici.uid)}_${yilStr}_${ayPad}`);
    adaylar.push(`${kullanici.uid}_${yilStr}_${ayHam}`);
  }
  if (kullanici.email) {
    const em = String(kullanici.email).trim().toLowerCase();
    const safeEm = em.replace(/[^a-zA-Z0-9._-]/g, '_');
    adaylar.push(`${em}_${yilStr}_${ayPad}`);
    adaylar.push(`${safeEm}_${yilStr}_${ayPad}`);
    adaylar.push(`${em}_${yilStr}_${ayHam}`);
    adaylar.push(`${safeEm}_${yilStr}_${ayHam}`);
  }
  return [...new Set(adaylar)];
}

export function belgeGunMapCikar(rawData: unknown): Record<string, VardiyaGunKayit> | null {
  if (!rawData || typeof rawData !== 'object') return null;
  const obj = rawData as Record<string, unknown>;
  const adayMap = obj.gunler || obj.days || obj.kayitlar || obj.vardiya || null;
  if (adayMap && typeof adayMap === 'object' && !Array.isArray(adayMap)) {
    return adayMap as Record<string, VardiyaGunKayit>;
  }
  const gunKeys = Object.keys(obj).filter((k) => /^\d{1,2}$/.test(k));
  if (gunKeys.length > 0) {
    const map: Record<string, VardiyaGunKayit> = {};
    gunKeys.forEach((k) => {
      map[k] = obj[k] as VardiyaGunKayit;
    });
    return map;
  }
  return null;
}

export function readLocalShiftDoc(adayIdler: string[]): Record<string, unknown> | null {
  try {
    const depo = JSON.parse(localStorage.getItem(VARDIYA_YEREL_KAYIT_KEY) || '{}') as Record<
      string,
      Record<string, unknown>
    >;
    for (const id of adayIdler) {
      if (depo[id]) return depo[id];
    }
  } catch {
    // ignore
  }
  return null;
}

export function writeLocalShiftDoc(belgeId: string, veriObj: unknown): void {
  try {
    const depo = JSON.parse(localStorage.getItem(VARDIYA_YEREL_KAYIT_KEY) || '{}') as Record<
      string,
      unknown
    >;
    depo[belgeId] = veriObj;
    localStorage.setItem(VARDIYA_YEREL_KAYIT_KEY, JSON.stringify(depo));
  } catch {
    // ignore
  }
}

export async function loadShiftMonthFromCloud(
  kullanici: VardiyaKullanici,
  yil: number,
  ay: number,
): Promise<{ belge: Record<string, unknown> | null; gunler: Record<string, VardiyaGunKayit> | null }> {
  const adayIdler = vardiyaBelgeIdAdaylariAl(kullanici, yil, ay);

  for (const belgeId of adayIdler) {
    const snap = await getDoc(doc(db, 'vardiya_kayitlari', belgeId));
    if (snap.exists()) {
      const raw = snap.data() as Record<string, unknown>;
      const extracted = belgeGunMapCikar(raw);
      if (extracted) {
        writeLocalShiftDoc(belgeId, raw);
        return { belge: raw, gunler: extracted };
      }
    }
  }

  const tumKayitlarSnap = await getDocs(collection(db, 'vardiya_kayitlari'));
  const hedefEmail = String(kullanici.email || '').trim().toLowerCase();
  const hedefUid = String(kullanici.uid || '').trim().toLowerCase();

  let bulunanBelge: Record<string, unknown> | null = null;
  let bulunanGunler: Record<string, VardiyaGunKayit> | null = null;

  tumKayitlarSnap.forEach((docSnap) => {
    if (bulunanGunler) return;
    const d = docSnap.data() || {};
    const kayitYil = parseInt(String(d.yil ?? d.year ?? yil), 10);
    const kayitAy = parseInt(String(d.ay ?? d.month ?? ay), 10);
    const kayitEmail = kullaniciEpostaCikar(docSnap.id, d).toLowerCase();
    const kayitUid = String(d.uid || d.userId || d.kullaniciId || '').trim().toLowerCase();
    const kullaniciEslesiyor =
      (hedefEmail && kayitEmail === hedefEmail) ||
      (hedefUid && kayitUid === hedefUid) ||
      (hedefEmail && docSnap.id.toLowerCase().includes(hedefEmail)) ||
      (hedefUid && docSnap.id.toLowerCase().includes(hedefUid));
    if (kullaniciEslesiyor && kayitYil === yil && kayitAy === ay) {
      const extracted = belgeGunMapCikar(d);
      if (extracted) {
        bulunanBelge = d;
        bulunanGunler = extracted;
        writeLocalShiftDoc(docSnap.id, d);
      }
    }
  });

  return { belge: bulunanBelge, gunler: bulunanGunler };
}

export async function saveShiftMonthToCloud(
  kullanici: VardiyaKullanici,
  belge: VardiyaAyBelgesi,
): Promise<{ cloudSaved: boolean; error?: string }> {
  const adayIdler = vardiyaBelgeIdAdaylariAl(kullanici, belge.yil, belge.ay);
  const anaBelgeId =
    adayIdler[0] ||
    `${encodeURIComponent(kullanici.email || 'user')}_${belge.yil}_${String(belge.ay).padStart(2, '0')}`;

  writeLocalShiftDoc(anaBelgeId, belge);

  try {
    const yazmaPromise = setDoc(doc(db, 'vardiya_kayitlari', anaBelgeId), belge, { merge: true });
    const zamanAsimiPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Bağlantı zaman aşımına uğradı.')), 10000),
    );
    await Promise.race([yazmaPromise, zamanAsimiPromise]);
    return { cloudSaved: true };
  } catch (err) {
    return {
      cloudSaved: false,
      error: err instanceof Error ? err.message : 'Bilinmeyen hata',
    };
  }
}

function belgeAdminKimligiEslesiyorMu(
  docId: string,
  data: Record<string, unknown>,
  girilenKadi: string,
  girilenSifre: string,
): boolean {
  const kadiAdaylari = [
    data.kullaniciAdi,
    data.kullanici_adi,
    data.username,
    data.kadi,
    data.user,
    data.ad,
    data.email,
    data.eposta,
    docId,
  ]
    .filter((v) => v !== undefined && v !== null && String(v).trim() !== '')
    .map((v) => String(v).trim().toLowerCase());

  const sifreAdaylari = [data.sifre, data.parola, data.password, data.pass, data.pin]
    .filter((v) => v !== undefined && v !== null && String(v).trim() !== '')
    .map((v) => String(v).trim());

  const kadiUyumlu =
    kadiAdaylari.length === 0 || kadiAdaylari.includes(girilenKadi.trim().toLowerCase());
  const sifreUyumlu = sifreAdaylari.includes(girilenSifre.trim());
  return kadiUyumlu && sifreUyumlu;
}

export async function loginAdmin(kadi: string, sifre: string): Promise<boolean> {
  let yetkiliMi = false;
  const adminsSnap = await getDocs(collection(db, 'admins'));
  adminsSnap.forEach((docSnap) => {
    if (yetkiliMi) return;
    if (belgeAdminKimligiEslesiyorMu(docSnap.id, docSnap.data() || {}, kadi, sifre)) {
      yetkiliMi = true;
    }
  });

  if (!yetkiliMi) {
    const yoneticiSnap = await getDoc(doc(db, 'ayarlar', 'yonetici'));
    if (yoneticiSnap.exists()) {
      if (belgeAdminKimligiEslesiyorMu(yoneticiSnap.id, yoneticiSnap.data() || {}, kadi, sifre)) {
        yetkiliMi = true;
      }
    }
  }

  if (yetkiliMi) {
    sessionStorage.setItem(ADMIN_OTURUM_KEY, '1');
  }
  return yetkiliMi;
}

export interface AdminUserItem {
  adSoyad: string;
  email: string;
  tarih: string;
  kaynak: string;
}

export async function fetchAdminUsers(): Promise<{
  users: AdminUserItem[];
  note?: string;
}> {
  const kullaniciMap = new Map<string, AdminUserItem>();
  let note: string | undefined;

  try {
    const snap = await getDocs(collection(db, 'vardiya_kullanicilar'));
    snap.forEach((docSnap) => {
      const u = docSnap.data() || {};
      const ep = kullaniciEpostaCikar(docSnap.id, u) || docSnap.id;
      const adSoyad = kullaniciAdSoyadCikar(u) || '-';
      const key = String(ep).trim().toLowerCase();
      const hamTarih = u.olusturulmaTarihi || u.sonGirisTarihi || u.createdAt || u.tarih || '';
      const tarih =
        hamTarih && !Number.isNaN(Date.parse(String(hamTarih)))
          ? new Date(String(hamTarih)).toLocaleDateString('tr-TR')
          : typeof hamTarih === 'string' && hamTarih
            ? hamTarih
            : '-';
      kullaniciMap.set(key, { adSoyad, email: ep, tarih, kaynak: 'vardiya_kullanicilar' });
    });
  } catch (err) {
    note = err instanceof Error ? err.message : 'Kullanıcılar okunamadı';
  }

  try {
    const kayitSnap = await getDocs(collection(db, 'vardiya_kayitlari'));
    kayitSnap.forEach((docSnap) => {
      const k = docSnap.data() || {};
      const ep = kullaniciEpostaCikar('', k) || String(k.uid || k.userId || '');
      const adSoyad = kullaniciAdSoyadCikar(k);
      if (ep) {
        const key = String(ep).trim().toLowerCase();
        const mevcut = kullaniciMap.get(key);
        const hamTarih = k.guncellemeTarihi || k.updatedAt || k.tarih || '';
        const tarih =
          hamTarih && !Number.isNaN(Date.parse(String(hamTarih)))
            ? new Date(String(hamTarih)).toLocaleDateString('tr-TR')
            : '-';
        if (!mevcut) {
          kullaniciMap.set(key, {
            adSoyad: adSoyad || '-',
            email: ep,
            tarih,
            kaynak: 'vardiya_kayitlari',
          });
        } else if (mevcut.adSoyad === '-' && adSoyad) {
          mevcut.adSoyad = adSoyad;
        }
      }
    });
  } catch {
    // ignore
  }

  return { users: Array.from(kullaniciMap.values()), note };
}

// --- MESAJLAR (GENEL & YÖNETİCİYE ÖZEL) ---
export interface AppMessageItem {
  id: string;
  adSoyad: string;
  email?: string;
  konu?: string;
  mesaj: string;
  tarih: string;
}

export async function fetchPublicMessages(): Promise<AppMessageItem[]> {
  const snap = await getDocs(collection(db, 'mesajlar'));
  const liste: AppMessageItem[] = [];
  snap.forEach((d) => {
    const data = d.data() || {};
    liste.push({
      id: d.id,
      adSoyad: String(data.adSoyad || 'İsimsiz'),
      email: data.email ? String(data.email) : undefined,
      mesaj: String(data.mesaj || ''),
      tarih: String(data.tarih || ''),
    });
  });
  liste.sort((a, b) => b.tarih.localeCompare(a.tarih));
  return liste;
}

export async function sendPublicMessage(payload: {
  adSoyad: string;
  email?: string;
  mesaj: string;
}): Promise<void> {
  const id = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  await setDoc(doc(db, 'mesajlar', id), {
    adSoyad: payload.adSoyad.trim(),
    email: (payload.email || '').trim(),
    mesaj: payload.mesaj.trim(),
    tarih: new Date().toISOString(),
  });
}

export async function deletePublicMessage(id: string): Promise<void> {
  await deleteDoc(doc(db, 'mesajlar', id));
}

export async function fetchAdminPrivateMessages(): Promise<AppMessageItem[]> {
  const snap = await getDocs(collection(db, 'yonetici_mesajlari'));
  const liste: AppMessageItem[] = [];
  snap.forEach((d) => {
    const data = d.data() || {};
    liste.push({
      id: d.id,
      adSoyad: String(data.adSoyad || 'İsimsiz'),
      email: data.email ? String(data.email) : undefined,
      konu: data.konu ? String(data.konu) : undefined,
      mesaj: String(data.mesaj || ''),
      tarih: String(data.tarih || ''),
    });
  });
  liste.sort((a, b) => b.tarih.localeCompare(a.tarih));
  return liste;
}

export async function sendPrivateAdminMessage(payload: {
  adSoyad: string;
  email?: string;
  konu?: string;
  mesaj: string;
}): Promise<void> {
  const id = `adm_msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  await setDoc(doc(db, 'yonetici_mesajlari', id), {
    adSoyad: payload.adSoyad.trim(),
    email: (payload.email || '').trim(),
    konu: (payload.konu || '').trim(),
    mesaj: payload.mesaj.trim(),
    tarih: new Date().toISOString(),
  });
}

export async function deletePrivateAdminMessage(id: string): Promise<void> {
  await deleteDoc(doc(db, 'yonetici_mesajlari', id));
}

// --- KULLANICIYA ÖZEL HESAPLAMA GEÇMİŞİ ---
function userHistoryKey(kullanici: VardiyaKullanici): string {
  const raw = (kullanici.email || kullanici.uid || 'user').trim().toLowerCase();
  return raw.replace(/[^a-zA-Z0-9._-]/g, '_');
}

function readLocalUserHistory(userKey: string): BordroKayit[] {
  try {
    const raw = localStorage.getItem(`bordroapp_gecmis_v1_${userKey}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BordroKayit[]) : [];
  } catch {
    return [];
  }
}

function writeLocalUserHistory(userKey: string, records: BordroKayit[]): void {
  try {
    localStorage.setItem(`bordroapp_gecmis_v1_${userKey}`, JSON.stringify(records));
  } catch {
    // ignore quota
  }
}

export async function fetchUserBordroHistory(
  kullanici: VardiyaKullanici,
): Promise<BordroKayit[]> {
  const userKey = userHistoryKey(kullanici);
  const localRecords = readLocalUserHistory(userKey);
  const hedefEmail = String(kullanici.email || '').trim().toLowerCase();
  const hedefUid = String(kullanici.uid || '').trim().toLowerCase();

  try {
    const snap = await getDocs(
      query(collection(db, 'bordro_gecmis'), where('userKey', '==', userKey)),
    );
    const cloudList: BordroKayit[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data() || {};
      const recEmail = String(d.email || '').trim().toLowerCase();
      const recUid = String(d.uid || '').trim().toLowerCase();
      if (
        String(d.userKey || '') === userKey ||
        (hedefEmail && recEmail === hedefEmail) ||
        (hedefUid && recUid === hedefUid)
      ) {
        cloudList.push({
          ...(d as BordroKayit),
          id: docSnap.id,
        });
      }
    });
    if (cloudList.length > 0) {
      cloudList.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
      writeLocalUserHistory(userKey, cloudList);
      return cloudList;
    }
  } catch {
    // fallback to local user cache
  }

  return localRecords.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
}

export async function saveUserBordroRecord(
  kullanici: VardiyaKullanici,
  record: NewBordroKayit,
): Promise<{ record: BordroKayit; cloudSaved: boolean }> {
  const userKey = userHistoryKey(kullanici);
  const id = `${userKey}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const created_at = new Date().toISOString();
  const fullRecord: BordroKayit = {
    ...record,
    id,
    created_at,
  };

  const existing = readLocalUserHistory(userKey);
  writeLocalUserHistory(userKey, [fullRecord, ...existing]);

  try {
    await setDoc(doc(db, 'bordro_gecmis', id), {
      ...fullRecord,
      userKey,
      uid: kullanici.uid || '',
      email: (kullanici.email || '').trim().toLowerCase(),
    });
    return { record: fullRecord, cloudSaved: true };
  } catch {
    return { record: fullRecord, cloudSaved: false };
  }
}

export async function deleteUserBordroRecord(
  kullanici: VardiyaKullanici,
  id: string,
): Promise<void> {
  const userKey = userHistoryKey(kullanici);
  const existing = readLocalUserHistory(userKey);
  writeLocalUserHistory(
    userKey,
    existing.filter((r) => r.id !== id),
  );
  try {
    await deleteDoc(doc(db, 'bordro_gecmis', id));
  } catch {
    // ignore if offline / local only
  }
}

export interface AnnualLeaveRecord {
  isoTarih: string;
  tarih: string;
  gunAdi: string;
  ay: number;
  gun: number;
  tur: 'izin' | 'sendika';
}

const LEAVE_GUN_ADLARI = [
  'Pazar',
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi',
];

export async function loadUserAnnualLeaveRecords(
  kullanici: VardiyaKullanici,
  yil: number,
  liveMonthOverride?: {
    ay: number;
    days: { gun: number; secim: VardiyaSecim }[];
  },
): Promise<{
  kayitlar: AnnualLeaveRecord[];
  toplamIzin: number;
  toplamSendika: number;
}> {
  const aylar = Array.from({ length: 12 }, (_, i) => i + 1);
  const sonuclar = await Promise.all(
    aylar.map(async (ay) => {
      if (liveMonthOverride && liveMonthOverride.ay === ay) {
        const gunMap: Record<string, VardiyaGunKayit> = {};
        liveMonthOverride.days.forEach((d) => {
          gunMap[d.gun] = { secim: d.secim };
        });
        return { ay, gunler: gunMap };
      }

      const adayIdler = vardiyaBelgeIdAdaylariAl(kullanici, yil, ay);
      for (const belgeId of adayIdler) {
        try {
          const snap = await getDoc(doc(db, 'vardiya_kayitlari', belgeId));
          if (snap.exists()) {
            const extracted = belgeGunMapCikar(snap.data());
            if (extracted) return { ay, gunler: extracted };
          }
        } catch {
          // ignore and try next candidate
        }
      }

      const localDoc = readLocalShiftDoc(adayIdler);
      const localGunler = localDoc ? belgeGunMapCikar(localDoc) : null;
      return { ay, gunler: localGunler };
    }),
  );

  const kayitlar: AnnualLeaveRecord[] = [];
  let toplamIzin = 0;
  let toplamSendika = 0;

  sonuclar.forEach(({ ay, gunler }) => {
    if (!gunler) return;
    const gunSayisi = new Date(yil, ay, 0).getDate();
    const ayPad = String(ay).padStart(2, '0');
    for (let g = 1; g <= gunSayisi; g++) {
      const gPad = String(g).padStart(2, '0');
      const d = (gunler[g] || gunler[String(g)] || gunler[gPad]) as
        | (Partial<VardiyaGunKayit> & { kod?: string })
        | undefined;
      if (!d) continue;
      const sec = d.secim || '';
      const kod = d.kod || '';
      let tur: 'izin' | 'sendika' | null = null;
      if (sec === 'sendika' || kod === 'Sİ') {
        tur = 'sendika';
        toplamSendika++;
      } else if (sec === 'izin' || (kod && ['Yİ', 'Mİ', 'Üİ', 'R'].includes(kod))) {
        tur = 'izin';
        toplamIzin++;
      }
      if (tur) {
        const dt = new Date(yil, ay - 1, g);
        kayitlar.push({
          isoTarih: `${yil}-${ayPad}-${gPad}`,
          tarih: `${gPad}.${ayPad}.${yil}`,
          gunAdi: LEAVE_GUN_ADLARI[dt.getDay()],
          ay,
          gun: g,
          tur,
        });
      }
    }
  });

  kayitlar.sort((a, b) => a.isoTarih.localeCompare(b.isoTarih));
  return { kayitlar, toplamIzin, toplamSendika };
}



