import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Image,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Animated,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { PieChart } from 'react-native-chart-kit';
import { Theme } from '../../constants/Theme';
import { Card } from '../../components/common/Card';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { farmerAPI, testConnection, getApiBaseUrl, newsAPI } from '../../config/api';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { wp, hp, rf } from '../../utils/responsive';
import Svg, { Path, Circle, G, Text as SvgText } from 'react-native-svg';

const { width } = Dimensions.get('window');

const INITIAL_ALERT_CATEGORIES = {
  withdrawal: 0,
  treatment: 0,
  mrl: 0,
  overdose: 0,
  amu: 0,
  amr: 0,
};

const formatAlertTimestamp = (date) => {
  if (!date) return '';
  const dt = new Date(date);
  const time = dt
    .toLocaleString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
    .replace(' ', '');
  const day = dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  return `${time} ${day}`;
};

const categorizeAlert = (alert) => {
  const text = `${alert.title || ''} ${alert.message || ''}`.toLowerCase();
  const metadata = alert.metadata || {};

  if (text.includes('overdose') || metadata.safeLimit) return 'overdose';
  if (text.includes('withdrawal') || metadata.withdrawalEndDate) return 'withdrawal';
  if (text.includes('mrl') || metadata.mrlLimit || metadata.mrlValue) return 'mrl';
  if (text.includes('amu') || metadata.amuRisk) return 'amu';
  if (text.includes('amr') || text.includes('antimicrobial')) return 'amr';
  if (text.includes('treatment')) return 'treatment';

  return 'treatment';
};

const calculateAlertCategories = (alertsList = []) => {
  const counts = { ...INITIAL_ALERT_CATEGORIES };
  alertsList.forEach((alert) => {
    const key = categorizeAlert(alert);
    counts[key] = (counts[key] || 0) + 1;
  });
  return counts;
};

const mapAlertForSmartCard = (alert) => ({
  id: alert._id,
  type: alert.type || 'info',
  title: alert.title,
  message: alert.message || alert.title || 'Alert',
  timestamp: alert.createdAt || new Date().toISOString(),
});

// Animal Species Card Component
const AnimalSpeciesCard = ({ species, count, hindiName, imageUrl }) => {
  return (
    <TouchableOpacity
      style={styles.animalCard}
      activeOpacity={0.9}
    >
      <Image
        source={{ uri: imageUrl }}
        style={styles.animalCardImage}
        resizeMode="cover"
        cache="force-cache" // Cache images for faster loading
      />
      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.5)', 'rgba(0,0,0,0.7)']}
        style={styles.animalCardGradient}
      />
      <View style={styles.animalCardContent}>
        <Text style={styles.animalCardHindi}>{hindiName}</Text>
        <Text style={styles.animalCardCount}>{count}</Text>
      </View>
    </TouchableOpacity>
  );
};

// Donut Chart Component
const DonutChart = ({ data, total }) => {
  const chartSize = width - wp(16);
  const radius = chartSize / 4;
  const centerX = chartSize / 2;
  const centerY = chartSize / 2;
  const innerRadius = radius * 0.6;
  const outerRadius = radius;
  
  // Species colors matching the image
  const speciesColors = {
    cow: '#FFC107',      // Yellow
    buffalo: '#FF9800',  // Orange
    buffaloes: '#FF9800', // Orange (plural)
    goat: '#F44336',     // Red
    goats: '#F44336',    // Red (plural)
    sheep: '#9C27B0',    // Purple
    poultry: '#2196F3',  // Blue
    other: '#9E9E9E',    // Gray
  };
  
  // Species labels
  const speciesLabels = {
    cow: 'Cows',
    cows: 'Cows',
    buffalo: 'Buffaloes',
    buffaloes: 'Buffaloes',
    goat: 'Goats',
    goats: 'Goats',
    sheep: 'Sheep',
    poultry: 'Poultry',
    other: 'Others',
  };
  
  // Convert data to array format
  const chartData = Object.entries(data || {}).map(([species, count]) => ({
    species,
    count,
    label: speciesLabels[species.toLowerCase()] || species.charAt(0).toUpperCase() + species.slice(1),
    color: speciesColors[species.toLowerCase()] || '#9E9E9E',
  })).filter(item => item.count > 0);
  
  // Calculate angles for each segment
  let currentAngle = -90; // Start from top
  const totalCount = chartData.reduce((sum, item) => sum + item.count, 0) || total || 0;
  
  const segments = chartData.map((item, index) => {
    const percentage = totalCount > 0 ? item.count / totalCount : 0;
    const angle = percentage * 360;
    const startAngle = currentAngle;
    const endAngle = currentAngle + angle;
    
    // Calculate arc path
    const startAngleRad = (startAngle * Math.PI) / 180;
    const endAngleRad = (endAngle * Math.PI) / 180;
    
    const x1 = centerX + outerRadius * Math.cos(startAngleRad);
    const y1 = centerY + outerRadius * Math.sin(startAngleRad);
    const x2 = centerX + outerRadius * Math.cos(endAngleRad);
    const y2 = centerY + outerRadius * Math.sin(endAngleRad);
    
    const x3 = centerX + innerRadius * Math.cos(endAngleRad);
    const y3 = centerY + innerRadius * Math.sin(endAngleRad);
    const x4 = centerX + innerRadius * Math.cos(startAngleRad);
    const y4 = centerY + innerRadius * Math.sin(startAngleRad);
    
    const largeArcFlag = angle > 180 ? 1 : 0;
    
    const pathData = [
      `M ${x1} ${y1}`,
      `A ${outerRadius} ${outerRadius} 0 ${largeArcFlag} 1 ${x2} ${y2}`,
      `L ${x3} ${y3}`,
      `A ${innerRadius} ${innerRadius} 0 ${largeArcFlag} 0 ${x4} ${y4}`,
      'Z',
    ].join(' ');
    
    currentAngle = endAngle;
    
    return {
      ...item,
      pathData,
      startAngle,
      endAngle,
    };
  });
  
  if (totalCount === 0) {
    return (
      <View style={styles.donutChartContainer}>
        <View style={styles.emptyChart}>
          <Ionicons name="paw-outline" size={rf(48)} color="#9E9E9E" />
          <Text style={styles.emptyChartText}>No animals registered yet</Text>
        </View>
      </View>
    );
  }
  
  return (
    <View style={styles.donutChartContainer}>
      <View style={styles.donutChartWrapper}>
        <Svg width={chartSize} height={chartSize} viewBox={`0 0 ${chartSize} ${chartSize}`}>
          <G>
            {segments.map((segment, index) => (
              <Path
                key={index}
                d={segment.pathData}
                fill={segment.color}
                stroke="#FFFFFF"
                strokeWidth={2}
              />
            ))}
          </G>
          {/* Center text */}
          <G>
            <SvgText
              x={centerX}
              y={centerY - rf(8)}
              fontSize={rf(12)}
              fill="#9E9E9E"
              textAnchor="middle"
              fontWeight="500"
            >
              Total
            </SvgText>
            <SvgText
              x={centerX}
              y={centerY + rf(12)}
              fontSize={rf(28)}
              fill="#1F2937"
              textAnchor="middle"
              fontWeight="800"
            >
              {totalCount}
            </SvgText>
          </G>
        </Svg>
      </View>
      
      {/* Legend */}
      <View style={styles.legendContainer}>
        {chartData.map((item, index) => (
          <View key={index} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: item.color }]} />
            <Text style={styles.legendLabel}>{item.label}</Text>
            <Text style={styles.legendValue}>{item.count}</Text>
          </View>
        ))}
      </View>
    </View>
  );
};

export default function FarmerDashboard() {
  const navigation = useNavigation();
  const { t } = useLanguage();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dashboardData, setDashboardData] = useState({
    totalAnimals: 0,
    activeTreatments: 0,
    activePrescriptions: 0,
    pendingWithdrawals: 0,
    mrlCompliance: 0,
    pendingTasks: 0,
    amuUsage: [],
    alerts: [],
    alertCategories: { ...INITIAL_ALERT_CATEGORIES },
    animalsBySpecies: {}, // For donut chart
  });
  const [alerts, setAlerts] = useState([]);
  const [alertsCount, setAlertsCount] = useState(0);
  const [alertActionStatus, setAlertActionStatus] = useState({ id: null, action: null });
  const [activeTab, setActiveTab] = useState('Home');
  const [farmerProfilePhoto, setFarmerProfilePhoto] = useState(null);
  const [announcements, setAnnouncements] = useState([]); // Store full announcement objects
  const route = useRoute();
  
  // Ref for animal images ScrollView auto-scroll
  const animalScrollViewRef = useRef(null);
  const animalScrollPosition = useRef(0);
  
  // Ref for announcements ScrollView auto-scroll
  const announcementScrollViewRef = useRef(null);
  const announcementScrollPosition = useRef(0);

  useEffect(() => {
    loadDashboardData();
    
    // Set active tab based on route
    if (route.name === 'FarmerDashboard') {
      setActiveTab('Home');
    }
  }, [route]);

  // Auto-scroll animal images - continuous infinite scroll
  useEffect(() => {
    let scrollInterval;
    let isScrolling = true;
    
    // Start auto-scroll after a small delay to ensure ScrollView is rendered
    const startAutoScroll = setTimeout(() => {
      scrollInterval = setInterval(() => {
        if (animalScrollViewRef.current && isScrolling) {
          animalScrollPosition.current += 0.8; // Smooth continuous scroll speed
          
          // Calculate width of one set: 5 cards * (wp(35) + wp(2)) = wp(185)
          const oneSetWidth = wp(185);
          
          // When reaching end of first set, reset to 0 seamlessly (duplicate cards make it invisible)
          if (animalScrollPosition.current >= oneSetWidth) {
            animalScrollPosition.current = animalScrollPosition.current - oneSetWidth;
          }
          
          animalScrollViewRef.current.scrollTo({
            x: animalScrollPosition.current,
            animated: false, // Use false for smooth continuous scroll
          });
        }
      }, 20); // Scroll every 20ms for very smooth continuous movement
    }, 300);

    return () => {
      isScrolling = false;
      clearTimeout(startAutoScroll);
      if (scrollInterval) {
        clearInterval(scrollInterval);
      }
    };
  }, []);

  // Auto-scroll announcements - continuous left to right scroll
  useEffect(() => {
    let scrollInterval;
    let isScrolling = true;
    
    // Start auto-scroll after a small delay to ensure ScrollView is rendered
    const startAutoScroll = setTimeout(() => {
      scrollInterval = setInterval(() => {
        if (announcementScrollViewRef.current && isScrolling) {
          announcementScrollPosition.current += 0.6; // Smooth continuous scroll speed
          
          // Estimate width: each announcement item with padding is roughly wp(400-500)
          // We have duplicated announcements array, so calculate one set width
          if (announcements.length === 0) return;
          const singleAnnouncementWidth = width * 2.5; // Approximate width per announcement item
          const oneSetWidth = announcements.length * singleAnnouncementWidth;
          
          // When reaching end of first set, reset to 0 seamlessly (duplicate makes it invisible)
          if (announcementScrollPosition.current >= oneSetWidth) {
            announcementScrollPosition.current = announcementScrollPosition.current - oneSetWidth;
          }
          
          announcementScrollViewRef.current.scrollTo({
            x: announcementScrollPosition.current,
            animated: false, // Use false for smooth continuous scroll
          });
        }
      }, 20); // Scroll every 20ms for very smooth continuous movement
    }, 400);

    return () => {
      isScrolling = false;
      clearTimeout(startAutoScroll);
      if (scrollInterval) {
        clearInterval(scrollInterval);
      }
    };
  }, [announcements]);

  // Refresh profile photo when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      const loadProfilePhoto = async () => {
        try {
          const profileResponse = await farmerAPI.getProfile();
          if (profileResponse.data.success) {
            const profileData = profileResponse.data.data;
            if (profileData.profilePhoto) {
              setFarmerProfilePhoto(profileData.profilePhoto);
            } else {
              setFarmerProfilePhoto(null);
            }
          }
        } catch (error) {
          // Silently handle profile photo error
        }
      };
      loadProfilePhoto();
    }, [])
  );

  const loadDashboardData = async () => {
    setLoading(true);
    setError(null);
    try {
      // PARALLEL API CALLS - Load all data simultaneously for faster performance
      const [
        dashboardResponse,
        animalsResponse,
        alertsResponse,
        profileResponse,
        announcementsResponse
      ] = await Promise.allSettled([
        farmerAPI.getDashboard(),
        farmerAPI.getAnimals(),
        farmerAPI.getAlerts({ readStatus: false }),
        farmerAPI.getProfile(),
        newsAPI.getAnnouncements()
      ]);

      // Process dashboard stats
      if (dashboardResponse.status === 'fulfilled' && dashboardResponse.value.data.success) {
        const backendData = dashboardResponse.value.data.data;
        const stats = backendData.stats || {};
        
        // Convert dailyUsage object to array format for chart
        const dailyUsageObj = backendData.dailyUsage || {};
        const amuUsageArray = Object.entries(dailyUsageObj)
          .map(([date, usage]) => ({
            date,
            usage: usage || 0,
          }))
          .sort((a, b) => new Date(a.date) - new Date(b.date))
          .slice(-30); // Last 30 days

        setDashboardData(prev => ({
          ...prev,
          totalAnimals: stats.totalAnimals || 0,
          activeTreatments: stats.activeTreatments || 0,
          activePrescriptions: stats.activePrescriptions || 0,
          pendingWithdrawals: stats.pendingWithdrawals || 0,
          mrlCompliance: stats.complianceRate || 100,
          pendingTasks: stats.pendingTasks || 0,
          amuUsage: amuUsageArray,
        }));
      }

      // Process animals for species distribution
      if (animalsResponse.status === 'fulfilled' && animalsResponse.value.data.success) {
        const animals = animalsResponse.value.data.data || [];
        const speciesCount = {};
        animals.forEach(animal => {
          const species = animal.species?.toLowerCase() || 'other';
          speciesCount[species] = (speciesCount[species] || 0) + 1;
        });
        setDashboardData(prev => ({
          ...prev,
          animalsBySpecies: speciesCount,
        }));
      }

      // Process alerts
      if (alertsResponse.status === 'fulfilled' && alertsResponse.value.data.success) {
        const alertsData = alertsResponse.value.data.data || [];
        const sortedAlerts = [...alertsData].sort(
          (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
        );
        const categoryCounts = calculateAlertCategories(sortedAlerts);
        const smartAlerts = sortedAlerts.slice(0, 3).map(mapAlertForSmartCard);

        setAlerts(sortedAlerts);
        setAlertsCount(sortedAlerts.length);
        setDashboardData((prev) => ({
          ...prev,
          alertCategories: categoryCounts,
          alerts: smartAlerts,
        }));
      } else {
        setAlerts([]);
        setAlertsCount(0);
        setDashboardData((prev) => ({
          ...prev,
          alertCategories: { ...INITIAL_ALERT_CATEGORIES },
          alerts: [],
        }));
      }

      // Process profile photo
      if (profileResponse.status === 'fulfilled' && profileResponse.value.data.success) {
        const profileData = profileResponse.value.data.data;
        setFarmerProfilePhoto(profileData.profilePhoto || null);
      }

      // Process announcements
      if (announcementsResponse.status === 'fulfilled' && announcementsResponse.value.data.success) {
        const announcementsData = announcementsResponse.value.data.data || [];
        setAnnouncements(announcementsData);
      } else {
        setAnnouncements([]);
      }

    } catch (error) {
      // Determine error type and message
      let errorMessage = 'Failed to load dashboard data';
      let isNetworkError = false;
      
      if (!error.response) {
        // Network error - no response from server
        isNetworkError = true;
        if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
          errorMessage = 'Connection timeout. Please check your internet connection.';
        } else if (error.code === 'ECONNREFUSED' || error.message?.includes('Network Error')) {
          errorMessage = 'Cannot connect to server. Please ensure:\n• Backend server is running on port 5000\n• Correct IP address in config\n• Device and computer on same network';
        } else if (error.message?.includes('Network')) {
          errorMessage = 'Network error. Please check your connection and backend server.';
        } else {
          errorMessage = 'Network error. Please ensure backend server is running.';
        }
      } else {
        // Server responded with error
        errorMessage = error.response?.data?.message || error.message || 'Failed to load dashboard data';
      }
      
      setError({
        message: errorMessage,
        isNetworkError,
        code: error.code,
      });
      
      // Show error alert
      Alert.alert(
        t('common.error') || 'Network Error',
        errorMessage,
        [
          { 
            text: t('common.retry') || 'Retry', 
            onPress: loadDashboardData,
            style: 'default'
          },
          { 
            text: t('common.ok') || 'OK',
            style: 'cancel'
          }
        ]
      );
    } finally {
      setLoading(false);
    }
  };

  const syncAlertsState = (updatedAlerts) => {
    const updatedCategories = calculateAlertCategories(updatedAlerts);
    const updatedSmartAlerts = updatedAlerts.slice(0, 3).map(mapAlertForSmartCard);

    setDashboardData((prev) => ({
      ...prev,
      alertCategories: updatedCategories,
      alerts: updatedSmartAlerts,
    }));
    setAlertsCount(updatedAlerts.length);
  };

  const markDashboardAlertAsRead = async (alertId) => {
    try {
      setAlertActionStatus({ id: alertId, action: 'read' });
      await farmerAPI.markAlertAsRead(alertId);
      await farmerAPI.deleteAlert(alertId);
      setAlerts((prev) => {
        const updated = prev.filter((alert) => alert._id !== alertId);
        syncAlertsState(updated);
        return updated;
      });
    } catch (error) {
      // Silently handle error
    } finally {
      setAlertActionStatus({ id: null, action: null });
    }
  };

  const deleteDashboardAlert = async (alertId) => {
    try {
      setAlertActionStatus({ id: alertId, action: 'delete' });
      await farmerAPI.deleteAlert(alertId);
      setAlerts((prev) => {
        const updated = prev.filter((alert) => alert._id !== alertId);
        syncAlertsState(updated);
        return updated;
      });
    } catch (error) {
      // Silently handle error
    } finally {
      setAlertActionStatus({ id: null, action: null });
    }
  };

  // Prepare chart data from backend dailyUsage
  const prepareChartData = () => {
    if (dashboardData.amuUsage?.length > 0) {
      // Group by week or show daily data
      const chartData = [];
      const dataPoints = dashboardData.amuUsage;
      
      // If we have more than 7 data points, group by week
      if (dataPoints.length > 7) {
        const weeks = Math.ceil(dataPoints.length / 7);
        for (let i = 0; i < weeks; i++) {
          const weekData = dataPoints.slice(i * 7, (i + 1) * 7);
          const weekTotal = weekData.reduce((sum, item) => sum + (item.usage || 0), 0);
          chartData.push({
            day: `Week ${i + 1}`,
            usage: Math.round(weekTotal / weekData.length), // Average per day
          });
        }
      } else {
        // Show daily data
        chartData.push(...dataPoints.map((item, index) => ({
          day: new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          usage: item.usage || 0,
        })));
      }
      
      return chartData.length > 0 ? chartData : [
        { day: 'Day 1', usage: 0 },
        { day: 'Day 7', usage: 0 },
        { day: 'Day 14', usage: 0 },
        { day: 'Day 21', usage: 0 },
        { day: 'Day 30', usage: 0 },
      ];
    }
    
    // Default empty data
    return [
      { day: 'Day 1', usage: 0 },
      { day: 'Day 7', usage: 0 },
      { day: 'Day 14', usage: 0 },
      { day: 'Day 21', usage: 0 },
      { day: 'Day 30', usage: 0 },
    ];
  };

  const amuData = prepareChartData();

  const chartConfig = {
    backgroundColor: '#FFFFFF',
    backgroundGradientFrom: '#FFFFFF',
    backgroundGradientTo: '#FFFFFF',
    decimalPlaces: 0,
    color: (opacity = 1) => `rgba(46, 125, 50, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(107, 114, 128, ${opacity})`,
    style: {
      borderRadius: rf(12),
    },
    propsForBackgroundLines: {
      strokeDasharray: '3 3',
      stroke: '#E5E7EB',
      strokeWidth: 1,
    },
    barPercentage: 0.7,
  };

  const getAlertColor = (type) => {
    switch (type?.toLowerCase()) {
      case 'safe':
        return '#4CAF50';
      case 'warning':
        return '#FFC107';
      case 'violation':
        return '#D32F2F';
      default:
        return Theme.colors.textSecondary;
    }
  };

  const getAlertIcon = (type) => {
    switch (type?.toLowerCase()) {
      case 'safe':
        return 'checkmark-circle';
      case 'warning':
        return 'warning';
      case 'violation':
        return 'close-circle';
      default:
        return 'information-circle';
    }
  };

  const stats = [
    {
      label: 'Total Animals',
      value: String(dashboardData.totalAnimals || 0),
      color: '#FF7F7F',
      backgroundColor: '#FF7F7F',
      icon: 'paw',
      onPress: () => navigation.navigate('TotalAnimals'),
    },
    {
      label: 'Active Prescription',
      value: String(dashboardData.activePrescriptions || 0),
      color: '#5ED4CC',
      backgroundColor: '#5ED4CC',
      icon: 'medical',
      onPress: () => navigation.navigate('FarmerHealthCard'),
    },
    {
      label: 'Pending Withdrawal',
      value: String(dashboardData.pendingWithdrawals || 0),
      color: '#FFB74D',
      backgroundColor: '#FFB74D',
      icon: 'time',
      onPress: () => navigation.navigate('PendingWithdrawals'),
    },
    {
      label: 'Farmer Tasks',
      value: String(dashboardData.pendingTasks || 0),
      color: '#9575CD',
      backgroundColor: '#9575CD',
      icon: 'checkmark-done-circle',
      onPress: () => navigation.navigate('FarmerTasks'),
    },
  ];

  const quickActions = [
    {
      label: t('dashboard.addAnimal'),
      icon: 'add-circle',
      screen: 'AddAnimal',
      color: '#2E7D32',
    },
    {
      label: t('dashboard.scanQR'),
      icon: 'qr-code',
      screen: 'QRScanner',
      color: '#FFC107',
    },
    {
      label: t('dashboard.requestConsultation'),
      icon: 'chatbubble-ellipses',
      screen: 'FindVeterinarian',
      color: '#9C27B0',
    },
    {
      label: 'AI Symptom Check',
      icon: 'search',
      screen: 'AISymptomChecker',
      color: '#9C27B0',
    },
    {
      label: 'Medicine Guide',
      icon: 'book',
      screen: 'AIMedicineGuidance',
      color: '#E91E63',
    },
    {
      label: 'My Consultations',
      icon: 'document-text',
      screen: 'MyConsultationRequests',
      color: '#10B981',
    },
  ];

  // Announcements are loaded from API and stored in state

  const handleFABPress = () => {
    navigation.navigate('QRScanner');
  };

  const handleTabPress = (tabName, screen) => {
    setActiveTab(tabName);
    if (screen) {
      navigation.navigate(screen);
    }
  };

  return (
    <View style={styles.container}>
      {/* Gradient Header */}
      <LinearGradient
        colors={['#2E7D32', '#1976D2']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <View style={styles.headerTop}>
          <View style={styles.headerLeft}>
            <View style={styles.logoContainer}>
              <Ionicons name="leaf" size={rf(24)} color="#FFFFFF" />
            </View>
            <Text style={styles.headerTitle}>JEEVSARTHI</Text>
          </View>
          <View style={styles.headerIcons}>
            <TouchableOpacity
              style={styles.iconButton}
              onPress={() => navigation.navigate('FarmerAlerts')}
            >
              <Ionicons name="notifications-outline" size={rf(22)} color="#FFFFFF" />
              {alertsCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {alertsCount > 9 ? '9+' : alertsCount}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.iconButton}
              onPress={() => navigation.navigate('NewsList')}
            >
              <Ionicons name="newspaper-outline" size={rf(22)} color="#FFFFFF" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.iconButton}
              onPress={() => navigation.navigate('FarmerProfile')}
            >
              {farmerProfilePhoto || user?.avatar ? (
                <Image 
                  source={{ uri: farmerProfilePhoto || user.avatar }} 
                  style={styles.avatar}
                  cache="force-cache" // Cache profile photo
                />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Ionicons name="person" size={rf(20)} color="#FFFFFF" />
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>
        <Text style={styles.welcomeText}>
          {t('dashboard.welcome')}, {user?.name?.split(' ')[0] || 'Farmer'}! 👋
        </Text>
      </LinearGradient>

      {loading && !error ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Theme.colors.primaryGreen} />
          <Text style={styles.loadingText}>{t('common.loading') || 'Loading...'}</Text>
        </View>
      ) : error && error.isNetworkError ? (
        <View style={styles.errorContainer}>
          <Ionicons name="cloud-offline-outline" size={rf(64)} color={Theme.colors.textSecondary} />
          <Text style={styles.errorTitle}>Network Error</Text>
          <Text style={styles.errorMessage}>{error.message}</Text>
          <View style={styles.urlContainer}>
            <Text style={styles.urlLabel}>Trying to connect to:</Text>
            <Text style={styles.urlText}>{getApiBaseUrl()}</Text>
            <Text style={styles.urlHint}>(Check mobile/config/api.js)</Text>
          </View>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={loadDashboardData}
            activeOpacity={0.7}
          >
            <Ionicons name="refresh" size={rf(20)} color="#FFFFFF" />
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
          <View style={styles.troubleshootContainer}>
            <Text style={styles.troubleshootTitle}>Troubleshooting Steps:</Text>
            <Text style={styles.troubleshootText}>1. Check if backend server is running on port 5000</Text>
            <Text style={styles.troubleshootText}>2. Verify IP address in mobile/config/api.js</Text>
            <Text style={styles.troubleshootText}>3. Ensure device and computer on same network</Text>
            <Text style={styles.troubleshootText}>4. Check firewall settings (allow port 5000)</Text>
            <Text style={styles.troubleshootText}>5. For Android Emulator: Use 10.0.2.2</Text>
            <Text style={styles.troubleshootText}>6. For Physical Device: Use computer IP</Text>
          </View>
          <TouchableOpacity
            style={styles.testConnectionButton}
            onPress={async () => {
              Alert.alert('Testing Connection', 'Please wait...');
              const result = await testConnection();
              Alert.alert(
                result.success ? 'Connection Successful' : 'Connection Failed',
                result.success 
                  ? 'Backend server is reachable!'
                  : `Error: ${result.error}\n\nCheck console for details.`,
                [{ text: 'OK' }]
              );
            }}
            activeOpacity={0.7}
          >
            <Ionicons name="wifi-outline" size={rf(18)} color={Theme.colors.techBlue} />
            <Text style={styles.testConnectionText}>Test Connection</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={loadDashboardData}
              colors={[Theme.colors.primaryGreen]}
              tintColor={Theme.colors.primaryGreen}
            />
          }
        >
        {/* Announcements Banner */}
        <LinearGradient
          colors={['#2E7D32', '#1976D2']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.announcementBanner}
        >
          <View style={styles.announcementIconContainer}>
            <Ionicons name="megaphone" size={rf(18)} color="#FFFFFF" />
          </View>
          <ScrollView
            ref={announcementScrollViewRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.announcementContent}
            bounces={false}
            scrollEnabled={false}
          >
            {/* Duplicate announcements for seamless infinite scroll */}
            {announcements.length > 0 ? (
              [...announcements, ...announcements].map((announcement, index) => (
                <TouchableOpacity
                  key={`${announcement._id || 'announcement'}-${index}`}
                  style={styles.announcementItem}
                  activeOpacity={0.8}
                  onPress={() => {
                    navigation.navigate('NewsDetail', {
                      newsId: announcement._id,
                      newsItem: announcement
                    });
                  }}
                >
                  <Text style={styles.announcementText}>{announcement.title || announcement}</Text>
                  <Text style={styles.announcementSeparator}> • </Text>
                </TouchableOpacity>
              ))
            ) : (
              <TouchableOpacity
                style={styles.announcementItem}
                activeOpacity={0.8}
                onPress={() => navigation.navigate('NewsList')}
              >
                <Text style={styles.announcementText}>No announcements available</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </LinearGradient>

        {/* Quick Actions */}
        <View style={styles.quickActionsCard}>
          <View style={styles.quickActionsHeader}>
            <Text style={styles.sectionTitle}>{t('dashboard.quickActions')}</Text>
            <Ionicons name="chevron-forward" size={rf(20)} color={Theme.colors.textSecondary} />
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.actionsRowContent}
          >
            {quickActions.map((action, index) => (
              <TouchableOpacity
                key={index}
                style={styles.actionButton}
                onPress={() => {
                  navigation.navigate(action.screen);
                }}
                activeOpacity={0.7}
              >
                <View
                  style={[
                    styles.actionIconContainer,
                    { backgroundColor: `${action.color}15` },
                  ]}
                >
                  <Ionicons
                    name={action.icon}
                    size={rf(26)}
                    color={action.color}
                  />
                </View>
                <Text style={styles.actionLabel}>{action.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Total Number of Cattle Section */}
        <View style={styles.totalCattleCard}>
          <View style={styles.totalCattleHeader}>
            <Text style={styles.totalCattleTitle}>Total Number Of Cattle</Text>
            <TouchableOpacity
              style={styles.addCattleButton}
              onPress={() => navigation.navigate('AddAnimal')}
              activeOpacity={0.8}
            >
              <Text style={styles.addCattleButtonText}>Add Cattle</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.totalCattleCount}>{dashboardData.totalAnimals || 0}</Text>
          <View style={styles.cattleSpeciesRow}>
            <View style={styles.cattleSpeciesItem}>
              <Text style={styles.cattleSpeciesCount}>
                {dashboardData.animalsBySpecies?.cow || dashboardData.animalsBySpecies?.cows || 0}
              </Text>
              <Text style={styles.cattleSpeciesLabel}>Cow</Text>
            </View>
            <View style={styles.cattleSpeciesItem}>
              <Text style={styles.cattleSpeciesCount}>
                {dashboardData.animalsBySpecies?.buffalo || dashboardData.animalsBySpecies?.buffaloes || 0}
              </Text>
              <Text style={styles.cattleSpeciesLabel}>Buffalo</Text>
            </View>
            <View style={styles.cattleSpeciesItem}>
              <Text style={styles.cattleSpeciesCount}>
                {dashboardData.animalsBySpecies?.goat || dashboardData.animalsBySpecies?.goats || 0}
              </Text>
              <Text style={styles.cattleSpeciesLabel}>Goat</Text>
            </View>
          </View>
        </View>

        {/* Total Animals Section */}
        <View style={styles.totalAnimalsCard}>
          
          <ScrollView
            ref={animalScrollViewRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.animalsRowContent}
            bounces={false}
          >
            {/* First set of cards */}
            <AnimalSpeciesCard
              species="cow"
              count={dashboardData.animalsBySpecies?.cow || dashboardData.animalsBySpecies?.cows || 0}
              hindiName="गाय"
              imageUrl="https://lh3.googleusercontent.com/aida-public/AB6AXuDBNkzAfhOHCwhEDh_CJPLmc5QebwF98DD_dsPJHQSj-mddRQbDi5XNiFvZ-q8UfghIsbV3OX1TdYoks2qVaYMrDmVA2cGlABxcXR--chncnlnYeGHrE-CBx02qQWhlktVUb2qwxANz-8bU4m7mP8wZu5Yy6Yro9Jpilv2LguWLUoE9-LrmH4JQEdSRoxgOuVWcPzmXvxnZ6sFkQ0UG4h1-1Nq1586Kwz60zobaykMI7Zb6rfzvHS-lVF6-JNcysBx3RF5GPsD3ztI"
            />
            <AnimalSpeciesCard
              species="buffalo"
              count={dashboardData.animalsBySpecies?.buffalo || dashboardData.animalsBySpecies?.buffaloes || 0}
              hindiName="भैंस"
              imageUrl="https://lh3.googleusercontent.com/aida-public/AB6AXuAW5ARWIe_iLFHBkp8ik670MXQMUIU8adrlOR9AXSGT9PW-p3RPlWBmvWXwy539V8Cq8zYOClgX5FuPWbUHPBJrk5YeG_iBDY6Cdjmzl1ElYo4K6rjmU9mDY9i3skm4cqk9gZdQ67r0HcezRpbR8Haio9HzB3SF1uY2CRNMEZowXRpERvjaZl7TEvOJn_YA1QTk6SGMl6HT6bxNGBBQ-OIMssDnM0e3rh3jOd2GsnGdUQ7vVF2VsLmeBYk_Z8Va4NQVMsvwQzZY6N0"
            />
            <AnimalSpeciesCard
              species="goat"
              count={dashboardData.animalsBySpecies?.goat || dashboardData.animalsBySpecies?.goats || 0}
              hindiName="बकरी"
              imageUrl="https://lh3.googleusercontent.com/aida-public/AB6AXuBkNvciQ7xoTJwUJv2ZceFIJWS3FlqZCIDnrUuEcLDQelcQAJWOIBhHDXlvSbEIks6YofJH093bGA6Vo8AVwJl4H1nu9JS9VXOTH03z9VRxCug6sCytX_T-tJO1ie2kvbMd0xTiUEbJqSsjS0CfFqUVsKGl4kXYJ0YXn7BltYWOxWjDJjc0Cctw1BAn9jukz34yF0Cn3ZkOtgvp2zW8iI8okHWyrgWvR84ZkoSO2Os-Ik9BUPN-i15Cg3fXlpYmdlHfG7yLeZeom9Y"
            />
            <AnimalSpeciesCard
              species="sheep"
              count={dashboardData.animalsBySpecies?.sheep || 0}
              hindiName="भेड़"
              imageUrl="https://images.unsplash.com/photo-1545468258-3455ca0b5c1d?w=400"
            />
            <AnimalSpeciesCard
              species="poultry"
              count={dashboardData.animalsBySpecies?.poultry || 0}
              hindiName="मुर्गी"
              imageUrl="https://images.unsplash.com/photo-1548550023-2bdb3c5beed7?w=400"
            />
            {/* Duplicate set for seamless infinite scroll */}
            <AnimalSpeciesCard
              species="cow"
              count={dashboardData.animalsBySpecies?.cow || dashboardData.animalsBySpecies?.cows || 0}
              hindiName="गाय"
              imageUrl="https://lh3.googleusercontent.com/aida-public/AB6AXuDBNkzAfhOHCwhEDh_CJPLmc5QebwF98DD_dsPJHQSj-mddRQbDi5XNiFvZ-q8UfghIsbV3OX1TdYoks2qVaYMrDmVA2cGlABxcXR--chncnlnYeGHrE-CBx02qQWhlktVUb2qwxANz-8bU4m7mP8wZu5Yy6Yro9Jpilv2LguWLUoE9-LrmH4JQEdSRoxgOuVWcPzmXvxnZ6sFkQ0UG4h1-1Nq1586Kwz60zobaykMI7Zb6rfzvHS-lVF6-JNcysBx3RF5GPsD3ztI"
            />
            <AnimalSpeciesCard
              species="buffalo"
              count={dashboardData.animalsBySpecies?.buffalo || dashboardData.animalsBySpecies?.buffaloes || 0}
              hindiName="भैंस"
              imageUrl="https://lh3.googleusercontent.com/aida-public/AB6AXuAW5ARWIe_iLFHBkp8ik670MXQMUIU8adrlOR9AXSGT9PW-p3RPlWBmvWXwy539V8Cq8zYOClgX5FuPWbUHPBJrk5YeG_iBDY6Cdjmzl1ElYo4K6rjmU9mDY9i3skm4cqk9gZdQ67r0HcezRpbR8Haio9HzB3SF1uY2CRNMEZowXRpERvjaZl7TEvOJn_YA1QTk6SGMl6HT6bxNGBBQ-OIMssDnM0e3rh3jOd2GsnGdUQ7vVF2VsLmeBYk_Z8Va4NQVMsvwQzZY6N0"
            />
            <AnimalSpeciesCard
              species="goat"
              count={dashboardData.animalsBySpecies?.goat || dashboardData.animalsBySpecies?.goats || 0}
              hindiName="बकरी"
              imageUrl="https://lh3.googleusercontent.com/aida-public/AB6AXuBkNvciQ7xoTJwUJv2ZceFIJWS3FlqZCIDnrUuEcLDQelcQAJWOIBhHDXlvSbEIks6YofJH093bGA6Vo8AVwJl4H1nu9JS9VXOTH03z9VRxCug6sCytX_T-tJO1ie2kvbMd0xTiUEbJqSsjS0CfFqUVsKGl4kXYJ0YXn7BltYWOxWjDJjc0Cctw1BAn9jukz34yF0Cn3ZkOtgvp2zW8iI8okHWyrgWvR84ZkoSO2Os-Ik9BUPN-i15Cg3fXlpYmdlHfG7yLeZeom9Y"
            />
            <AnimalSpeciesCard
              species="sheep"
              count={dashboardData.animalsBySpecies?.sheep || 0}
              hindiName="भेड़"
              imageUrl="https://images.unsplash.com/photo-1545468258-3455ca0b5c1d?w=400"
            />
            <AnimalSpeciesCard
              species="poultry"
              count={dashboardData.animalsBySpecies?.poultry || 0}
              hindiName="मुर्गी"
              imageUrl="https://images.unsplash.com/photo-1548550023-2bdb3c5beed7?w=400"
            />
          </ScrollView>
        </View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          {stats.map((stat, index) => (
            <TouchableOpacity
              key={index}
              style={[styles.statCard, { backgroundColor: stat.backgroundColor }]}
              onPress={stat.onPress}
              disabled={!stat.onPress}
              activeOpacity={0.8}
            >
              <View style={styles.statCardContent}>
                <Text style={styles.statValue}>{stat.value}</Text>
                <Text style={styles.statLabel}>{stat.label}</Text>
              </View>
              <View style={styles.statIconSemiCircle}>
                <Ionicons
                  name={stat.icon}
                  size={rf(32)}
                  color="#FFFFFF"
                />
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Smart Alerts */}
        <View style={styles.alertsCard}>
          <View style={styles.alertsHeader}>
            <View style={styles.alertsTitleContainer}>
              <Ionicons name="notifications" size={rf(20)} color="#1976D2" />
              <Text style={styles.sectionTitle}>{t('dashboard.smartAlerts')}</Text>
            </View>
            <TouchableOpacity
              onPress={() => navigation.navigate('FarmerAlerts')}
              activeOpacity={0.7}
            >
              <Text style={styles.viewAllText}>{t('dashboard.viewAll')} →</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.alertsList}>
            {dashboardData.alerts?.length > 0 ? (
              dashboardData.alerts.slice(0, 3).map((alert, index) => {
                const alertColor = getAlertColor(alert.type);
                const alertIcon = getAlertIcon(alert.type);
                return (
                  <View
                    key={index}
                    style={[
                      styles.alertItem,
                      {
                        backgroundColor: `${alertColor}08`,
                        borderLeftWidth: 3,
                        borderLeftColor: alertColor,
                      },
                    ]}
                  >
                    <View style={[styles.alertIconContainer, { backgroundColor: `${alertColor}15` }]}>
                      <Ionicons
                        name={alertIcon}
                        size={rf(18)}
                        color={alertColor}
                      />
                    </View>
                    <View style={styles.alertContent}>
                      <Text style={styles.alertMessage} numberOfLines={2}>
                        {alert.message || alert.title || 'Alert'}
                      </Text>
                      {alert.timestamp && (
                        <Text style={styles.alertTime}>
                          {formatAlertTimestamp(alert.timestamp)}
                        </Text>
                      )}
                    </View>
                  </View>
                );
              })
            ) : (
              <View style={styles.emptyAlerts}>
                <Ionicons name="checkmark-circle-outline" size={rf(48)} color="#9E9E9E" />
                <Text style={styles.emptyAlertsText}>
                  {t('dashboard.noAlerts')}
                </Text>
              </View>
            )}
          </View>
        </View>
      </ScrollView>
      )}

      {/* Bottom Navigation Bar */}
      <LinearGradient
        colors={['#FFFFFF', '#F9FAFB', '#EEF2FF']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={styles.bottomNavContainer}
      >
        {/* Notch SVG */}
        <View style={styles.notchContainer}>
          <Svg width={wp(25)} height={hp(6)} viewBox="0 0 100 50" style={styles.notchSvg}>
            <Path
              d="M0 50V20C0 8.95431 8.95431 0 20 0H80C91.0457 0 100 8.95431 100 20V50H0Z"
              fill="#FFFFFF"
            />
          </Svg>
        </View>

        <View style={styles.bottomNavContent}>
          {/* Left side items */}
          <View style={styles.navLeft}>
            <TouchableOpacity
              style={[styles.navItem, activeTab === 'Home' && styles.navItemActive]}
              onPress={() => handleTabPress('Home', 'FarmerDashboard')}
              activeOpacity={0.7}
            >
              <View style={[
                styles.navIconContainer,
                activeTab === 'Home' && styles.navIconContainerActive,
              ]}
              >
                <Ionicons
                  name={activeTab === 'Home' ? 'home' : 'home-outline'}
                  size={rf(22)}
                  color={activeTab === 'Home' ? '#FFFFFF' : '#6B7280'}
                />
              </View>
              <Text
                style={[
                  styles.navLabel,
                  activeTab === 'Home' && styles.navLabelActive,
                ]}
              >
                Home
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.navItem, activeTab === 'MyAnimals' && styles.navItemActive]}
              onPress={() => handleTabPress('MyAnimals', 'TotalAnimals')}
              activeOpacity={0.7}
            >
              <View style={[
                styles.navIconContainer,
                activeTab === 'MyAnimals' && styles.navIconContainerActive,
              ]}
              >
                <Ionicons
                  name={activeTab === 'MyAnimals' ? 'paw' : 'paw-outline'}
                  size={rf(22)}
                  color={activeTab === 'MyAnimals' ? '#FFFFFF' : '#6B7280'}
                />
              </View>
              <Text
                style={[
                  styles.navLabel,
                  activeTab === 'MyAnimals' && styles.navLabelActive,
                ]}
              >
                My Animals
              </Text>
            </TouchableOpacity>
          </View>

          {/* Spacer for FAB */}
          <View style={styles.fabSpacer} />

          {/* Right side items */}
          <View style={styles.navRight}>
            <TouchableOpacity
              style={[styles.navItem, activeTab === 'Consult' && styles.navItemActive]}
              onPress={() => handleTabPress('Consult', 'FindVeterinarian')}
              activeOpacity={0.7}
            >
              <View style={[
                styles.navIconContainer,
                activeTab === 'Consult' && styles.navIconContainerActive,
              ]}
              >
                <Ionicons
                  name={activeTab === 'Consult' ? 'medical' : 'medical-outline'}
                  size={rf(22)}
                  color={activeTab === 'Consult' ? '#FFFFFF' : '#6B7280'}
                />
              </View>
              <Text
                style={[
                  styles.navLabel,
                  activeTab === 'Consult' && styles.navLabelActive,
                ]}
              >
                Consult
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.navItem, activeTab === 'Chat' && styles.navItemActive]}
              onPress={() => handleTabPress('Chat', 'MyConsultationRequests')}
              activeOpacity={0.7}
            >
              <View style={[
                styles.navIconContainer,
                activeTab === 'Chat' && styles.navIconContainerActive,
              ]}
              >
                <Ionicons
                  name={activeTab === 'Chat' ? 'chatbubble' : 'chatbubble-outline'}
                  size={rf(22)}
                  color={activeTab === 'Chat' ? '#FFFFFF' : '#6B7280'}
                />
              </View>
              <Text
                style={[
                  styles.navLabel,
                  activeTab === 'Chat' && styles.navLabelActive,
                ]}
              >
                Chat
              </Text>
            </TouchableOpacity>

          </View>
        </View>
      </LinearGradient>

      {/* Floating QR Scanner Button */}
      <Animated.View style={styles.fabContainer}>
        <TouchableOpacity
          style={styles.fab}
          onPress={handleFABPress}
          activeOpacity={0.9}
        >
          <Ionicons name="qr-code" size={rf(28)} color="#FFFFFF" />
        </TouchableOpacity>
      </Animated.View>

      {/* AI Chatbot Button - Bottom Right (Like WhatsApp Meta AI) */}
      <TouchableOpacity
        style={styles.chatbotFab}
        onPress={() => navigation.navigate('Chatbot')}
        activeOpacity={0.8}
      >
        <View style={styles.chatbotIconContainer}>
          <Text style={styles.chatbotIcon}>🐄</Text>
        </View>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    paddingTop: hp(7),
    paddingBottom: hp(4),
    paddingHorizontal: wp(4),
    borderBottomLeftRadius: rf(24),
    borderBottomRightRadius: rf(24),
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: hp(2),
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
  },
  logoContainer: {
    width: wp(10),
    height: wp(10),
    borderRadius: wp(5),
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: rf(22),
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  headerIcons: {
    flexDirection: 'row',
    gap: wp(2.5),
    alignItems: 'center',
  },
  iconButton: {
    width: wp(11),
    height: wp(11),
    borderRadius: wp(5.5),
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -hp(0.5),
    right: -wp(1),
    backgroundColor: '#EF4444',
    borderRadius: rf(10),
    minWidth: wp(5),
    height: wp(5),
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: wp(1.5),
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: rf(10),
    fontWeight: '700',
  },
  avatar: {
    width: wp(11),
    height: wp(11),
    borderRadius: wp(5.5),
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  avatarPlaceholder: {
    width: wp(11),
    height: wp(11),
    borderRadius: wp(5.5),
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  welcomeText: {
    fontSize: rf(16),
    color: 'rgba(255, 255, 255, 0.95)',
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: wp(4),
    paddingBottom: hp(20), // Extra padding for bottom navigation
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: hp(2),
  },
  statCard: {
    width: (width - wp(4) * 2 - wp(2)) / 2,
    height: hp(16),
    borderRadius: rf(20),
    padding: Theme.spacing.lg,
    marginBottom: wp(2),
    ...Theme.shadows.md,
    position: 'relative',
    overflow: 'hidden',
  },
  statCardContent: {
    flex: 1,
    justifyContent: 'flex-start',
  },
  statValue: {
    fontSize: rf(32),
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: hp(0.5),
    letterSpacing: -1,
  },
  statLabel: {
    fontSize: rf(14),
    color: '#FFFFFF',
    fontWeight: '600',
  },
  statIconSemiCircle: {
    position: 'absolute',
    bottom: -hp(2),
    left: -wp(2),
    width: wp(20),
    height: wp(20),
    borderRadius: wp(10),
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  totalAnimalsCard: {
    backgroundColor: '#FFFFFF',
    // padding: Theme.spacing.lg,
    borderRadius: rf(20),
    marginBottom: hp(2),
    ...Theme.shadows.md,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  totalAnimalsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Theme.spacing.md,
  },
  totalAnimalsTitle: {
    fontSize: rf(18),
    fontWeight: '700',
    color: Theme.colors.textPrimary,
    letterSpacing: -0.3,
  },
  animalsRowContent: {
    paddingRight: wp(4),
    gap: wp(2),
  },
  animalCard: {
    width: wp(35),
    height: hp(14),
    borderRadius: rf(12),
    overflow: 'hidden',
    ...Theme.shadows.md,
    marginRight: wp(2),
  },
  animalCardImage: {
    width: '100%',
    height: '100%',
    position: 'absolute',
  },
  animalCardGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '50%',
  },
  animalCardContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: Theme.spacing.sm,
  },
  animalCardHindi: {
    fontSize: rf(12),
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: hp(0.25),
  },
  animalCardCount: {
    fontSize: rf(22),
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  announcementBanner: {
    borderRadius: rf(16),
    marginBottom: hp(2),
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: hp(1.2),
    paddingHorizontal: wp(3),
    overflow: 'hidden',
    ...Theme.shadows.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  announcementIconContainer: {
    width: wp(10),
    height: wp(10),
    borderRadius: wp(5),
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: wp(2),
    flexShrink: 0,
  },
  announcementContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: wp(4),
  },
  announcementItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: wp(10),
  },
  announcementText: {
    fontSize: rf(13),
    fontWeight: '600',
    color: '#FFFFFF',
    flexShrink: 0,
    lineHeight: rf(18),
  },
  announcementSeparator: {
    fontSize: rf(16),
    color: '#FFFFFF',
    opacity: 0.8,
    fontWeight: 'bold',
  },
  quickActionsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: rf(20),
    marginBottom: hp(2),
    ...Theme.shadows.md,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  quickActionsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: wp(4),
    paddingTop: hp(2),
    paddingBottom: hp(1),
  },
  sectionTitle: {
    fontSize: rf(18),
    fontWeight: '700',
    color: Theme.colors.textPrimary,
    letterSpacing: -0.3,
  },
  actionsRowContent: {
    paddingHorizontal: wp(4),
    paddingBottom: hp(2),
    gap: wp(3),
  },
  actionButton: {
    width: wp(20),
    alignItems: 'center',
    gap: hp(0.75),
    padding: Theme.spacing.sm,
  },
  actionIconContainer: {
    width: wp(20),
    height: wp(20),
    borderRadius: wp(10),
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: hp(0.5),
  },
  actionLabel: {
    fontSize: rf(12),
    color: Theme.colors.textPrimary,
    textAlign: 'center',
    fontWeight: '600',
  },
  totalCattleCard: {
    backgroundColor: '#017943',
    borderRadius: rf(20),
    marginBottom: hp(2),
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.5),
    ...Theme.shadows.md,
  },
  totalCattleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: hp(1),
  },
  totalCattleTitle: {
    fontSize: rf(15),
    fontWeight: '600',
    color: '#FFFFFF',
    flex: 1,
  },
  totalCattleCount: {
    fontSize: rf(28),
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -1,
    marginBottom: hp(1),
  },
  cattleSpeciesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: wp(2),
    backgroundColor:'#339367',
    borderRadius:rf(20),
    padding:Theme.spacing.sm,
  },
  cattleSpeciesItem: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  cattleSpeciesCount: {
    fontSize: rf(22),
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: hp(0.5),
    letterSpacing: -0.5,
  },
  cattleSpeciesLabel: {
    fontSize: rf(13),
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  addCattleButton: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: wp(5),
    paddingVertical: hp(1),
    borderRadius: rf(20),
    ...Theme.shadows.sm,
    minWidth: wp(25),
    alignItems: 'center',
    justifyContent: 'center',
  },
  addCattleButtonText: {
    fontSize: rf(13),
    fontWeight: '700',
    color: '#017943',
  },
  alertSectionCard: {
    marginBottom: hp(2),
    paddingHorizontal: wp(4),
  },
  alertSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: hp(1.5),
    paddingHorizontal: wp(0),
  },
  alertSectionTitle: {
    fontSize: rf(18),
    fontWeight: '700',
    color: Theme.colors.textPrimary,
    letterSpacing: -0.3,
  },
  viewMoreText: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#1976D2',
  },
  alertScrollView: {
    marginHorizontal: -wp(4),
    paddingHorizontal: wp(4),
  },
  alertGrid: {
    flexDirection: 'row',
    paddingRight: wp(4),
    gap: wp(3),
  },
  alertCard: {
    width: wp(35),
    backgroundColor: '#F5F5DC',
    borderRadius: rf(16),
    padding: Theme.spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: hp(8),
    flexShrink: 0,
    ...Theme.shadows.sm,
    borderWidth: 1,
    borderColor: '#E8E8D3',
  },
  alertIconWrapper: {
    width: wp(12),
    height: wp(12),
    borderRadius: wp(6),
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  alertContentRight: {
    flex: 1,
    alignItems: 'flex-end',
    justifyContent: 'center',
    marginLeft: wp(2),
  },
  alertCount: {
    fontSize: rf(22),
    fontWeight: '800',
    color: Theme.colors.textPrimary,
    marginBottom: hp(0.25),
    letterSpacing: -0.5,
  },
  alertLabel: {
    fontSize: rf(12),
    fontWeight: '600',
    color: Theme.colors.textPrimary,
    textAlign: 'right',
  },
  chartCard: {
    backgroundColor: '#FFFFFF',
    padding: Theme.spacing.lg,
    borderRadius: rf(20),
    marginBottom: hp(2),
    ...Theme.shadows.md,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Theme.spacing.md,
  },
  chartTitle: {
    fontSize: rf(18),
    fontWeight: '700',
    color: Theme.colors.textPrimary,
    letterSpacing: -0.3,
  },
  chartSubtitle: {
    fontSize: rf(12),
    color: Theme.colors.textSecondary,
    // marginTop: hp(0.25),
  },
  chartIconContainer: {
    width: wp(10),
    height: wp(10),
    borderRadius: wp(5),
    backgroundColor: '#2E7D3215',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chartContainer: {
    alignItems: 'center',
    marginTop: hp(1),
  },
  chart: {
    borderRadius: rf(12),
    marginLeft: -wp(2),
  },
  donutChartContainer: {
    alignItems: 'center',
    marginTop: hp(1),
  },
  donutChartWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyChart: {
    height: hp(25),
    justifyContent: 'center',
    alignItems: 'center',
    gap: hp(1),
  },
  emptyChartText: {
    fontSize: rf(14),
    color: Theme.colors.textSecondary,
    fontWeight: '500',
  },
  legendContainer: {
    marginTop: hp(2),
    width: '100%',
    gap: hp(1.5),
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(3),
    paddingVertical: hp(0.5),
  },
  legendDot: {
    width: wp(3.5),
    height: wp(3.5),
    borderRadius: wp(1.75),
  },
  legendLabel: {
    flex: 1,
    fontSize: rf(14),
    color: Theme.colors.textPrimary,
    fontWeight: '500',
  },
  legendValue: {
    fontSize: rf(16),
    color: Theme.colors.textPrimary,
    fontWeight: '700',
  },
  alertsCard: {
    backgroundColor: '#FFFFFF',
    padding: Theme.spacing.lg,
    borderRadius: rf(20),
    marginBottom: hp(2),
    ...Theme.shadows.md,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  alertsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Theme.spacing.md,
  },
  alertsTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
  },
  viewAllText: {
    fontSize: rf(13),
    color: Theme.colors.techBlue,
    fontWeight: '600',
  },
  alertsList: {
    gap: hp(1.5),
  },
  alertItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: wp(3),
    padding: Theme.spacing.md,
    borderRadius: rf(14),
    backgroundColor: '#FAFAFA',
  },
  alertIconContainer: {
    width: wp(10),
    height: wp(10),
    borderRadius: wp(5),
    justifyContent: 'center',
    alignItems: 'center',
  },
  alertContent: {
    flex: 1,
  },
  alertMessage: {
    fontSize: rf(14),
    color: Theme.colors.textPrimary,
    fontWeight: '500',
    lineHeight: rf(20),
  },
  alertTime: {
    fontSize: rf(11),
    color: Theme.colors.textSecondary,
    marginTop: hp(0.5),
  },
  emptyAlerts: {
    padding: Theme.spacing.xl,
    alignItems: 'center',
    gap: hp(1),
  },
  emptyAlertsText: {
    fontSize: rf(14),
    color: Theme.colors.textSecondary,
    fontWeight: '500',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: hp(10),
  },
  loadingText: {
    marginTop: Theme.spacing.md,
    fontSize: rf(Theme.typography.fontSize.md),
    color: Theme.colors.textSecondary,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Theme.spacing.xl,
    paddingVertical: hp(10),
  },
  errorTitle: {
    fontSize: rf(Theme.typography.fontSize.xl),
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
    marginTop: Theme.spacing.lg,
    marginBottom: Theme.spacing.sm,
  },
  errorMessage: {
    fontSize: rf(Theme.typography.fontSize.md),
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: Theme.spacing.xl,
    lineHeight: rf(22),
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.primaryGreen,
    paddingHorizontal: Theme.spacing.xl,
    paddingVertical: Theme.spacing.md,
    borderRadius: rf(16),
    gap: Theme.spacing.sm,
    marginBottom: Theme.spacing.xl,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: rf(Theme.typography.fontSize.md),
    fontWeight: '600',
  },
  troubleshootContainer: {
    backgroundColor: Theme.colors.backgroundLight,
    padding: Theme.spacing.lg,
    borderRadius: rf(16),
    width: '100%',
    maxWidth: wp(90),
  },
  troubleshootTitle: {
    fontSize: rf(Theme.typography.fontSize.md),
    fontWeight: '600',
    color: Theme.colors.textPrimary,
    marginBottom: Theme.spacing.sm,
  },
  troubleshootText: {
    fontSize: rf(Theme.typography.fontSize.sm),
    color: Theme.colors.textSecondary,
    marginBottom: Theme.spacing.xs,
    lineHeight: rf(20),
  },
  testConnectionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E3F2FD',
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.md,
    borderRadius: rf(16),
    gap: Theme.spacing.sm,
    marginTop: Theme.spacing.md,
    borderWidth: 1,
    borderColor: Theme.colors.techBlue,
  },
  testConnectionText: {
    color: Theme.colors.techBlue,
    fontSize: rf(Theme.typography.fontSize.md),
    fontWeight: '600',
  },
  urlContainer: {
    backgroundColor: Theme.colors.backgroundLight,
    padding: Theme.spacing.md,
    borderRadius: rf(12),
    marginTop: Theme.spacing.md,
    marginBottom: Theme.spacing.sm,
    width: '100%',
    maxWidth: wp(90),
  },
  urlLabel: {
    fontSize: rf(Theme.typography.fontSize.xs),
    color: Theme.colors.textSecondary,
    marginBottom: rf(4),
  },
  urlText: {
    fontSize: rf(Theme.typography.fontSize.sm),
    color: Theme.colors.textPrimary,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  urlHint: {
    fontSize: rf(Theme.typography.fontSize.xs),
    color: Theme.colors.textSecondary,
    marginTop: rf(4),
    fontStyle: 'italic',
  },
  bottomNavContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingTop: hp(1.2),
    paddingBottom: Platform.OS === 'ios' ? hp(2.5) : hp(2),
    borderTopLeftRadius: rf(28),
    borderTopRightRadius: rf(28),
    borderTopWidth: 0.5,
    borderTopColor: 'rgba(15, 23, 42, 0.06)',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -4,
    },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 14,
    zIndex: 40,
  },
  notchContainer: {
    position: 'absolute',
    top: 0,
    left: width / 2 - wp(12.5),
    width: wp(25),
    height: hp(6),
    overflow: 'hidden',
  },
  notchSvg: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  bottomNavContent: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingTop: hp(0.5),
    paddingHorizontal: wp(2),
  },
  navLeft: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  navRight: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  fabSpacer: {
    width: wp(20),
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: hp(0.5),
    paddingVertical: hp(0.4),
  },
  navItemActive: {
    backgroundColor: 'rgba(46, 125, 50, 0.08)',
    borderRadius: wp(6),
    paddingHorizontal: wp(2),
  },
  navLabel: {
    fontSize: rf(10),
    fontWeight: '500',
    color: '#757575',
    marginTop: hp(0.25),
  },
  navLabelActive: {
    fontWeight: '700',
    color: Theme.colors.primaryGreen,
  },
  navIconContainer: {
    width: wp(10),
    height: wp(10),
    borderRadius: wp(5),
    justifyContent: 'center',
    alignItems: 'center',
  },
  navIconContainerActive: {
    backgroundColor: Theme.colors.primaryGreen,
    shadowColor: Theme.colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 6,
  },
  fabContainer: {
    position: 'absolute',
    bottom: hp(4),
    left: width / 2 - wp(8),
    zIndex: 40,
  },
  fab: {
    width: wp(16),
    height: wp(16),
    borderRadius: wp(8),
    backgroundColor: '#2E7D32',
    justifyContent: 'center',
    alignItems: 'center',
    ...Theme.shadows.lg,
  },
  chatbotFab: {
    position: 'absolute',
    bottom: hp(12), // Above bottom navigation
    right: wp(4),
    zIndex: 50,
    width: wp(14),
    height: wp(14),
    borderRadius: wp(7),
    backgroundColor: '#1976D2',
    justifyContent: 'center',
    alignItems: 'center',
    ...Theme.shadows.lg,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  chatbotIconContainer: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chatbotIcon: {
    fontSize: rf(24),
  },
  // Withdrawal Section Styles
  withdrawalSectionCard: {
    backgroundColor: Theme.colors.background,
    borderRadius: rf(16),
    padding: wp(4),
    marginHorizontal: wp(4),
    marginBottom: hp(2),
    ...Theme.shadows.md,
  },
  withdrawalSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: hp(1.5),
  },
  withdrawalSectionTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
  },
  withdrawalSectionTitle: {
    fontSize: rf(18),
    fontWeight: '700',
    color: Theme.colors.textPrimary,
  },
  withdrawalAnimalsList: {
    gap: hp(1.5),
  },
  withdrawalAnimalCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: rf(12),
    padding: wp(3.5),
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  withdrawalAnimalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: hp(1),
  },
  withdrawalAnimalInfo: {
    flex: 1,
    gap: hp(0.3),
  },
  withdrawalAnimalName: {
    fontSize: rf(16),
    fontWeight: '700',
    color: Theme.colors.textPrimary,
  },
  withdrawalAnimalId: {
    fontSize: rf(12),
    color: Theme.colors.textSecondary,
  },
  withdrawalStatusBadge: {
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.4),
    borderRadius: rf(12),
    backgroundColor: '#DBEAFE',
    marginLeft: wp(2),
  },
  withdrawalStatusBadgeUrgent: {
    backgroundColor: '#FEE2E2',
  },
  withdrawalStatusText: {
    fontSize: rf(11),
    fontWeight: '700',
    color: '#1E40AF',
  },
  withdrawalProgressContainer: {
    gap: hp(0.6),
  },
  withdrawalProgressTrack: {
    height: hp(0.8),
    backgroundColor: '#E5E7EB',
    borderRadius: rf(4),
    overflow: 'hidden',
  },
  withdrawalProgressFill: {
    height: '100%',
    borderRadius: rf(4),
    transition: 'width 0.3s ease',
  },
  withdrawalProgressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  withdrawalProgressLabel: {
    fontSize: rf(12),
    fontWeight: '600',
    color: '#374151',
  },
  withdrawalProgressDate: {
    fontSize: rf(11),
    color: '#6B7280',
    fontWeight: '500',
  },
});
