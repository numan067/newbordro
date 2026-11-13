import 'react-native-url-polyfill/auto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? '';
const supabaseConfigured =
  /^https?:\/\//i.test(supabaseUrl) && supabaseAnonKey.length > 0;

let client: SupabaseClient | undefined;

export const isSupabaseConfigured = () => supabaseConfigured;

function getSupabaseClient(): SupabaseClient {
  if (!supabaseConfigured) {
    throw new Error(
      'Supabase is not configured. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to the EAS build environment.',
    );
  }

  if (!client) {
    client = createClient(supabaseUrl, supabaseAnonKey);
  }

  return client;
}

// Create the client only when a guarded Supabase operation is actually used.
// This prevents a missing EAS environment variable from crashing the whole app
// during module loading; calculator screens can still run without Supabase.
export const supabase = new Proxy({} as SupabaseClient, {
  get(_target, property) {
    const currentClient = getSupabaseClient();
    const value = Reflect.get(currentClient, property, currentClient);
    return typeof value === 'function' ? value.bind(currentClient) : value;
  },
});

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
