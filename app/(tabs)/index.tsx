import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { History, Trash2, Wallet, TrendingUp, Calendar } from 'lucide-react-native';
import { supabase, isSupabaseConfigured, type BordroKayit } from '@/lib/supabase';
import { formatTL, AY_ADLARI } from '@/lib/bordro';

export default function HistoryScreen() {
  const [records, setRecords] = useState<BordroKayit[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchRecords = useCallback(async () => {
    if (!isSupabaseConfigured()) {
      setRecords([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    const { data, error } = await supabase
      .from('bordro_gecmis')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) {
      Alert.alert('Hata', 'Geçmiş kayıtları yüklenemedi.');
      setRecords([]);
    } else {
      setRecords((data as BordroKayit[]) || []);
    }
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchRecords();
  }, [fetchRecords]);

  const handleDelete = useCallback((id: string) => {
    if (!isSupabaseConfigured()) {
      Alert.alert('Ayar eksik', 'Supabase ayarları yapılmadan kayıt silinemez.');
      return;
    }

    Alert.alert('Silme Onayı', 'Bu kaydı silmek istediğinize emin misiniz?', [
      { text: 'İptal', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase.from('bordro_gecmis').delete().eq('id', id);
          if (error) {
            Alert.alert('Hata', 'Kayıt silinemedi.');
          } else {
            setRecords((prev) => prev.filter((r) => r.id !== id));
          }
        },
      },
    ]);
  }, []);

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString('tr-TR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer} edges={['bottom']}>
        <ActivityIndicator size="large" color="#2563eb" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <LinearGradient
        colors={['#2563eb', '#1e40af', '#1e3a8a']}
        style={styles.header}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}>
        <View style={styles.headerContent}>
          <History color="#ffffff" size={32} strokeWidth={2} />
          <Text style={styles.headerTitle}>Hesaplama Geçmişi</Text>
          <Text style={styles.headerSubtitle}>{records.length} kayıt</Text>
        </View>
      </LinearGradient>

      <FlatList
        data={records}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#2563eb']} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <History size={48} color="#cbd5e1" strokeWidth={1.5} />
            <Text style={styles.emptyTitle}>Henüz kayıt yok</Text>
            <Text style={styles.emptySubtitle}>
              Hesapla sekmesinden bir bordro hesaplayıp geçmişe kaydedin.
            </Text>
          </View>
        }
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        renderItem={({ item }) => (
          <View style={styles.recordCard}>
            <View style={styles.recordHeader}>
              <View style={styles.recordHeaderLeft}>
                <View style={styles.monthBadge}>
                  <Calendar size={12} color="#2563eb" strokeWidth={2} />
                  <Text style={styles.monthBadgeText}>{AY_ADLARI[item.ay] || 'Ay'}</Text>
                </View>
                <Text style={styles.recordDate}>{formatDate(item.created_at)}</Text>
              </View>
              <TouchableOpacity
                onPress={() => handleDelete(item.id)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Trash2 size={18} color="#dc2626" strokeWidth={2} />
              </TouchableOpacity>
            </View>

            <View style={styles.recordNetRow}>
              <View style={styles.netItem}>
                <Wallet size={14} color="#64748b" strokeWidth={2} />
                <Text style={styles.netItemLabel}>Net Maaş</Text>
              </View>
              <Text style={styles.netItemValue}>{formatTL(item.net_maas)}</Text>
            </View>
            <View style={styles.recordNetRow}>
              <View style={styles.netItem}>
                <TrendingUp size={14} color="#64748b" strokeWidth={2} />
                <Text style={styles.netItemLabel}>İkramiye</Text>
              </View>
              <Text style={styles.netItemValue}>{formatTL(item.ikramiye_net)}</Text>
            </View>

            <View style={styles.recordDetails}>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Brüt</Text>
                <Text style={styles.detailValue}>{formatTL(item.brut_maas)}</Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Saat Ücreti</Text>
                <Text style={styles.detailValue}>{item.saat_ucreti.toLocaleString('tr-TR')} TL</Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>SGK</Text>
                <Text style={styles.detailValueNegative}>-{formatTL(item.sgk_kesintisi)}</Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>GV</Text>
                <Text style={styles.detailValueNegative}>-{formatTL(item.gv_kesintisi)}</Text>
              </View>
            </View>
          </View>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f1f5f9',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    paddingTop: 50,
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
  emptyContainer: {
    alignItems: 'center',
    paddingTop: 80,
    paddingHorizontal: 30,
  },
  emptyTitle: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
    color: '#64748b',
    marginTop: 16,
  },
  emptySubtitle: {
    fontFamily: 'Inter-Regular',
    fontSize: 13,
    color: '#94a3b8',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  recordCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
  },
  recordHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  recordHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  monthBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#eff6ff',
    borderRadius: 8,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  monthBadgeText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 12,
    color: '#2563eb',
  },
  recordDate: {
    fontFamily: 'Inter-Regular',
    fontSize: 12,
    color: '#94a3b8',
  },
  recordNetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  netItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  netItemLabel: {
    fontFamily: 'Inter-Regular',
    fontSize: 13,
    color: '#64748b',
  },
  netItemValue: {
    fontFamily: 'Inter-Bold',
    fontSize: 16,
    color: '#1e293b',
  },
  recordDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  detailItem: {
    flex: 1,
    minWidth: '47%',
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  detailLabel: {
    fontFamily: 'Inter-Regular',
    fontSize: 10,
    color: '#94a3b8',
  },
  detailValue: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 13,
    color: '#1e293b',
    marginTop: 2,
  },
  detailValueNegative: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 13,
    color: '#dc2626',
    marginTop: 2,
  },
});
