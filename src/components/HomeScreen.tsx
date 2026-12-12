import {
  CalendarDays,
  ArrowRight,
  Megaphone,
  Scale,
} from 'lucide-react';
import heroBannerImg from '@/assets/images/bordro_hero_banner_1796863429148.jpg';
import {
  geceBirimUcretiAl,
  sayiParse,
  ENF_AYLAR,
  type AppSettingsData,
} from '@/lib/bordro';

export type NavTab =
  | 'home'
  | 'calc'
  | 'diff'
  | 'benefits'
  | 'inflation'
  | 'shift'
  | 'messages'
  | 'admin';

interface HomeScreenProps {
  aktifVeri: AppSettingsData;
  onNavigate: (tab: NavTab) => void;
}

export function HomeScreen({ aktifVeri, onNavigate }: HomeScreenProps) {
  const formul = aktifVeri.formuller || {};
  const asgariNum = sayiParse(formul.asgariUcret);
  const asgariDisplay =
    !Number.isNaN(asgariNum) && asgariNum > 0
      ? asgariNum.toLocaleString('tr-TR', { maximumFractionDigits: 0 }) + ' ₺'
      : '-';

  const geceBilgi = geceBirimUcretiAl(aktifVeri);
  const geceDisplay =
    geceBilgi.tutar > 0
      ? geceBilgi.tutar.toLocaleString('tr-TR', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }) + ' ₺'
      : '-';

  const enfData = aktifVeri.enflasyon || {};
  let sonAyAdi = 'TÜFE';
  let sonAyDeger = '-';
  ENF_AYLAR.forEach((ayAd, idx) => {
    const valStr = enfData[idx];
    if (valStr !== undefined && valStr !== '') {
      const num = parseFloat(String(valStr).replace(',', '.'));
      if (!Number.isNaN(num)) {
        sonAyAdi = ayAd;
        sonAyDeger = '%' + num.toFixed(2).replace('.', ',');
      }
    }
  });

  const duyuruFoto = aktifVeri.duyuruFoto?.trim();
  const duyurular = [
    aktifVeri.duyuru1 || 'Güncel duyuru bulunmuyor.',
    aktifVeri.duyuru2 || 'Detaylar güncellenebilir.',
    aktifVeri.duyuru3 || 'Tüm veriler senkronize edilir.',
  ];

  return (
    <div className="view-enter">
      {/* 1. Vardiya Çizelgesi Hızlı Giriş Kartı */}
      <button
        type="button"
        className="quick-entry-card stagger-1"
        onClick={() => onNavigate('shift')}>
        <div className="quick-shift-left">
          <div className="quick-shift-icon">
            <CalendarDays size={19} />
          </div>
          <div>
            <div className="quick-shift-title">Vardiya Çizelgesi</div>
            <p className="quick-shift-desc">Günlük vardiya ve mesai takibi</p>
          </div>
        </div>
        <span className="quick-shift-cta">
          <span>Aç</span>
          <ArrowRight size={13} />
        </span>
      </button>

      {/* 2. 3'lü Bilgi KPI Kartları */}
      <div className="kpi-grid stagger-2">
        <div className="kpi-card">
          <div className="kpi-label">Asgari Ücret</div>
          <div className="kpi-value">{asgariDisplay}</div>
          <div className="kpi-sub">Brüt</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Gece Saat Ücreti</div>
          <div className="kpi-value">{geceDisplay}</div>
          <div className="kpi-sub" style={{ color: 'var(--primary-text)' }}>
            Saatlik
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Son Aylık TÜFE</div>
          <div className="kpi-value">{sonAyDeger}</div>
          <div className="kpi-sub" style={{ color: 'var(--warning-text)' }}>
            {sonAyAdi}
          </div>
        </div>
      </div>

      {/* 3. Duyuru Panosu (Fotoğraf üzerinde yazı veya kart YOK) */}
      <section className="p-card stagger-3">
        <div className="p-card-header">
          <h2 className="p-card-title">
            <span className="icon-tile-sm tone-indigo">
              <Megaphone size={13} />
            </span>
            <span>Duyuru Panosu</span>
          </h2>
          <span className="p-card-meta">Güncel</span>
        </div>

        <div className="banner-wrap">
          <img
            src={duyuruFoto || heroBannerImg}
            alt="BordroApp Duyuru Görseli"
            referrerPolicy="no-referrer"
            onError={(e) => {
              if (e.currentTarget.src !== heroBannerImg) {
                e.currentTarget.src = heroBannerImg;
              }
            }}
          />
        </div>

        <div className="announcement-list">
          {duyurular.map((metin, index) => (
            <div key={index} className="announcement-item">
              <span className="announcement-idx">0{index + 1}</span>
              <span>{metin}</span>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Duyuru Panosu Altında Fark Hesaplaması Kartı */}
      <button
        type="button"
        className="quick-entry-card stagger-3"
        onClick={() => onNavigate('diff')}>
        <div className="quick-shift-left">
          <div className="quick-shift-icon" style={{ background: 'linear-gradient(135deg, #4338ca 0%, #7c3aed 100%)' }}>
            <Scale size={19} />
          </div>
          <div>
            <div className="quick-shift-title">Fark Hesaplaması</div>
            <p className="quick-shift-desc">Zam farkı ve yıllık ortalama maaş</p>
          </div>
        </div>
        <span className="quick-shift-cta">
          <span>Hesapla</span>
          <ArrowRight size={13} />
        </span>
      </button>
    </div>
  );
}
