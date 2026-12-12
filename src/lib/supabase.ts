import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';
const supabaseConfigured =
  /^https?:\/\//i.test(supabaseUrl) && supabaseAnonKey.length > 0;

let client: SupabaseClient | undefined;

export const isSupabaseConfigured = () => supabaseConfigured;

function getSupabaseClient(): SupabaseClient {
  if (!supabaseConfigured) {
    throw new Error(
      'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment.',
    );
  }

  if (!client) {
    client = createClient(supabaseUrl, supabaseAnonKey);
  }

  return client;
}

export interface BordroKayit {
  id: string;
  saat_ucreti: number;
  ay: number;
  calisma_gun_saati: number;
  gece_zammi: number;
  fm_100: number;
  ulusal_100: number;
  dini_150: number;
  resmi_200: number;
  yol_ucreti: number;
  bes_kesintisi: number;
  vakif_yuzde: number;
  vergi_orani: number;
  brut_maas: number;
  net_maas: number;
  ikramiye_net: number;
  sendika_kesintisi: number;
  vergi_istisnasi: number;
  vakif_net: number;
  sgk_kesintisi: number;
  issizlik_kesintisi: number;
  gv_kesintisi: number;
  dv_kesintisi: number;
  created_at: string;
}

export type NewBordroKayit = Omit<BordroKayit, 'id' | 'created_at'>;

const LOCAL_STORAGE_KEY = 'bordro_gecmis_records';

function readLocalRecords(): BordroKayit[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BordroKayit[]) : [];
  } catch {
    return [];
  }
}

function writeLocalRecords(records: BordroKayit[]): void {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors
  }
}

export async function fetchBordroHistory(): Promise<BordroKayit[]> {
  if (!supabaseConfigured) {
    return readLocalRecords();
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('bordro_gecmis')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  return (data as BordroKayit[]) || [];
}

export async function saveBordroRecord(record: NewBordroKayit): Promise<BordroKayit> {
  if (!supabaseConfigured) {
    const newRecord: BordroKayit = {
      ...record,
      id:
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      created_at: new Date().toISOString(),
    };
    const existing = readLocalRecords();
    writeLocalRecords([newRecord, ...existing]);
    return newRecord;
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('bordro_gecmis')
    .insert(record)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data as BordroKayit;
}

export async function deleteBordroRecord(id: string): Promise<void> {
  if (!supabaseConfigured) {
    const existing = readLocalRecords();
    writeLocalRecords(existing.filter((item) => item.id !== id));
    return;
  }

  const supabase = getSupabaseClient();
  const { error } = await supabase.from('bordro_gecmis').delete().eq('id', id);

  if (error) {
    throw error;
  }
}
