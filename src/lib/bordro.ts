export const DAMGA_VERGISI_ORANI = 0.00759;

export interface AyBilgisi {
  ad: string;
  gun: number;
  gv: number;
  dv: number;
}

export const AY_VERILERI: Record<number, AyBilgisi> = {
  1: { ad: 'Ocak', gun: 31, gv: 4211.33, dv: 250.7 },
  2: { ad: 'Şubat', gun: 28, gv: 4211.33, dv: 250.7 },
  3: { ad: 'Mart', gun: 31, gv: 4211.33, dv: 250.7 },
  4: { ad: 'Nisan', gun: 30, gv: 4211.33, dv: 250.7 },
  5: { ad: 'Mayıs', gun: 31, gv: 4211.33, dv: 250.7 },
  6: { ad: 'Haziran', gun: 30, gv: 4211.33, dv: 250.7 },
  7: { ad: 'Temmuz', gun: 31, gv: 4537.75, dv: 250.7 },
  8: { ad: 'Ağustos', gun: 31, gv: 5615.1, dv: 250.7 },
  9: { ad: 'Eylül', gun: 30, gv: 5615.1, dv: 250.7 },
  10: { ad: 'Ekim', gun: 31, gv: 5615.1, dv: 250.7 },
  11: { ad: 'Kasım', gun: 30, gv: 5615.1, dv: 250.7 },
  12: { ad: 'Aralık', gun: 31, gv: 5615.1, dv: 250.7 },
};

export const AY_ADLARI: Record<number, string> = Object.fromEntries(
  Object.entries(AY_VERILERI).map(([k, v]) => [Number(k), v.ad]),
);

export const ENF_AYLAR = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];

export interface SosyalTanim {
  id: string;
  adi: string;
}

export const SOSYAL_TANIMLAR: SosyalTanim[] = [
  { id: 'servis', adi: 'Servis Ücreti' },
  { id: 'ram_bayrami', adi: 'Ramazan Bayramı' },
  { id: 'kur_bayrami', adi: 'Kurban Bayramı' },
  { id: 'yakacak', adi: 'Yakacak Yardımı' },
  { id: 'yillik_izin', adi: 'Yıllık İzin' },
  { id: 'ana_ilkokul', adi: 'Ana - İlkokul' },
  { id: 'ortaogretim', adi: 'Ortaöğretim' },
  { id: 'lise', adi: 'Lise' },
  { id: 'universite', adi: 'Üniversite' },
  { id: 'evlenme', adi: 'Evlenme Yardımı' },
  { id: 'dogum', adi: 'Doğum Yardımı' },
  { id: 'olum_kendi', adi: 'Ölüm (Kendi)' },
  { id: 'olum_yakin', adi: 'Ölüm (Yakın)' },
  { id: 'gece_zammi', adi: 'Gece Zammı Ücreti' },
];

export interface VergiDilimi {
  limit: number;
  oran: number;
  etiket: string;
}

export const VARSAYILAN_DILIMLER: VergiDilimi[] = [
  { limit: 190000, oran: 0.15, etiket: '%15' },
  { limit: 400000, oran: 0.2, etiket: '%20' },
  { limit: 1500000, oran: 0.27, etiket: '%27' },
  { limit: Infinity, oran: 0.35, etiket: '%35' },
];

export interface ResmiTatilItem {
  sure: 'tam' | 'yarim';
  tur: 'resmi' | 'dini';
}

export interface AppSettingsData {
  duyuru1?: string;
  duyuru2?: string;
  duyuru3?: string;
  duyuruRenk1?: string;
  duyuruRenk2?: string;
  duyuruRenk3?: string;
  duyuruFoto?: string;
  popAktif?: string;
  popBaslik?: string;
  popMetin?: string;
  resmiTatiller?: Record<string, ResmiTatilItem>;
  yil1?: string;
  yil2?: string;
  sosyal?: Record<string, { _yil1?: string; _yil2?: string }>;
  enflasyon?: Record<string | number, string>;
  enflasyonSene?: string;
  formuller?: {
    asgariUcret?: string | number;
    geceCalismaSaatUcreti?: string | number;
    gelirVergisiOranlari?: { d1?: number; d2?: number; d3?: number; d4?: number };
    gelirVergisiSinirlari?: { s1?: number; s2?: number; s3?: number };
    aylikIstisnalar?: Record<
      string,
      { gelirVergisiIstisnasi?: number; damgaVergisiIstisnasi?: number }
    >;
  };
}

export function sayiParse(val: unknown): number {
  if (val === undefined || val === null || val === '') return NaN;
  let str = String(val).trim().replace(/\s+/g, '');
  if (str.includes(',') && str.includes('.')) {
    str = str.replace(/\./g, '').replace(',', '.');
  } else if (str.includes(',')) {
    str = str.replace(',', '.');
  }
  const num = parseFloat(str);
  return Number.isFinite(num) ? num : NaN;
}

export function formatTL(n: number): string {
  return (
    n.toLocaleString('tr-TR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }) + ' TL'
  );
}

export function f2(n: number): string {
  return n.toLocaleString('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export const formatNumber = f2;

export function otomatikAyGetir(): number {
  const simdi = new Date();
  let ay = simdi.getMonth() + 1;
  const gun = simdi.getDate();
  if (gun <= 5) {
    ay -= 1;
    if (ay < 1) ay = 12;
  }
  return ay;
}

export function geceBirimUcretiAl(aktifVeri: AppSettingsData): {
  tutar: number;
  kaynak: 'panel' | 'varsayılan';
} {
  const formul = aktifVeri.formuller || {};
  const panelDegeri = sayiParse(formul.geceCalismaSaatUcreti);
  if (!Number.isNaN(panelDegeri) && panelDegeri >= 0) {
    return { tutar: panelDegeri, kaynak: 'panel' };
  }
  return { tutar: 30, kaynak: 'varsayılan' };
}

export function ayIstisnalariAl(
  ayNum: number,
  aktifVeri: AppSettingsData,
): { gv: number; dv: number } {
  const ayIdx = String(ayNum - 1);
  const varsayilan = AY_VERILERI[ayNum] || { gv: 0, dv: 0 };
  const formul = aktifVeri.formuller || {};
  const aylikMap = formul.aylikIstisnalar || {};
  const kayit = aylikMap[ayIdx] || aylikMap[Number(ayIdx)] || {};
  const panelGv = sayiParse(kayit.gelirVergisiIstisnasi);
  const panelDv = sayiParse(kayit.damgaVergisiIstisnasi);
  return {
    gv: !Number.isNaN(panelGv) ? panelGv : varsayilan.gv,
    dv: !Number.isNaN(panelDv) ? panelDv : varsayilan.dv,
  };
}

export function aktifVergiDilimleriAl(aktifVeri: AppSettingsData): VergiDilimi[] {
  const formul = aktifVeri.formuller || {};
  const oranlar = formul.gelirVergisiOranlari || {};
  const sinirlar = formul.gelirVergisiSinirlari || {};
  const o1 = sayiParse(oranlar.d1);
  const o2 = sayiParse(oranlar.d2);
  const o3 = sayiParse(oranlar.d3);
  const o4 = sayiParse(oranlar.d4);
  const s1 = sayiParse(sinirlar.s1);
  const s2 = sayiParse(sinirlar.s2);
  const s3 = sayiParse(sinirlar.s3);
  const panelVar = ![o1, o2, o3, o4, s1, s2, s3].some(Number.isNaN);
  if (!panelVar) {
    return VARSAYILAN_DILIMLER;
  }
  return [
    { limit: s1, oran: o1 / 100, etiket: `%${o1}` },
    { limit: Math.max(s1, s2), oran: o2 / 100, etiket: `%${o2}` },
    { limit: Math.max(s1, s2, s3), oran: o3 / 100, etiket: `%${o3}` },
    { limit: Infinity, oran: o4 / 100, etiket: `%${o4}` },
  ];
}

export interface BordroInput {
  saatUcreti: number;
  calismaGunSaati: number;
  geceZammi: number;
  fm100: number;
  ulusal100: number;
  dini150: number;
  resmi200: number;
  yolUcreti: number;
  besKesintisi: number;
  vakifYuzde: number;
  vergiOrani: number;
  ay: number;
}

export interface BordroSonuc {
  normalBrut: number;
  geceBrut: number;
  geceBirimUcret: number;
  fmBrut: number;
  ulusalBrut: number;
  diniBrut: number;
  resmiBrut: number;
  mesaiBrut: number;
  brut: number;
  sgk: number;
  issizlik: number;
  sendika: number;
  matrah: number;
  gv: number;
  dv: number;
  vakifNet: number;
  ozelKesintiToplam: number;
  yasalKesintiToplam: number;
  net: number;
  ikrBrut: number;
  ikramiyeNet: number;
  gvi: number;
  dvi: number;
  vergiIstisnasi: number;
}

export function hesapla(
  input: BordroInput,
  aktifVeri: AppSettingsData = {},
): BordroSonuc {
  const su = input.saatUcreti || 0;
  const gs = input.calismaGunSaati || 0;
  const gz = input.geceZammi || 0;
  const fm = input.fm100 || 0;
  const ul = input.ulusal100 || 0;
  const di = input.dini150 || 0;
  const re = input.resmi200 || 0;
  const yol = input.yolUcreti || 0;
  const bes = input.besKesintisi || 0;
  const vYuzde = input.vakifYuzde || 0;
  const vo = input.vergiOrani || 0.15;
  const ay = input.ay || 1;

  const geceBilgi = geceBirimUcretiAl(aktifVeri);
  const istisnaBilgi = ayIstisnalariAl(ay, aktifVeri);

  const normalBrut = su * gs;
  const geceBrut = gz * geceBilgi.tutar;
  const fmBrut = fm * su * 2;
  const ulusalBrut = ul * su * 2;
  const diniBrut = di * su * 2.5;
  const resmiBrut = re * su * 3;
  const mesaiBrut = fmBrut + ulusalBrut + diniBrut + resmiBrut;
  const brut = normalBrut + geceBrut + yol + mesaiBrut;

  const vakifNet = ((su * gs) / 100) * vYuzde;
  const sgk = brut * 0.14;
  const issizlik = brut * 0.01;
  const sendika = su * 7.0;

  const matrah = Math.max(0, brut - sgk - issizlik - sendika);
  let gv = matrah * vo - istisnaBilgi.gv;
  if (gv < 0) gv = 0;

  let dv = brut * DAMGA_VERGISI_ORANI - istisnaBilgi.dv;
  if (dv < 0) dv = 0;

  const ozelKesintiToplam = sendika + vakifNet + bes;
  const yasalKesintiToplam = sgk + issizlik + gv + dv;
  const net = brut - ozelKesintiToplam - yasalKesintiToplam;

  const ikrBrut = su * 30 * 7.5;
  const ikrSgk = ikrBrut * 0.14;
  const ikrIssizlik = ikrBrut * 0.01;
  const ikrMatrah = ikrBrut - ikrSgk - ikrIssizlik;
  const ikrGv = ikrMatrah * vo;
  const ikrDv = ikrBrut * DAMGA_VERGISI_ORANI;
  const ikramiyeNet = ikrBrut - ikrSgk - ikrIssizlik - ikrGv - ikrDv;

  return {
    normalBrut,
    geceBrut,
    geceBirimUcret: geceBilgi.tutar,
    fmBrut,
    ulusalBrut,
    diniBrut,
    resmiBrut,
    mesaiBrut,
    brut,
    sgk,
    issizlik,
    sendika,
    matrah,
    gv,
    dv,
    vakifNet,
    ozelKesintiToplam,
    yasalKesintiToplam,
    net,
    ikrBrut,
    ikramiyeNet,
    gvi: istisnaBilgi.gv,
    dvi: istisnaBilgi.dv,
    vergiIstisnasi: istisnaBilgi.gv + istisnaBilgi.dv,
  };
}

export interface FarkAyInput {
  id: number;
  cs: number;
  fm: number;
  gz: number;
  ub: number;
  db: number;
  rfm: number;
  yol: number;
}

export interface FarkHesapSonuc {
  aySonuclari: { id: number; netFark: number }[];
  ikramiyeFarki: number;
  sabitBayramFarki: number;
  toplamNetFark: number;
  geceZammiBirimFark: number;
}

export function sosyalDegerAl(
  sosyalKayitlari: Record<string, { _yil1?: string; _yil2?: string }>,
  key: string,
): number {
  const kayit = sosyalKayitlari[key];
  if (!kayit) return NaN;
  const v2 = sayiParse(kayit._yil2);
  if (!Number.isNaN(v2)) return v2;
  const v1 = sayiParse(kayit._yil1);
  if (!Number.isNaN(v1)) return v1;
  return NaN;
}

export function geceZammiFarkiAl(
  sosyalKayitlari: Record<string, { _yil1?: string; _yil2?: string }>,
): number {
  const kayit = sosyalKayitlari['gece_zammi'];
  if (kayit) {
    const v1 = sayiParse(kayit._yil1);
    const v2 = sayiParse(kayit._yil2);
    if (!Number.isNaN(v1) && !Number.isNaN(v2) && v2 > v1) {
      return Number((v2 - v1).toFixed(2));
    }
  }
  return 7.19;
}

export function hesaplaFark(
  eskiSU: number,
  yeniSU: number,
  vo: number,
  aylar: FarkAyInput[],
  sosyalKayitlari: Record<string, { _yil1?: string; _yil2?: string }> = {},
): FarkHesapSonuc {
  const sabitBayramFarki = 2492.24;
  const geceZammiBirimFark = geceZammiFarkiAl(sosyalKayitlari);

  if (eskiSU <= 0) {
    return {
      aySonuclari: [],
      ikramiyeFarki: 0,
      sabitBayramFarki,
      toplamNetFark: 0,
      geceZammiBirimFark,
    };
  }

  const suFark = yeniSU - eskiSU;
  const ikrBrut = suFark * 225;
  const ikrNetRaw = ikrBrut * (1 - 0.15 - vo - DAMGA_VERGISI_ORANI);
  const ikramiyeFarki = ikrNetRaw > 0 ? ikrNetRaw : 0;

  let toplamNet = 0;
  const aySonuclari = aylar.map((item) => {
    const normalFark = item.cs * suFark;
    const mesaiFark =
      (item.fm + item.ub) * suFark * 2 +
      item.db * suFark * 2.5 +
      item.rfm * suFark * 3;
    const geceFark = item.gz * geceZammiBirimFark;
    const yolFark = item.yol === 1 ? 711.13 : 0;
    const brutFark = normalFark + mesaiFark + geceFark + yolFark;
    const sendikaFark = suFark * 7;
    const netFarkRaw =
      (brutFark - brutFark * 0.15 - sendikaFark) * (1 - vo) -
      brutFark * DAMGA_VERGISI_ORANI;
    const netFark = netFarkRaw > 0 ? netFarkRaw : 0;
    toplamNet += netFark;
    return { id: item.id, netFark };
  });

  return {
    aySonuclari,
    ikramiyeFarki,
    sabitBayramFarki,
    toplamNetFark: toplamNet + ikramiyeFarki + sabitBayramFarki,
    geceZammiBirimFark,
  };
}

export function nettenBruteCevir(netTutar: number, dilimOrani: number): number {
  if (netTutar <= 0) return 0;
  const carpan = 0.85 * (1 - dilimOrani) - DAMGA_VERGISI_ORANI;
  return carpan > 0 ? netTutar / carpan : netTutar;
}

export function kumulatifVergiHesapla(
  matrahOnceki: number,
  matrahArtisi: number,
  dilimler: VergiDilimi[],
): { vergi: number; yeniMatrah: number; dilimler: string[] } {
  if (matrahArtisi <= 0) {
    return { vergi: 0, yeniMatrah: matrahOnceki, dilimler: [] };
  }
  let kalan = matrahArtisi;
  let mevcut = matrahOnceki;
  let toplamVergi = 0;
  const kullanilanDilimler: string[] = [];
  for (const dilim of dilimler) {
    if (kalan <= 0) break;
    if (mevcut >= dilim.limit) continue;
    const kapasite = dilim.limit - mevcut;
    const dilimeGiren = Math.min(kalan, kapasite);
    toplamVergi += dilimeGiren * dilim.oran;
    mevcut += dilimeGiren;
    kalan -= dilimeGiren;
    kullanilanDilimler.push(dilim.etiket);
  }
  return {
    vergi: toplamVergi,
    yeniMatrah: mevcut,
    dilimler: kullanilanDilimler,
  };
}

function dilimBul(kumulatif: number, dilimler: VergiDilimi[]): VergiDilimi {
  for (const d of dilimler) {
    if (kumulatif <= d.limit) return d;
  }
  return dilimler[dilimler.length - 1];
}

export type CocukKademe = 'ana_ilkokul' | 'ortaogretim' | 'lise' | 'universite';

export interface YillikAyDetay {
  ay: number;
  ad: string;
  brut: number;
  net: number;
  dilimEtiket: string;
}

export interface YillikOrtalamaSonuc {
  ortalamaAylikMaas: number;
  dilimDagilimi: { etiket: string; aylar: string[] }[];
  aylikDetaylar: YillikAyDetay[];
}

export function yillikOrtalamaHesapla(
  su: number,
  servisVar: boolean,
  cocukKademeleri: CocukKademe[],
  aktifVeri: AppSettingsData,
): YillikOrtalamaSonuc {
  const dilimler = aktifVergiDilimleriAl(aktifVeri);
  const sosyalKayitlari = aktifVeri.sosyal || {};

  if (su <= 0) {
    return {
      ortalamaAylikMaas: 0,
      dilimDagilimi: dilimler.map((d) => ({ etiket: d.etiket, aylar: [] })),
      aylikDetaylar: [],
    };
  }

  const servisRaw = sosyalDegerAl(sosyalKayitlari, 'servis');
  const servisBrut = servisVar && !Number.isNaN(servisRaw) ? servisRaw : 0;
  const ramazanNet = sosyalDegerAl(sosyalKayitlari, 'ram_bayrami');
  const kurbanNet = sosyalDegerAl(sosyalKayitlari, 'kur_bayrami');
  const yakacakNet = sosyalDegerAl(sosyalKayitlari, 'yakacak');
  const izinNet = sosyalDegerAl(sosyalKayitlari, 'yillik_izin');

  let cocukYardimNetToplam = 0;
  cocukKademeleri.forEach((kademe) => {
    const cVal = sosyalDegerAl(sosyalKayitlari, kademe);
    if (!Number.isNaN(cVal)) cocukYardimNetToplam += cVal;
  });

  let kumulatifMatrah = 0;
  let yillikToplamNet = 0;
  const dilimAylari: Record<string, string[]> = {};
  dilimler.forEach((d) => {
    dilimAylari[d.etiket] = [];
  });
  const aylikDetaylar: YillikAyDetay[] = [];

  for (let ay = 1; ay <= 12; ay++) {
    const info = AY_VERILERI[ay];
    const istisna = ayIstisnalariAl(ay, aktifVeri);
    const gs = info.gun * 7.5;
    const sendika = su * 7.0;
    let brut = su * gs + servisBrut;
    if (ay === 4 || ay === 7 || ay === 10) {
      brut += su * 30 * 7.5;
    }
    let ekSosyalBrut = 0;
    const tahmini = dilimBul(kumulatifMatrah, dilimler);
    if (ay === 3 && !Number.isNaN(ramazanNet)) {
      ekSosyalBrut += nettenBruteCevir(ramazanNet, tahmini.oran);
    }
    if (ay === 5 && !Number.isNaN(kurbanNet)) {
      ekSosyalBrut += nettenBruteCevir(kurbanNet, tahmini.oran);
    }
    if (ay === 6 && !Number.isNaN(izinNet)) {
      ekSosyalBrut += nettenBruteCevir(izinNet, tahmini.oran);
    }
    if (ay === 9 && cocukYardimNetToplam > 0) {
      ekSosyalBrut += nettenBruteCevir(cocukYardimNetToplam, tahmini.oran);
    }
    if (ay === 10 && !Number.isNaN(yakacakNet)) {
      ekSosyalBrut += nettenBruteCevir(yakacakNet, tahmini.oran);
    }
    brut += ekSosyalBrut;

    const sgk = brut * 0.14;
    const issizlik = brut * 0.01;
    const aylikMatrah = Math.max(0, brut - sgk - issizlik - sendika);
    const gvSonuc = kumulatifVergiHesapla(kumulatifMatrah, aylikMatrah, dilimler);
    kumulatifMatrah = gvSonuc.yeniMatrah;

    let gv = gvSonuc.vergi - istisna.gv;
    if (gv < 0) gv = 0;
    let dv = brut * DAMGA_VERGISI_ORANI - istisna.dv;
    if (dv < 0) dv = 0;

    const netAy = brut - sgk - issizlik - gv - dv - sendika;
    yillikToplamNet += netAy;

    const aktifEtiket =
      gvSonuc.dilimler.length > 0
        ? gvSonuc.dilimler[gvSonuc.dilimler.length - 1]
        : dilimBul(kumulatifMatrah, dilimler).etiket;
    if (!dilimAylari[aktifEtiket]) dilimAylari[aktifEtiket] = [];
    dilimAylari[aktifEtiket].push(info.ad);
    aylikDetaylar.push({
      ay,
      ad: info.ad,
      brut,
      net: netAy,
      dilimEtiket: aktifEtiket,
    });
  }

  return {
    ortalamaAylikMaas: yillikToplamNet / 12,
    dilimDagilimi: dilimler.map((d) => ({
      etiket: d.etiket,
      aylar: dilimAylari[d.etiket] || [],
    })),
    aylikDetaylar,
  };
}

// --- VARDİYA HESAPLAMA KURALLARI ---
export type VardiyaSecim = 'v1' | 'v2' | 'v3' | 'izin' | 'tatil' | 'sendika';

export function mesaiGeceKatkisiHesapla(mesaiSaati: number): number {
  if (mesaiSaati >= 4) return 4;
  if (mesaiSaati >= 3) return 3;
  if (mesaiSaati >= 2) return 2;
  if (mesaiSaati >= 1) return 1;
  return 0;
}

export function gunSaatleriniHesapla(
  secim: VardiyaSecim,
  fMesai: number,
  eksikSaat: number,
  haftaTatiliMi = false,
): {
  calisma: number;
  gece: number;
  mesai: number;
  hamMesai: number;
  eksik: number;
} {
  let calisma = 0;
  let gece = 0;
  let efektliMesai = fMesai;

  if (secim === 'tatil' || secim === 'izin' || secim === 'sendika') {
    calisma = 7.5;
  } else {
    calisma = Math.max(0, 7.5 - eksikSaat);
  }

  if (haftaTatiliMi) {
    if (fMesai > 0) {
      efektliMesai = fMesai * 2;
    }
    if (eksikSaat > 0) {
      calisma = Math.max(0, calisma - eksikSaat * 2);
    }
  }

  if (secim === 'v2') {
    gece = 4;
  } else if (secim === 'v3') {
    gece = 6 + mesaiGeceKatkisiHesapla(fMesai);
  }

  return {
    calisma,
    gece,
    mesai: efektliMesai,
    hamMesai: fMesai,
    eksik: eksikSaat,
  };
}

export interface ApiResponse {
  success: boolean;
  data?: Record<string, unknown>;
  error?: string;
  status: number;
}

export async function apiHesapla(input: BordroInput): Promise<ApiResponse> {
  try {
    const body = {
      'saat-ucreti': input.saatUcreti,
      'calisma-gun-saati': input.calismaGunSaati,
      'gece-zammi': input.geceZammi,
      'fm-100': input.fm100,
      'ulusal-100': input.ulusal100,
      'dini-150': input.dini150,
      'resmi-200': input.resmi200,
      'yol-ucreti': input.yolUcreti,
      'bes-kesintisi': input.besKesintisi,
      'vakif-yuzde': input.vakifYuzde,
      'tax-rate': input.vergiOrani,
      month: input.ay,
    };

    const response = await fetch('https://bordro.pages.dev/api-hesapla', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      return {
        success: false,
        status: response.status,
        error: `API ${response.status} döndürdü`,
      };
    }

    const data = await response.json().catch(() => null);
    return {
      success: true,
      status: response.status,
      data: data || undefined,
    };
  } catch (err) {
    return {
      success: false,
      status: 0,
      error: err instanceof Error ? err.message : 'Bağlantı hatası',
    };
  }
}
