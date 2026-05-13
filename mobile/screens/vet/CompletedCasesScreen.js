import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  Dimensions,
  TouchableOpacity,
  Modal,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LineChart, PieChart } from 'react-native-chart-kit';
import { Theme } from '../../constants/Theme';
import { useNavigation } from '@react-navigation/native';
import { consultationAPI } from '../../config/api';
import { wp, hp, rf } from '../../utils/responsive';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width } = Dimensions.get('window');

const TIME_FILTERS = [
  { id: '7days', label: 'Last 7 Days' },
  { id: '30days', label: 'Last 30 Days' },
  { id: '6months', label: 'Last 6 Months' },
  { id: 'all', label: 'All Time' },
];

const SPECIES_FILTERS = [
  { id: 'all', label: 'All Species' },
  { id: 'Cattle', label: 'Cattle' },
  { id: 'Goat', label: 'Goat' },
  { id: 'Buffalo', label: 'Buffalo' },
  { id: 'Other', label: 'Other' },
];

const CASE_TYPE_FILTERS = [
  { id: 'all', label: 'All Types' },
  { id: 'consultation', label: 'Consultation' },
  { id: 'prescription', label: 'Prescription' },
  { id: 'followup', label: 'Follow-up' },
];

export default function CompletedCasesScreen() {
  const navigation = useNavigation();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [allCompletedCases, setAllCompletedCases] = useState([]);
  const [filteredCases, setFilteredCases] = useState([]);
  const [chartData, setChartData] = useState({
    weeklyData: { labels: [], datasets: [] },
    speciesData: [],
    outcomeData: [],
    totalCases: 0,
  });

  // Filter states
  const [timeFilter, setTimeFilter] = useState('30days');
  const [speciesFilter, setSpeciesFilter] = useState('all');
  const [caseTypeFilter, setCaseTypeFilter] = useState('all');
  const [showTimeModal, setShowTimeModal] = useState(false);
  const [showSpeciesModal, setShowSpeciesModal] = useState(false);
  const [showCaseTypeModal, setShowCaseTypeModal] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [allCompletedCases, timeFilter, speciesFilter, caseTypeFilter]);

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Load completed consultations
      const consultationsResponse = await consultationAPI.getVetConsultations();
      if (consultationsResponse.data.success) {
        const consultations = consultationsResponse.data.data || [];
        const completed = consultations.filter((c) => c.status === 'completed');
        setAllCompletedCases(completed);
      }
    } catch (error) {
      console.error('Error loading completed cases:', error);
      setAllCompletedCases([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...allCompletedCases];

    // Time filter
    const now = new Date();
    if (timeFilter === '7days') {
      const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      filtered = filtered.filter((c) => {
        const completedDate = new Date(c.completedAt || c.updatedAt || c.createdAt);
        return completedDate >= sevenDaysAgo;
      });
    } else if (timeFilter === '30days') {
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      filtered = filtered.filter((c) => {
        const completedDate = new Date(c.completedAt || c.updatedAt || c.createdAt);
        return completedDate >= thirtyDaysAgo;
      });
    } else if (timeFilter === '6months') {
      const sixMonthsAgo = new Date(now.getTime() - 6 * 30 * 24 * 60 * 60 * 1000);
      filtered = filtered.filter((c) => {
        const completedDate = new Date(c.completedAt || c.updatedAt || c.createdAt);
        return completedDate >= sixMonthsAgo;
      });
    }
    // 'all' means no time filter

    // Species filter
    if (speciesFilter !== 'all') {
      filtered = filtered.filter((c) => {
        const animalType = c.animalId?.animalType || c.animalType || 'Other';
        return animalType === speciesFilter;
      });
    }

    // Case type filter (simplified - can be enhanced based on actual data structure)
    if (caseTypeFilter !== 'all') {
      // This is a placeholder - adjust based on your data structure
      // filtered = filtered.filter((c) => c.type === caseTypeFilter);
    }

    setFilteredCases(filtered);
    processChartData(filtered);
  };

  const processChartData = (cases) => {
    const totalCases = cases.length || 0;
    
    // Weekly data based on filtered cases
    const weeklyData = calculateWeeklyData(cases, timeFilter);

    // Species distribution
    const speciesCounts = {};
    cases.forEach((caseItem) => {
      const species = caseItem.animalId?.animalType || caseItem.animalType || 'Other';
      speciesCounts[species] = (speciesCounts[species] || 0) + 1;
    });

    // Ensure we have at least default values
    const totalSpeciesCount = Object.values(speciesCounts).reduce((sum, val) => sum + val, 0);
    if (totalSpeciesCount === 0) {
      speciesCounts['Cattle'] = 0;
      speciesCounts['Goat'] = 0;
      speciesCounts['Buffalo'] = 0;
      speciesCounts['Other'] = 0;
    }

    // Calculate "Other" as sum of all non-listed species
    const listedSpecies = ['Cattle', 'Goat', 'Buffalo'];
    const otherCount = Object.keys(speciesCounts)
      .filter((key) => !listedSpecies.includes(key))
      .reduce((sum, key) => sum + (speciesCounts[key] || 0), 0);

    const speciesData = [
      {
        name: 'Cattle',
        value: speciesCounts['Cattle'] || 0,
        color: '#16a34a',
        legendFontColor: '#6b7280',
        legendFontSize: 12,
      },
      {
        name: 'Goat',
        value: speciesCounts['Goat'] || 0,
        color: '#2563eb',
        legendFontColor: '#6b7280',
        legendFontSize: 12,
      },
      {
        name: 'Buffalo',
        value: speciesCounts['Buffalo'] || 0,
        color: '#9333ea',
        legendFontColor: '#6b7280',
        legendFontSize: 12,
      },
      {
        name: 'Other',
        value: otherCount || speciesCounts['Other'] || 0,
        color: '#facc15',
        legendFontColor: '#6b7280',
        legendFontSize: 12,
      },
    ];

    // Outcome distribution (simplified - can be enhanced)
    const outcomeData = calculateOutcomeData(cases);

    setChartData({
      weeklyData,
      speciesData,
      outcomeData,
      totalCases,
    });
  };

  const calculateWeeklyData = (cases, timeFilterType) => {
    const now = new Date();
    let weeks = 4;
    let daysPerPeriod = 7;

    if (timeFilterType === '7days') {
      weeks = 1;
      daysPerPeriod = 7;
    } else if (timeFilterType === '30days') {
      weeks = 4;
      daysPerPeriod = 7;
    } else if (timeFilterType === '6months') {
      weeks = 6;
      daysPerPeriod = 30;
    } else {
      weeks = 4;
      daysPerPeriod = 7;
    }

    const labels = [];
    const data = [];

    for (let i = weeks - 1; i >= 0; i--) {
      const periodStart = new Date(now.getTime() - (i + 1) * daysPerPeriod * 24 * 60 * 60 * 1000);
      const periodEnd = new Date(now.getTime() - i * daysPerPeriod * 24 * 60 * 60 * 1000);
      
      if (timeFilterType === '7days') {
        labels.push(`Day ${i + 1}`);
      } else {
        labels.push(`Week ${weeks - i}`);
      }

      const count = cases.filter((c) => {
        const completedDate = new Date(c.completedAt || c.updatedAt || c.createdAt);
        return completedDate >= periodStart && completedDate < periodEnd;
      }).length;

      data.push(count);
    }

    return {
      labels,
      datasets: [{ data }],
    };
  };

  const calculateOutcomeData = (cases) => {
    // Simplified outcome calculation
    // In real app, this would come from case data
    const total = cases.length || 1;
    return [
      { label: 'Recovered', percentage: Math.round((total * 0.75) / total * 100), color: '#16a34a' },
      { label: 'Managed', percentage: Math.round((total * 0.15) / total * 100), color: '#2563eb' },
      { label: 'Referred', percentage: Math.round((total * 0.10) / total * 100), color: '#facc15' },
    ];
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const getTimeFilterLabel = () => {
    return TIME_FILTERS.find((f) => f.id === timeFilter)?.label || 'Last 30 Days';
  };

  const getSpeciesFilterLabel = () => {
    return SPECIES_FILTERS.find((f) => f.id === speciesFilter)?.label || 'All Species';
  };

  const getCaseTypeFilterLabel = () => {
    return CASE_TYPE_FILTERS.find((f) => f.id === caseTypeFilter)?.label || 'Case Type';
  };

  const renderFilterModal = (visible, onClose, options, selectedId, onSelect, title) => (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={onClose}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{title}</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="#6b7280" />
            </TouchableOpacity>
          </View>
          <FlatList
            data={options}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.modalItem,
                  selectedId === item.id && styles.modalItemSelected,
                ]}
                onPress={() => {
                  onSelect(item.id);
                  onClose();
                }}
              >
                <Text
                  style={[
                    styles.modalItemText,
                    selectedId === item.id && styles.modalItemTextSelected,
                  ]}
                >
                  {item.label}
                </Text>
                {selectedId === item.id && (
                  <Ionicons name="checkmark" size={20} color="#16a34a" />
                )}
              </TouchableOpacity>
            )}
          />
        </View>
      </TouchableOpacity>
    </Modal>
  );

  if (loading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color="#16a34a" />
      </View>
    );
  }

  // Calculate donut chart segments
  const totalSpecies = chartData.speciesData.reduce((sum, item) => sum + item.value, 0);
  const cattlePercent = totalSpecies > 0 ? Math.round((chartData.speciesData[0]?.value / totalSpecies) * 100) : 0;
  const goatPercent = totalSpecies > 0 ? Math.round((chartData.speciesData[1]?.value / totalSpecies) * 100) : 0;
  const buffaloPercent = totalSpecies > 0 ? Math.round((chartData.speciesData[2]?.value / totalSpecies) * 100) : 0;
  const otherPercent = totalSpecies > 0 ? Math.round((chartData.speciesData[3]?.value / totalSpecies) * 100) : 0;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color="#11182b" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Completed Cases</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#16a34a']} />
        }
      >
        {/* Filter Buttons */}
        <View style={styles.filterContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
            <TouchableOpacity
              style={[styles.filterButton, timeFilter === '30days' && styles.filterButtonActive]}
              onPress={() => setShowTimeModal(true)}
            >
              <Ionicons name="calendar" size={rf(16)} color={timeFilter === '30days' ? '#16a34a' : '#6b7280'} />
              <Text style={[styles.filterText, timeFilter === '30days' && styles.filterTextActive]}>
                {getTimeFilterLabel()}
              </Text>
              <Ionicons name="chevron-down" size={rf(16)} color={timeFilter === '30days' ? '#16a34a' : '#6b7280'} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.filterButton, speciesFilter !== 'all' && styles.filterButtonActive]}
              onPress={() => setShowSpeciesModal(true)}
            >
              <Text style={[styles.filterText, speciesFilter !== 'all' && styles.filterTextActive]}>
                {getSpeciesFilterLabel()}
              </Text>
              <Ionicons name="chevron-down" size={rf(16)} color={speciesFilter !== 'all' ? '#16a34a' : '#6b7280'} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.filterButton, caseTypeFilter !== 'all' && styles.filterButtonActive]}
              onPress={() => setShowCaseTypeModal(true)}
            >
              <Text style={[styles.filterText, caseTypeFilter !== 'all' && styles.filterTextActive]}>
                {getCaseTypeFilterLabel()}
              </Text>
              <Ionicons name="chevron-down" size={rf(16)} color={caseTypeFilter !== 'all' ? '#16a34a' : '#6b7280'} />
            </TouchableOpacity>
          </ScrollView>
        </View>

        {/* Cases Completed Over Time */}
        <View style={styles.chartCard}>
          <Text style={styles.chartTitle}>Cases Completed Over Time</Text>
          <View style={styles.chartContainer}>
            {chartData.weeklyData.labels.length > 0 ? (
              <LineChart
                data={chartData.weeklyData}
                width={width - wp(10)}
                height={hp(22)}
                chartConfig={{
                  backgroundColor: '#ffffff',
                  backgroundGradientFrom: '#ffffff',
                  backgroundGradientTo: '#ffffff',
                  decimalPlaces: 0,
                  color: (opacity = 1) => `rgba(22, 163, 74, ${opacity})`,
                  labelColor: (opacity = 1) => `rgba(107, 114, 128, ${opacity})`,
                  strokeWidth: 2.5,
                  fillShadowGradient: '#16a34a',
                  fillShadowGradientOpacity: 0.2,
                  propsForBackgroundLines: {
                    strokeDasharray: '',
                    stroke: '#e5e7eb',
                    strokeWidth: 1,
                  },
                  propsForLabels: {
                    fontSize: rf(10),
                  },
                }}
                bezier
                style={styles.chart}
                withInnerLines={true}
                withOuterLines={false}
                withVerticalLabels={true}
                withHorizontalLabels={true}
                segments={4}
                fromZero={true}
              />
            ) : (
              <View style={styles.emptyChart}>
                <Text style={styles.emptyChartText}>No data available</Text>
              </View>
            )}
          </View>
        </View>

        {/* Completed Cases by Species */}
        <View style={styles.chartCard}>
          <Text style={styles.chartTitle}>Completed Cases by Species</Text>
          <View style={styles.speciesContainer}>
            {/* Donut Chart */}
            <View style={styles.donutContainer}>
              <View style={styles.pieChartWrapper}>
                {totalSpecies > 0 ? (
                  <PieChart
                    data={chartData.speciesData}
                    width={wp(32)}
                    height={wp(32)}
                    chartConfig={{
                      color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                    }}
                    accessor="value"
                    backgroundColor="transparent"
                    paddingLeft="0"
                    absolute={false}
                    hasLegend={false}
                  />
                ) : null}
                <View style={styles.donutOverlay}>
                  <View style={styles.donutCenter}>
                    <Text style={styles.donutTotal}>{chartData.totalCases}</Text>
                    <Text style={styles.donutLabel}>Total</Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Legend */}
            <View style={styles.legendContainer}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#16a34a' }]} />
                <Text style={styles.legendLabel}>Cattle</Text>
                <Text style={styles.legendValue}>{cattlePercent}%</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#2563eb' }]} />
                <Text style={styles.legendLabel}>Goat</Text>
                <Text style={styles.legendValue}>{goatPercent}%</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#9333ea' }]} />
                <Text style={styles.legendLabel}>Buffalo</Text>
                <Text style={styles.legendValue}>{buffaloPercent}%</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: '#facc15' }]} />
                <Text style={styles.legendLabel}>Other</Text>
                <Text style={styles.legendValue}>{otherPercent}%</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Case Outcome Distribution */}
        <View style={styles.chartCard}>
          <Text style={styles.chartTitle}>Case Outcome Distribution</Text>
          <View style={styles.outcomeContainer}>
            {chartData.outcomeData.map((outcome, index) => (
              <View key={index} style={styles.outcomeItem}>
                <View style={styles.outcomeHeader}>
                  <Text style={styles.outcomeLabel}>{outcome.label}</Text>
                  <Text style={styles.outcomePercentage}>{outcome.percentage}%</Text>
                </View>
                <View style={styles.progressBarContainer}>
                  <View style={[styles.progressBar, { width: `${outcome.percentage}%`, backgroundColor: outcome.color }]} />
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* Bottom padding */}
        <View style={{ height: hp(4) }} />
      </ScrollView>

      {/* Filter Modals */}
      {renderFilterModal(
        showTimeModal,
        () => setShowTimeModal(false),
        TIME_FILTERS,
        timeFilter,
        setTimeFilter,
        'Select Time Period'
      )}
      {renderFilterModal(
        showSpeciesModal,
        () => setShowSpeciesModal(false),
        SPECIES_FILTERS,
        speciesFilter,
        setSpeciesFilter,
        'Select Species'
      )}
      {renderFilterModal(
        showCaseTypeModal,
        () => setShowCaseTypeModal(false),
        CASE_TYPE_FILTERS,
        caseTypeFilter,
        setCaseTypeFilter,
        'Select Case Type'
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f3f4f6',
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    backgroundColor: '#ffffff',
    paddingTop: hp(2),
    paddingBottom: hp(2),
    paddingHorizontal: wp(4),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  headerTitle: {
    fontSize: rf(20),
    fontWeight: '700',
    color: '#11182b',
    letterSpacing: -0.3,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: wp(4),
  },
  filterContainer: {
    marginBottom: hp(3),
  },
  filterScroll: {
    paddingRight: wp(4),
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.5),
    borderRadius: 22,
    marginRight: wp(3),
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
    gap: wp(2),
    minHeight: hp(4.5),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  filterButtonActive: {
    backgroundColor: 'rgba(22, 163, 74, 0.1)',
    borderColor: '#16a34a',
    borderWidth: 1.5,
  },
  filterText: {
    fontSize: rf(13),
    color: '#6b7280',
    fontWeight: '600',
  },
  filterTextActive: {
    color: '#16a34a',
    fontWeight: '700',
  },
  chartCard: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: wp(4.5),
    marginBottom: hp(3),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.04)',
  },
  chartTitle: {
    fontSize: rf(16),
    fontWeight: '700',
    color: '#11182b',
    marginBottom: hp(2.5),
    letterSpacing: -0.2,
  },
  chartContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  chart: {
    marginVertical: hp(1),
    borderRadius: 16,
  },
  emptyChart: {
    height: hp(22),
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyChartText: {
    fontSize: rf(14),
    color: '#9ca3af',
  },
  speciesContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(6),
    flexWrap: 'wrap',
  },
  donutContainer: {
    width: wp(32),
    height: wp(32),
    justifyContent: 'center',
    alignItems: 'center',
  },
  pieChartWrapper: {
    width: wp(32),
    height: wp(32),
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  donutOverlay: {
    position: 'absolute',
    width: wp(20),
    height: wp(20),
    borderRadius: wp(10),
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  donutCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  donutTotal: {
    fontSize: rf(24),
    fontWeight: '800',
    color: '#11182b',
    letterSpacing: -0.5,
  },
  donutLabel: {
    fontSize: rf(11),
    color: '#6b7280',
    fontWeight: '500',
  },
  legendContainer: {
    flex: 1,
    gap: hp(2),
    minWidth: wp(40),
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: wp(2.5),
  },
  legendDot: {
    width: wp(3.5),
    height: wp(3.5),
    borderRadius: wp(1.75),
  },
  legendLabel: {
    flex: 1,
    fontSize: rf(13.5),
    color: '#6b7280',
    fontWeight: '500',
  },
  legendValue: {
    fontSize: rf(13.5),
    fontWeight: '700',
    color: '#11182b',
  },
  outcomeContainer: {
    gap: hp(2.5),
  },
  outcomeItem: {
    gap: hp(1),
  },
  outcomeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  outcomeLabel: {
    fontSize: rf(13.5),
    color: '#6b7280',
    fontWeight: '500',
  },
  outcomePercentage: {
    fontSize: rf(13.5),
    fontWeight: '700',
    color: '#11182b',
  },
  progressBarContainer: {
    width: '100%',
    height: hp(1),
    backgroundColor: '#e5e7eb',
    borderRadius: 6,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 6,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: hp(50),
    paddingBottom: hp(4),
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: wp(5),
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  modalTitle: {
    fontSize: rf(18),
    fontWeight: '700',
    color: '#11182b',
  },
  modalItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: wp(5),
    paddingVertical: hp(2),
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  modalItemSelected: {
    backgroundColor: 'rgba(22, 163, 74, 0.05)',
  },
  modalItemText: {
    fontSize: rf(15),
    color: '#6b7280',
    fontWeight: '500',
  },
  modalItemTextSelected: {
    color: '#16a34a',
    fontWeight: '700',
  },
});
