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
  brut: number;
  sgk: number;
  issizlik: number;
  sendika: number;
  matrah: number;
  gv: number;
  dv: number;
  vakifNet: number;
  net: number;
  ikramiyeNet: number;
  vergiIstisnasi: number;
  mesaiBrut: number;
  normalBrut: number;
}

export const AY_VERILERI: Record<number, { gun: number; gv: number; dv: number }> = {
  1: { gun: 31, gv: 4211.33, dv: 250.7 },
  2: { gun: 28, gv: 4211.33, dv: 250.7 },
  3: { gun: 31, gv: 4211.33, dv: 250.7 },
  4: { gun: 30, gv: 4211.33, dv: 250.7 },
  5: { gun: 31, gv: 4211.33, dv: 250.7 },
  6: { gun: 30, gv: 4211.33, dv: 250.7 },
  7: { gun: 31, gv: 4537.75, dv: 250.7 },
  8: { gun: 31, gv: 5615.1, dv: 250.7 },
  9: { gun: 30, gv: 5615.1, dv: 250.7 },
  10: { gun: 31, gv: 5615.1, dv: 250.7 },
  11: { gun: 30, gv: 5615.1, dv: 250.7 },
  12: { gun: 31, gv: 5615.1, dv: 250.7 },
};

export const AY_ADLARI: Record<number, string> = {
  1: 'Ocak',
  2: 'Şubat',
  3: 'Mart',
  4: 'Nisan',
  5: 'Mayıs',
  6: 'Haziran',
  7: 'Temmuz',
  8: 'Ağustos',
  9: 'Eylül',
  10: 'Ekim',
  11: 'Kasım',
  12: 'Aralık',
};

export function hesapla(input: BordroInput): BordroSonuc {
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
  const vo = input.vergiOrani || 0;
  const ay = input.ay || 1;

  const vakifNet = (su * gs / 100) * vYuzde;
  const mesaiBrut = (fm + ul) * su * 2 + di * su * 2.5 + re * su * 3;
  const normalBrut = su * gs + gz * 30 + yol;
  const brut = normalBrut + mesaiBrut;

  const sgk = brut * 0.14;
  const issizlik = brut * 0.01;
  const sendika = su * 7.0;

  const matrah = brut - sgk - issizlik - sendika;
  let gv = matrah * vo - AY_VERILERI[ay].gv;
  if (gv < 0) gv = 0;

  let dv = brut * 0.00759 - AY_VERILERI[ay].dv;
  if (dv < 0) dv = 0;

  const net = brut - sgk - issizlik - gv - dv - sendika - vakifNet - bes;

  const ikrBrut = su * 30 * 7.5;
  const ikrSgk = ikrBrut * 0.14;
  const ikrIssizlik = ikrBrut * 0.01;
  const ikrMatrah = ikrBrut - ikrSgk - ikrIssizlik;
  const ikrGv = ikrMatrah * vo;
  const ikrDv = ikrBrut * 0.00759;
  const ikramiyeNet = ikrBrut - ikrSgk - ikrIssizlik - ikrGv - ikrDv;

  const vergiIstisnasi = AY_VERILERI[ay].gv + AY_VERILERI[ay].dv;

  return {
    brut,
    sgk,
    issizlik,
    sendika,
    matrah,
    gv,
    dv,
    vakifNet,
    net,
    ikramiyeNet,
    vergiIstisnasi,
    mesaiBrut,
    normalBrut,
  };
}

export function formatTL(n: number): string {
  return new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n) + ' TL';
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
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
      'month': input.ay,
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
