import { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Calculator,
  Clock,
  Moon,
  Zap,
  Calendar,
  Percent,
  Car,
  Wallet,
  Building2,
  Save,
  CloudUpload,
  ChevronDown,
} from 'lucide-react-native';
import {
  hesapla,
  formatTL,
  formatNumber,
  AY_ADLARI,
  AY_VERILERI,
  apiHesapla,
  type BordroInput,
} from '@/lib/bordro';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { SafeAreaView } from 'react-native-safe-area-context';

const VERGI_ORANLARI = [
  { label: '%15', value: 0.15 },
  { label: '%20', value: 0.2 },
  { label: '%27', value: 0.27 },
  { label: '%35', value: 0.35 },
  { label: '%40', value: 0.4 },
];

interface InputFieldProps {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  icon: React.ReactNode;
  placeholder?: string;
  keyboardType?: 'default' | 'numeric' | 'decimal-pad' | 'number-pad';
}

function InputField({ label, value, onChangeText, icon, placeholder, keyboardType }: InputFieldProps) {
  return (
    <View style={styles.inputGroup}>
      <View style={styles.inputLabelRow}>
        {icon}
        <Text style={styles.inputLabel}>{label}</Text>
      </View>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder || '0'}
        placeholderTextColor="#cbd5e1"
        keyboardType={keyboardType || 'decimal-pad'}
        selectTextOnFocus
      />
    </View>
  );
}

export default function HesaplaScreen() {
  const [saatUcreti, setSaatUcreti] = useState('');
  const [ay, setAy] = useState(1);
  const [calismaGunSaati, setCalismaGunSaati] = useState('232.5');
  const [geceZammi, setGeceZammi] = useState('');
  const [fm100, setFm100] = useState('');
  const [ulusal100, setUlusal100] = useState('');
  const [dini150, setDini150] = useState('');
  const [resmi200, setResmi200] = useState('');
  const [yolUcreti, setYolUcreti] = useState('');
  const [besKesintisi, setBesKesintisi] = useState('');
  const [vakifYuzde, setVakifYuzde] = useState('');
  const [vergiOrani, setVergiOrani] = useState(0.15);
  const [showVergiPicker, setShowVergiPicker] = useState(false);
  const [showAyPicker, setShowAyPicker] = useState(false);
  const [apiLoading, setApiLoading] = useState(false);
  const [apiResult, setApiResult] = useState<{ success: boolean; message: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const input: BordroInput = useMemo(
    () => ({
      saatUcreti: parseFloat(saatUcreti) || 0,
      calismaGunSaati: parseFloat(calismaGunSaati) || 0,
      geceZammi: parseFloat(geceZammi) || 0,
      fm100: parseFloat(fm100) || 0,
      ulusal100: parseFloat(ulusal100) || 0,
      dini150: parseFloat(dini150) || 0,
      resmi200: parseFloat(resmi200) || 0,
      yolUcreti: parseFloat(yolUcreti) || 0,
      besKesintisi: parseFloat(besKesintisi) || 0,
      vakifYuzde: parseFloat(vakifYuzde) || 0,
      vergiOrani,
      ay,
    }),
    [
      saatUcreti, calismaGunSaati, geceZammi, fm100, ulusal100, dini150,
      resmi200, yolUcreti, besKesintisi, vakifYuzde, vergiOrani, ay,
    ],
  );

  const sonuc = useMemo(() => hesapla(input), [input]);

  const onAyChange = useCallback((newAy: number) => {
    setAy(newAy);
    setCalismaGunSaati(String(AY_VERILERI[newAy].gun * 7.5));
    setShowAyPicker(false);
  }, []);

  const handleApiPost = useCallback(async () => {
    setApiLoading(true);
    setApiResult(null);
    const result = await apiHesapla(input);
    setApiLoading(false);
    if (result.success) {
      setApiResult({ success: true, message: 'API başarıyla sonuç döndürdü.' });
    } else {
      const localResult = hesapla(input);
      setApiResult({
        success: false,
        message: `API ulaşılamadı (${result.status || 'ağ hatası'}). Yerel hesaplama kullanıldı.`,
      });
      void localResult;
    }
  }, [input]);

  const handleSave = useCallback(async () => {
    if (!saatUcreti || parseFloat(saatUcreti) === 0) {
      Alert.alert('Uyarı', 'Lütfen saat ücreti giriniz.');
      return;
    }

    if (!isSupabaseConfigured()) {
      Alert.alert('Ayar eksik', 'EXPO_PUBLIC_SUPABASE_URL ve EXPO_PUBLIC_SUPABASE_ANON_KEY değerlerini tanımlayın.');
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase.from('bordro_gecmis').insert({
        saat_ucreti: input.saatUcreti,
        ay: input.ay,
        calisma_gun_saati: input.calismaGunSaati,
        gece_zammi: input.geceZammi,
        fm_100: input.fm100,
        ulusal_100: input.ulusal100,
        dini_150: input.dini150,
        resmi_200: input.resmi200,
        yol_ucreti: input.yolUcreti,
        bes_kesintisi: input.besKesintisi,
        vakif_yuzde: input.vakifYuzde,
        vergi_orani: input.vergiOrani,
        brut_maas: sonuc.brut,
        net_maas: sonuc.net,
        ikramiye_net: sonuc.ikramiyeNet,
        sendika_kesintisi: sonuc.sendika,
        vergi_istisnasi: sonuc.vergiIstisnasi,
        vakif_net: sonuc.vakifNet,
        sgk_kesintisi: sonuc.sgk,
        issizlik_kesintisi: sonuc.issizlik,
        gv_kesintisi: sonuc.gv,
        dv_kesintisi: sonuc.dv,
      });
      if (error) throw error;
      Alert.alert('Başarılı', 'Hesaplama geçmişe kaydedildi.');
    } catch {
      Alert.alert('Hata', 'Kaydetme sırasında bir sorun oluştu.');
    } finally {
      setSaving(false);
    }
  }, [input, sonuc, saatUcreti]);

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        <LinearGradient
          colors={['#2563eb', '#1e40af', '#1e3a8a']}
          style={styles.header}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}>
          <View style={styles.headerContent}>
            <Calculator color="#ffffff" size={32} strokeWidth={2} />
            <Text style={styles.headerTitle}>Bordro Hesaplama</Text>
            <Text style={styles.headerSubtitle}>2026 Maaş & Mesai Hesaplama</Text>
          </View>
        </LinearGradient>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Genel Bilgiler</Text>
          <InputField
            label="Saat Ücreti (TL)"
            value={saatUcreti}
            onChangeText={setSaatUcreti}
            icon={<Wallet size={14} color="#64748b" strokeWidth={2} />}
            placeholder="0.00"
          />

          <TouchableOpacity
            style={styles.pickerButton}
            onPress={() => setShowAyPicker(!showAyPicker)}
            activeOpacity={0.7}>
            <View style={styles.inputLabelRow}>
              <Calendar size={14} color="#64748b" strokeWidth={2} />
              <Text style={styles.inputLabel}>Ay Seçimi</Text>
            </View>
            <View style={styles.pickerValueRow}>
              <Text style={styles.pickerValue}>{AY_ADLARI[ay]}</Text>
              <ChevronDown size={16} color="#94a3b8" strokeWidth={2} />
            </View>
          </TouchableOpacity>

          {showAyPicker && (
            <View style={styles.pickerDropdown}>
              {Object.entries(AY_ADLARI).map(([key, name]) => (
                <TouchableOpacity
                  key={key}
                  style={[styles.pickerItem, parseInt(key) === ay && styles.pickerItemSelected]}
                  onPress={() => onAyChange(parseInt(key))}>
                  <Text
                    style={[
                      styles.pickerItemText,
                      parseInt(key) === ay && styles.pickerItemTextSelected,
                    ]}>
                    {name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <InputField
            label="Çalışma Gün Saati"
            value={calismaGunSaati}
            onChangeText={setCalismaGunSaati}
            icon={<Clock size={14} color="#64748b" strokeWidth={2} />}
            placeholder="232.5"
          />

          <InputField
            label="Gece Zammı (Saat)"
            value={geceZammi}
            onChangeText={setGeceZammi}
            icon={<Moon size={14} color="#64748b" strokeWidth={2} />}
          />

          <TouchableOpacity
            style={styles.pickerButton}
            onPress={() => setShowVergiPicker(!showVergiPicker)}
            activeOpacity={0.7}>
            <View style={styles.inputLabelRow}>
              <Percent size={14} color="#64748b" strokeWidth={2} />
              <Text style={styles.inputLabel}>Vergi Oranı</Text>
            </View>
            <View style={styles.pickerValueRow}>
              <Text style={styles.pickerValue}>
                {VERGI_ORANLARI.find((v) => v.value === vergiOrani)?.label || '%15'}
              </Text>
              <ChevronDown size={16} color="#94a3b8" strokeWidth={2} />
            </View>
          </TouchableOpacity>

          {showVergiPicker && (
            <View style={styles.pickerDropdown}>
              {VERGI_ORANLARI.map((v) => (
                <TouchableOpacity
                  key={v.value}
                  style={[styles.pickerItem, v.value === vergiOrani && styles.pickerItemSelected]}
                  onPress={() => {
                    setVergiOrani(v.value);
                    setShowVergiPicker(false);
                  }}>
                  <Text
                    style={[
                      styles.pickerItemText,
                      v.value === vergiOrani && styles.pickerItemTextSelected,
                    ]}>
                    {v.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Mesai Bilgileri</Text>
          <View style={styles.inputGrid}>
            <View style={styles.inputGridItem}>
              <InputField
                label="Fazla Mesai (%100)"
                value={fm100}
                onChangeText={setFm100}
                icon={<Zap size={14} color="#64748b" strokeWidth={2} />}
              />
            </View>
            <View style={styles.inputGridItem}>
              <InputField
                label="Ulusal Bayram (%100)"
                value={ulusal100}
                onChangeText={setUlusal100}
                icon={<Calendar size={14} color="#64748b" strokeWidth={2} />}
              />
            </View>
            <View style={styles.inputGridItem}>
              <InputField
                label="Dini Bayram (%150)"
                value={dini150}
                onChangeText={setDini150}
                icon={<Calendar size={14} color="#64748b" strokeWidth={2} />}
              />
            </View>
            <View style={styles.inputGridItem}>
              <InputField
                label="Resmi Tatil (%200)"
                value={resmi200}
                onChangeText={setResmi200}
                icon={<Calendar size={14} color="#64748b" strokeWidth={2} />}
              />
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Kesinti & Ek Ödemeler</Text>
          <View style={styles.inputGrid}>
            <View style={styles.inputGridItem}>
              <InputField
                label="Yol Ücreti"
                value={yolUcreti}
                onChangeText={setYolUcreti}
                icon={<Car size={14} color="#64748b" strokeWidth={2} />}
              />
            </View>
            <View style={styles.inputGridItem}>
              <InputField
                label="BES Kesintisi"
                value={besKesintisi}
                onChangeText={setBesKesintisi}
                icon={<Wallet size={14} color="#64748b" strokeWidth={2} />}
              />
            </View>
            <View style={styles.inputGridItem}>
              <InputField
                label="Vakıf Yüzdesi (%)"
                value={vakifYuzde}
                onChangeText={setVakifYuzde}
                icon={<Building2 size={14} color="#64748b" strokeWidth={2} />}
              />
            </View>
          </View>
        </View>

        <View style={styles.resultsCard}>
          <LinearGradient
            colors={['#1e40af', '#2563eb']}
            style={styles.netMaasBox}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}>
            <Text style={styles.netMaasLabel}>Ödenecek Net Maaş</Text>
            <Text style={styles.netMaasValue}>{formatTL(sonuc.net)}</Text>
          </LinearGradient>

          <View style={styles.resultsGrid}>
            <View style={styles.resultItem}>
              <Text style={styles.resultLabel}>Brüt Maaş</Text>
              <Text style={styles.resultValue}>{formatNumber(sonuc.brut)}</Text>
            </View>
            <View style={styles.resultItem}>
              <Text style={styles.resultLabel}>SGK Kesintisi</Text>
              <Text style={styles.resultValueNegative}>-{formatNumber(sonuc.sgk)}</Text>
            </View>
            <View style={styles.resultItem}>
              <Text style={styles.resultLabel}>İşsizlik</Text>
              <Text style={styles.resultValueNegative}>-{formatNumber(sonuc.issizlik)}</Text>
            </View>
            <View style={styles.resultItem}>
              <Text style={styles.resultLabel}>Gelir Vergisi</Text>
              <Text style={styles.resultValueNegative}>-{formatNumber(sonuc.gv)}</Text>
            </View>
            <View style={styles.resultItem}>
              <Text style={styles.resultLabel}>Damga Vergisi</Text>
              <Text style={styles.resultValueNegative}>-{formatNumber(sonuc.dv)}</Text>
            </View>
            <View style={styles.resultItem}>
              <Text style={styles.resultLabel}>Sendika</Text>
              <Text style={styles.resultValueNegative}>-{formatNumber(sonuc.sendika)}</Text>
            </View>
            <View style={styles.resultItem}>
              <Text style={styles.resultLabel}>Vakıf Net</Text>
              <Text style={styles.resultValueNegative}>-{formatNumber(sonuc.vakifNet)}</Text>
            </View>
            <View style={styles.resultItem}>
              <Text style={styles.resultLabel}>Vergi İstisnası</Text>
              <Text style={styles.resultValuePositive}>{formatNumber(sonuc.vergiIstisnasi)}</Text>
            </View>
          </View>

          <View style={styles.ikramiyeBox}>
            <Text style={styles.ikramiyeLabel}>30 Günlük Net İkramiye</Text>
            <Text style={styles.ikramiyeValue}>{formatTL(sonuc.ikramiyeNet)}</Text>
          </View>
        </View>

        {apiResult && (
          <View
            style={[
              styles.apiResultBox,
              apiResult.success ? styles.apiResultSuccess : styles.apiResultWarning,
            ]}>
            <Text style={styles.apiResultText}>{apiResult.message}</Text>
          </View>
        )}

        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={styles.apiButton}
            onPress={handleApiPost}
            disabled={apiLoading}
            activeOpacity={0.8}>
            {apiLoading ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <>
                <CloudUpload color="#ffffff" size={18} strokeWidth={2} />
                <Text style={styles.apiButtonText}>API'ye Gönder</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleSave}
            disabled={saving}
            activeOpacity={0.8}>
            {saving ? (
              <ActivityIndicator color="#2563eb" size="small" />
            ) : (
              <>
                <Save color="#2563eb" size={18} strokeWidth={2} />
                <Text style={styles.saveButtonText}>Geçmişe Kaydet</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f1f5f9',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    paddingTop: Platform.OS === 'web' ? 20 : 50,
    paddingHorizontal: 20,
    paddingBottom: 24,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerContent: {
    alignItems: 'center',
  },
  headerTitle: {
    fontFamily: 'Inter-Bold',
    fontSize: 24,
    color: '#ffffff',
    marginTop: 8,
  },
  headerSubtitle: {
    fontFamily: 'Inter-Regular',
    fontSize: 13,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 4,
  },
  card: {
    backgroundColor: '#ffffff',
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    padding: 16,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8 },
      android: { elevation: 3 },
      web: { boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
    }),
  },
  cardTitle: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 14,
    color: '#1e293b',
    marginBottom: 14,
  },
  inputGroup: {
    marginBottom: 12,
  },
  inputLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  inputLabel: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 12,
    color: '#64748b',
  },
  input: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    fontFamily: 'Inter-Regular',
    color: '#1e293b',
    backgroundColor: '#f8fafc',
  },
  inputGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  inputGridItem: {
    flex: 1,
    minWidth: '45%',
  },
  pickerButton: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#f8fafc',
    marginBottom: 12,
  },
  pickerValueRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  pickerValue: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 15,
    color: '#1e293b',
  },
  pickerDropdown: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    backgroundColor: '#ffffff',
    marginBottom: 12,
    overflow: 'hidden',
  },
  pickerItem: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  pickerItemSelected: {
    backgroundColor: '#eff6ff',
  },
  pickerItemText: {
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    color: '#475569',
  },
  pickerItemTextSelected: {
    fontFamily: 'Inter-SemiBold',
    color: '#2563eb',
  },
  resultsCard: {
    backgroundColor: '#ffffff',
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    padding: 16,
    overflow: 'hidden',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8 },
      android: { elevation: 3 },
      web: { boxShadow: '0 2px 8px rgba(0,0,0,0.06)' },
    }),
  },
  netMaasBox: {
    borderRadius: 16,
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  netMaasLabel: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 13,
    color: 'rgba(255,255,255,0.85)',
  },
  netMaasValue: {
    fontFamily: 'Inter-Bold',
    fontSize: 28,
    color: '#ffffff',
    marginTop: 6,
  },
  resultsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 16,
  },
  resultItem: {
    flex: 1,
    minWidth: '47%',
    backgroundColor: '#f8fafc',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  resultLabel: {
    fontFamily: 'Inter-Regular',
    fontSize: 11,
    color: '#94a3b8',
  },
  resultValue: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 15,
    color: '#1e293b',
    marginTop: 2,
  },
  resultValueNegative: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 15,
    color: '#dc2626',
    marginTop: 2,
  },
  resultValuePositive: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 15,
    color: '#16a34a',
    marginTop: 2,
  },
  ikramiyeBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    backgroundColor: '#ecfdf5',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#d1fae5',
  },
  ikramiyeLabel: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 13,
    color: '#065f46',
  },
  ikramiyeValue: {
    fontFamily: 'Inter-Bold',
    fontSize: 16,
    color: '#047857',
  },
  apiResultBox: {
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  apiResultSuccess: {
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#a7f3d0',
  },
  apiResultWarning: {
    backgroundColor: '#fffbeb',
    borderWidth: 1,
    borderColor: '#fde68a',
  },
  apiResultText: {
    fontFamily: 'Inter-Regular',
    fontSize: 13,
    color: '#1e293b',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    marginHorizontal: 16,
    marginTop: 16,
  },
  apiButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#2563eb',
    borderRadius: 14,
    paddingVertical: 14,
  },
  apiButtonText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 14,
    color: '#ffffff',
  },
  saveButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#ffffff',
    borderRadius: 14,
    paddingVertical: 14,
    borderWidth: 2,
    borderColor: '#2563eb',
  },
  saveButtonText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 14,
    color: '#2563eb',
  },
});
