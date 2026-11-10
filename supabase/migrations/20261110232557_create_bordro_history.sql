/*
# Bordro Hesaplama Geçmişi Tablosu

1. Yeni Tablolar
- `bordro_gecmis`
- `id` (uuid, primary key)
- `saat_ucreti` (numeric, saat ücreti)
- `ay` (integer, 1-12 arası ay seçimi)
- `calisma_gun_saati` (numeric, çalışma gün saati)
- `gece_zammi` (numeric, gece zammı)
- `fm_100` (numeric, %100 mesai / fazla mesai)
- `ulusal_100` (numeric, ulusal bayram mesai)
- `dini_150` (numeric, %150 dini bayram mesai)
- `resmi_200` (numeric, %200 resmi tatil mesai)
- `yol_ucreti` (numeric, yol ücreti)
- `bes_kesintisi` (numeric, BES kesintisi)
- `vakif_yuzde` (numeric, vakıf yüzdesi)
- `vergi_orani` (numeric, vergi oranı)
- `brut_maas` (numeric, brüt maaş)
- `net_maas` (numeric, net maaş)
- `ikramiye_net` (numeric, net ikramiye)
- `sendika_kesintisi` (numeric, sendika kesintisi)
- `vergi_istisnasi` (numeric, vergi istisnası)
- `vakif_net` (numeric, vakıf net tutar)
- `sgk_kesintisi` (numeric, SGK kesintisi)
- `issizlik_kesintisi` (numeric, işsizlik kesintisi)
- `gv_kesintisi` (numeric, gelir vergisi kesintisi)
- `dv_kesintisi` (numeric, damga vergisi kesintisi)
- `created_at` (timestamptz, oluşturulma tarihi)

2. Güvenlik
- RLS etkinleştirildi.
- `anon` ve `authenticated` rollerine CRUD izni verildi (giriş gerektirmeyen uygulama).
- Tüm roller için public/shared erişime açık politikalar tanımlandı.
*/

CREATE TABLE IF NOT EXISTS bordro_gecmis (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  saat_ucreti numeric NOT NULL DEFAULT 0,
  ay integer NOT NULL DEFAULT 1,
  calisma_gun_saati numeric NOT NULL DEFAULT 0,
  gece_zammi numeric NOT NULL DEFAULT 0,
  fm_100 numeric NOT NULL DEFAULT 0,
  ulusal_100 numeric NOT NULL DEFAULT 0,
  dini_150 numeric NOT NULL DEFAULT 0,
  resmi_200 numeric NOT NULL DEFAULT 0,
  yol_ucreti numeric NOT NULL DEFAULT 0,
  bes_kesintisi numeric NOT NULL DEFAULT 0,
  vakif_yuzde numeric NOT NULL DEFAULT 0,
  vergi_orani numeric NOT NULL DEFAULT 0.15,
  brut_maas numeric NOT NULL DEFAULT 0,
  net_maas numeric NOT NULL DEFAULT 0,
  ikramiye_net numeric NOT NULL DEFAULT 0,
  sendika_kesintisi numeric NOT NULL DEFAULT 0,
  vergi_istisnasi numeric NOT NULL DEFAULT 0,
  vakif_net numeric NOT NULL DEFAULT 0,
  sgk_kesintisi numeric NOT NULL DEFAULT 0,
  issizlik_kesintisi numeric NOT NULL DEFAULT 0,
  gv_kesintisi numeric NOT NULL DEFAULT 0,
  dv_kesintisi numeric NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE bordro_gecmis ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON bordro_gecmis TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_bordro_gecmis" ON bordro_gecmis;
CREATE POLICY "anon_select_bordro_gecmis" ON bordro_gecmis FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_bordro_gecmis" ON bordro_gecmis;
CREATE POLICY "anon_insert_bordro_gecmis" ON bordro_gecmis FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_bordro_gecmis" ON bordro_gecmis;
CREATE POLICY "anon_update_bordro_gecmis" ON bordro_gecmis FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_bordro_gecmis" ON bordro_gecmis;
CREATE POLICY "anon_delete_bordro_gecmis" ON bordro_gecmis FOR DELETE
TO anon, authenticated USING (true);
