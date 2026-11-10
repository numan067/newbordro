import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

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
