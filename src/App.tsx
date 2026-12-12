import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Home,
  Calculator,
  Scale,
  Gift,
  TrendingUp,
  CalendarDays,
  MessageSquare,
  RefreshCw,
  Sun,
  Moon,
  Megaphone,
  Menu,
  X,
} from 'lucide-react';
import emblemImg from '@/assets/images/bordro_logo.png';
import { AY_VERILERI, otomatikAyGetir, type AppSettingsData } from '@/lib/bordro';
import { fetchLiveSettings, readCachedSettings } from '@/lib/firebase';
import type { BordroKayit } from '@/lib/supabase';
import { HomeScreen, type NavTab } from '@/components/HomeScreen';
import { HesaplaScreen, type HesaplaFormState } from '@/components/HesaplaScreen';
import { DiffScreen } from '@/components/DiffScreen';
import { BenefitsScreen, InflationScreen } from '@/components/BenefitsAndInflationScreens';
import { VardiyaScreen } from '@/components/VardiyaScreen';
import { MessagesScreen } from '@/components/MessagesScreen';
import { AdminScreen } from '@/components/AdminScreen';

type ThemeMode = 'light' | 'dark';

const BOTTOM_TABS: { id: NavTab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Ana Sayfa', icon: Home },
  { id: 'calc', label: 'Maaş', icon: Calculator },
  { id: 'shift', label: 'Vardiya', icon: CalendarDays },
  { id: 'benefits', label: 'Sosyal', icon: Gift },
  { id: 'inflation', label: 'Enflasyon', icon: TrendingUp },
];

function createDefaultHesaplaForm(): HesaplaFormState {
  const ay = otomatikAyGetir();
  return {
    saatUcreti: '',
    ay,
    calismaGunSaati: String(AY_VERILERI[ay].gun * 7.5),
    geceZammi: '',
    fm100: '',
    ulusal100: '',
    dini150: '',
    resmi200: '',
    yolUcreti: '',
    besKesintisi: '',
    vakifYuzde: '',
    vergiOrani: 0.15,
  };
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [menuOpen, setMenuOpen] = useState(false);
  const menuWrapRef = useRef<HTMLDivElement | null>(null);

  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('bordro_theme_mode');
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [aktifVeri, setAktifVeri] = useState<AppSettingsData>(() => {
    return readCachedSettings()?.data || {};
  });
  const [syncMeta, setSyncMeta] = useState<{ savedAt: string; offline: boolean }>(() => {
    const cached = readCachedSettings();
    return { savedAt: cached?.savedAt || '-', offline: false };
  });
  const [syncing, setSyncing] = useState(false);

  const [popupOpen, setPopupOpen] = useState(false);
  const [hesaplaForm, setHesaplaForm] = useState<HesaplaFormState>(createDefaultHesaplaForm);

  useEffect(() => {
    const root = document.documentElement;
    if (themeMode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('bordro_theme_mode', themeMode);
  }, [themeMode]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (menuWrapRef.current && !menuWrapRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [menuOpen]);

  const checkAndTriggerPopup = useCallback((data: AppSettingsData) => {
    if (String(data.popAktif) === '1' && data.popMetin && data.popMetin.trim()) {
      const key =
        'bordroapp_pop_gosterildi_' +
        btoa(encodeURIComponent(data.popMetin)).slice(0, 16);
      if (localStorage.getItem(key) !== '1') {
        setPopupOpen(true);
        localStorage.setItem(key, '1');
      }
    }
  }, []);

  const syncData = useCallback(async () => {
    setSyncing(true);
    const res = await fetchLiveSettings();
    setAktifVeri(res.data);
    setSyncMeta({
      savedAt:
        res.savedAt ||
        new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
      offline: res.offline,
    });
    checkAndTriggerPopup(res.data);
    setSyncing(false);
  }, [checkAndTriggerPopup]);

  useEffect(() => {
    syncData();
  }, [syncData]);

  const handleNavigate = (tab: NavTab) => {
    setMenuOpen(false);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTransferFromShift = (payload: {
    ay: number;
    saatUcreti: number;
    toplamCalisma: number;
    toplamGece: number;
    toplamMesai: number;
    ulusal100?: number;
    dini150?: number;
    resmi200?: number;
  }) => {
    setHesaplaForm((prev) => ({
      ...prev,
      ay: payload.ay,
      saatUcreti: payload.saatUcreti > 0 ? String(payload.saatUcreti) : prev.saatUcreti,
      calismaGunSaati: String(payload.toplamCalisma),
      geceZammi: String(payload.toplamGece),
      fm100: String(payload.toplamMesai),
      ulusal100:
        payload.ulusal100 !== undefined && payload.ulusal100 > 0
          ? String(payload.ulusal100)
          : prev.ulusal100,
      dini150:
        payload.dini150 !== undefined && payload.dini150 > 0
          ? String(payload.dini150)
          : prev.dini150,
      resmi200:
        payload.resmi200 !== undefined && payload.resmi200 > 0
          ? String(payload.resmi200)
          : prev.resmi200,
    }));
    handleNavigate('calc');
  };

  const handleLoadHistoryRecord = (r: BordroKayit) => {
    setHesaplaForm({
      saatUcreti: String(r.saat_ucreti || ''),
      ay: r.ay || 1,
      calismaGunSaati: String(r.calisma_gun_saati || ''),
      geceZammi: r.gece_zammi ? String(r.gece_zammi) : '',
      fm100: r.fm_100 ? String(r.fm_100) : '',
      ulusal100: r.ulusal_100 ? String(r.ulusal_100) : '',
      dini150: r.dini_150 ? String(r.dini_150) : '',
      resmi200: r.resmi_200 ? String(r.resmi_200) : '',
      yolUcreti: r.yol_ucreti ? String(r.yol_ucreti) : '',
      besKesintisi: r.bes_kesintisi ? String(r.bes_kesintisi) : '',
      vakifYuzde: r.vakif_yuzde ? String(r.vakif_yuzde) : '',
      vergiOrani: r.vergi_orani || 0.15,
    });
    handleNavigate('calc');
  };

  const aktifYil = new Date().getFullYear();

  return (
    <div className="mobile-app-shell">
      <header className="app-header">
        <div className="header-inner">
          <div className="header-top">
            <div className="brand-box">
              <button
                type="button"
                className={`brand-logo-btn ${activeTab === 'admin' ? 'active-admin' : ''}`}
                aria-label="Yönetim Paneli"
                title="Yönetim Paneli"
                onClick={() => handleNavigate('admin')}>
                <img src={emblemImg} alt="BordroApp Logo" />
              </button>
              <button
                type="button"
                className="brand-text-btn"
                onClick={() => handleNavigate('home')}>
                <h1 className="brand-title">BordroApp</h1>
                <p className="brand-sub">Maaş &amp; Vardiya</p>
              </button>
            </div>

            <div className="header-actions" ref={menuWrapRef}>
              <button
                type="button"
                className={`hdr-menu-btn ${menuOpen ? 'open' : ''}`}
                aria-label="Menü"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((prev) => !prev)}>
                {menuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>

              {menuOpen && (
                <div className="header-dropdown" role="menu">
                  <button
                    type="button"
                    role="menuitem"
                    className={`dropdown-item ${activeTab === 'diff' ? 'active' : ''}`}
                    onClick={() => handleNavigate('diff')}>
                    <span className="icon-tile-sm tone-indigo">
                      <Scale size={14} />
                    </span>
                    <span>Fark &amp; Yıllık Ortalama</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    className={`dropdown-item ${activeTab === 'messages' ? 'active' : ''}`}
                    onClick={() => handleNavigate('messages')}>
                    <span className="icon-tile-sm tone-emerald">
                      <MessageSquare size={14} />
                    </span>
                    <span>Mesajlar</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    className="dropdown-item"
                    disabled={syncing}
                    onClick={() => {
                      setMenuOpen(false);
                      syncData();
                    }}>
                    <span className="icon-tile-sm tone-sky">
                      <RefreshCw size={14} />
                    </span>
                    <span>{syncing ? 'Yenileniyor...' : 'Verileri Yenile'}</span>
                  </button>

                  <button
                    type="button"
                    role="menuitem"
                    className="dropdown-item"
                    onClick={() => {
                      setThemeMode((m) => (m === 'light' ? 'dark' : 'light'));
                      setMenuOpen(false);
                    }}>
                    <span className="icon-tile-sm tone-amber">
                      {themeMode === 'light' ? <Moon size={14} /> : <Sun size={14} />}
                    </span>
                    <span>{themeMode === 'light' ? 'Koyu Görünüm' : 'Açık Görünüm'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="status-strip">
            <span>
              Aktif güncelleme: <strong className="num">{syncMeta.savedAt}</strong>
            </span>
            <span>{syncMeta.offline ? 'Çevrimdışı önbellek' : 'Senkron'}</span>
          </div>
        </div>
      </header>

      <main className="app-main">
        {activeTab === 'home' && (
          <HomeScreen key="home" aktifVeri={aktifVeri} onNavigate={handleNavigate} />
        )}
        {activeTab === 'calc' && (
          <HesaplaScreen
            key="calc"
            form={hesaplaForm}
            setForm={setHesaplaForm}
            aktifVeri={aktifVeri}
            aktifYil={aktifYil}
            onReset={() => setHesaplaForm(createDefaultHesaplaForm())}
          />
        )}
        {activeTab === 'diff' && <DiffScreen key="diff" aktifVeri={aktifVeri} />}
        {activeTab === 'benefits' && <BenefitsScreen key="benefits" aktifVeri={aktifVeri} />}
        {activeTab === 'inflation' && <InflationScreen key="inflation" aktifVeri={aktifVeri} />}
        {activeTab === 'shift' && (
          <VardiyaScreen
            key="shift"
            aktifVeri={aktifVeri}
            onTransferToSalary={handleTransferFromShift}
            onLoadHistoryRecord={handleLoadHistoryRecord}
          />
        )}
        {activeTab === 'messages' && <MessagesScreen key="messages" />}
        {activeTab === 'admin' && (
          <AdminScreen
            key="admin"
            aktifVeri={aktifVeri}
            onSettingsUpdated={(data, savedAt) => {
              setAktifVeri(data);
              setSyncMeta({ savedAt, offline: false });
            }}
          />
        )}
      </main>

      <nav className="bottom-nav" aria-label="Alt Menü">
        {BOTTOM_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              className={`nav-btn ${isActive ? 'active' : ''}`}
              onClick={() => handleNavigate(tab.id)}>
              <Icon size={19} strokeWidth={isActive ? 2.4 : 2} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {popupOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPopupOpen(false);
          }}>
          <div className="modal-card">
            <div className="modal-header">
              <h3 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="icon-tile-sm tone-indigo">
                  <Megaphone size={14} />
                </span>
                <span>{aktifVeri.popBaslik || 'Önemli Duyuru'}</span>
              </h3>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ minHeight: 30, padding: '4px 8px' }}
                aria-label="Kapat"
                onClick={() => setPopupOpen(false)}>
                <X size={14} />
              </button>
            </div>
            <div
              style={{
                fontSize: 13.5,
                lineHeight: 1.58,
                color: 'var(--text-secondary)',
                whiteSpace: 'pre-wrap',
              }}>
              {aktifVeri.popMetin}
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-primary btn-full"
                onClick={() => setPopupOpen(false)}>
                Tamam
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
