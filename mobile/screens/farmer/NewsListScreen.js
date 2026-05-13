import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  RefreshControl,
  TextInput,
  Dimensions,
  FlatList,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../constants/Theme';
import { useNavigation } from '@react-navigation/native';
import { newsAPI } from '../../config/api';
import { wp, hp, rf } from '../../utils/responsive';

const { width } = Dimensions.get('window');

const CATEGORIES = [
  { id: 'all', label: 'All', color: '#1976D2' },
  { id: 'scheme', label: 'Schemes', color: '#1FA464' },
  { id: 'drug', label: 'Drugs', color: '#3D7BF2' },
  { id: 'disease', label: 'Disease Alerts', color: '#DF3434' },
  { id: 'general', label: 'General', color: '#989898' },
];

const getCategoryColor = (category) => {
  const cat = CATEGORIES.find(c => c.id === category);
  return cat ? cat.color : '#989898';
};

const formatDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

export default function NewsListScreen() {
  const navigation = useNavigation();
  const [news, setNews] = useState([]);
  const [filteredNews, setFilteredNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    loadNews();
  }, [currentPage, activeCategory]);

  useEffect(() => {
    filterNews();
  }, [news, searchQuery, activeCategory]);

  const loadNews = async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        limit: 12,
      };
      
      if (activeCategory !== 'all') {
        params.category = activeCategory;
      }

      const response = await newsAPI.getAllNews(params);
      
      if (response.data.success) {
        const newsData = response.data.data || [];
        const total = response.data.total || 0;
        const limit = response.data.limit || 12;
        
        if (currentPage === 1) {
          setNews(newsData);
        } else {
          setNews(prev => [...prev, ...newsData]);
        }
        
        setTotalPages(Math.ceil(total / limit));
      } else {
        // If API fails, use mock data for now
        setNews(getMockNews());
        setTotalPages(1);
      }
    } catch (error) {
      // Error loading news
      // Use mock data if API fails
      setNews(getMockNews());
      setTotalPages(1);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const getMockNews = () => {
    return [
      {
        _id: '1',
        title: 'New Government Subsidy for Dairy Farmers Announced',
        category: 'scheme',
        imageUrl: 'https://images.unsplash.com/photo-1560493676-04071c5f467b?w=400',
        description: 'The government has announced a new subsidy scheme for dairy farmers...',
        createdAt: '2023-10-25T00:00:00.000Z',
      },
      {
        _id: '2',
        title: 'Breakthrough in Foot-and-Mouth Disease Vaccine',
        category: 'drug',
        imageUrl: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=400',
        description: 'Scientists have developed a new vaccine for Foot-and-Mouth Disease...',
        createdAt: '2023-10-24T00:00:00.000Z',
      },
      {
        _id: '3',
        title: 'Alert: Avian Influenza Outbreak Reported in Northern Region',
        category: 'disease',
        imageUrl: 'https://images.unsplash.com/photo-1548550023-2bdb3c5beed7?w=400',
        description: 'Health officials have reported an outbreak of Avian Influenza...',
        createdAt: '2023-10-23T00:00:00.000Z',
      },
      {
        _id: '4',
        title: 'Understanding the Latest Animal Health Regulations',
        category: 'general',
        imageUrl: 'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?w=400',
        description: 'New regulations have been introduced for animal health management...',
        createdAt: '2023-10-22T00:00:00.000Z',
      },
      {
        _id: '5',
        title: 'Seasonal Parasite Prevention Guide for Livestock',
        category: 'general',
        imageUrl: 'https://images.unsplash.com/photo-1545468258-3455ca0b5c1d?w=400',
        description: 'Learn how to prevent seasonal parasites in your livestock...',
        createdAt: '2023-10-21T00:00:00.000Z',
      },
      {
        _id: '6',
        title: 'JEEVSARTHI App Update: New Features for Vets',
        category: 'drug',
        imageUrl: 'https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?w=400',
        description: 'The JEEVSARTHI app has been updated with new features for veterinarians...',
        createdAt: '2023-10-20T00:00:00.000Z',
      },
    ];
  };

  const onRefresh = () => {
    setRefreshing(true);
    setCurrentPage(1);
    loadNews();
  };

  const filterNews = () => {
    let filtered = [...news];

    // Apply category filter
    if (activeCategory !== 'all') {
      filtered = filtered.filter(item => item.category === activeCategory);
    }

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(item =>
        item.title.toLowerCase().includes(query) ||
        (item.description && item.description.toLowerCase().includes(query))
      );
    }

    setFilteredNews(filtered);
  };

  const handleNewsPress = (newsItem) => {
    navigation.navigate('NewsDetail', { newsId: newsItem._id, newsItem });
  };

  const renderNewsCard = ({ item }) => {
    const categoryColor = getCategoryColor(item.category);
    
    return (
      <TouchableOpacity
        style={styles.newsCard}
        onPress={() => handleNewsPress(item)}
        activeOpacity={0.8}
      >
        <Image
          source={{ uri: item.imageUrl || 'https://via.placeholder.com/400x200' }}
          style={styles.newsImage}
          resizeMode="cover"
        />
        <View style={styles.newsCardContent}>
          <View style={[styles.categoryTag, { backgroundColor: `${categoryColor}15` }]}>
            <Text style={[styles.categoryText, { color: categoryColor }]}>
              {CATEGORIES.find(c => c.id === item.category)?.label || 'General'}
            </Text>
          </View>
          <Text style={styles.newsTitle} numberOfLines={2}>
            {item.title}
          </Text>
          <Text style={styles.newsDate}>
            {formatDate(item.createdAt)} • <Text style={styles.readMore}>Read more →</Text>
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading && news.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Theme.colors.primaryGreen} />
        <Text style={styles.loadingText}>Loading news...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={['#2E7D32', '#1976D2']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={rf(24)} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>News & Updates</Text>
            <Text style={styles.headerSubtitle}>
              Latest information on schemes, drugs, and disease alerts
            </Text>
          </View>
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <View style={styles.searchInputContainer}>
            <Ionicons name="search" size={rf(20)} color="#608a6b" style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search news..."
              placeholderTextColor="#608a6b"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                onPress={() => setSearchQuery('')}
                style={styles.clearButton}
              >
                <Ionicons name="close-circle" size={rf(20)} color="#608a6b" />
              </TouchableOpacity>
            )}
          </View>
        </View>
      </LinearGradient>

      {/* Category Filters */}
      <View style={styles.filterContainer}>
        <View style={styles.filterHeader}>
          <View style={styles.filterIconContainer}>
            <Ionicons name="filter" size={rf(18)} color={Theme.colors.textPrimary} />
          </View>
          <Text style={styles.filterHeaderText}>Filter by Category</Text>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryContainer}
          style={styles.categoryScroll}
        >
          {CATEGORIES.map((category) => (
            <TouchableOpacity
              key={category.id}
              style={[
                styles.categoryChip,
                activeCategory === category.id && styles.categoryChipActive,
                activeCategory === category.id && { 
                  backgroundColor: category.color,
                  shadowColor: category.color,
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.3,
                  shadowRadius: 4,
                  elevation: 5,
                },
              ]}
              onPress={() => {
                setActiveCategory(category.id);
                setCurrentPage(1);
              }}
            >
              {activeCategory === category.id && (
                <Ionicons 
                  name="checkmark-circle" 
                  size={rf(14)} 
                  color="#FFFFFF" 
                  style={{ marginRight: wp(1.5) }} 
                />
              )}
              <Text
                style={[
                  styles.categoryChipText,
                  activeCategory === category.id 
                    ? { color: '#FFFFFF', fontWeight: '700' }
                    : { color: Theme.colors.textPrimary, fontWeight: '600' },
                ]}
              >
                {category.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* News Grid */}
      <FlatList
        data={filteredNews}
        renderItem={renderNewsCard}
        keyExtractor={(item) => item._id}
        numColumns={2}
        contentContainerStyle={styles.newsGrid}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        onEndReached={() => {
          if (currentPage < totalPages && !loading) {
            setCurrentPage(prev => prev + 1);
          }
        }}
        onEndReachedThreshold={0.5}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="newspaper-outline" size={rf(64)} color={Theme.colors.textSecondary} />
            <Text style={styles.emptyText}>No news found</Text>
            <Text style={styles.emptySubtext}>Try adjusting your filters</Text>
          </View>
        }
      />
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
    paddingBottom: hp(3),
    paddingHorizontal: wp(4),
    borderBottomLeftRadius: rf(24),
    borderBottomRightRadius: rf(24),
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: hp(2),
  },
  backButton: {
    width: wp(10),
    height: wp(10),
    borderRadius: wp(5),
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: wp(3),
  },
  headerTextContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: rf(24),
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: hp(0.5),
  },
  headerSubtitle: {
    fontSize: rf(14),
    color: 'rgba(255, 255, 255, 0.9)',
  },
  searchContainer: {
    marginTop: hp(1),
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: rf(12),
    paddingHorizontal: wp(3),
    height: hp(6),
  },
  searchIcon: {
    marginRight: wp(2),
  },
  searchInput: {
    flex: 1,
    fontSize: rf(14),
    color: Theme.colors.textPrimary,
  },
  clearButton: {
    padding: wp(1),
  },
  filterContainer: {
    backgroundColor: '#FFFFFF',
    paddingVertical: hp(1.5),
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  filterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: wp(4),
    marginBottom: hp(1),
  },
  filterIconContainer: {
    width: wp(8),
    height: wp(8),
    borderRadius: wp(4),
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: wp(2),
  },
  filterHeaderText: {
    fontSize: rf(13),
    fontWeight: '600',
    color: Theme.colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  categoryScroll: {
    maxHeight: hp(8),
  },
  categoryContainer: {
    paddingHorizontal: wp(4),
    paddingVertical: hp(0.5),
    gap: wp(2.5),
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: wp(4.5),
    paddingVertical: hp(1.2),
    borderRadius: rf(25),
    backgroundColor: '#F3F4F6',
    marginRight: wp(2.5),
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
  },
  categoryChipActive: {
    borderWidth: 0,
  },
  categoryChipText: {
    fontSize: rf(13),
    fontWeight: '600',
  },
  newsGrid: {
    padding: wp(4),
    paddingBottom: hp(10),
  },
  newsCard: {
    width: (width - wp(12)) / 2,
    backgroundColor: '#FFFFFF',
    borderRadius: rf(16),
    marginBottom: hp(2),
    marginRight: wp(2),
    overflow: 'hidden',
    ...Theme.shadows.md,
  },
  newsImage: {
    width: '100%',
    height: hp(15),
    backgroundColor: '#E5E7EB',
  },
  newsCardContent: {
    padding: wp(3),
  },
  categoryTag: {
    alignSelf: 'flex-start',
    paddingHorizontal: wp(2.5),
    paddingVertical: hp(0.5),
    borderRadius: rf(12),
    marginBottom: hp(1),
  },
  categoryText: {
    fontSize: rf(10),
    fontWeight: '700',
  },
  newsTitle: {
    fontSize: rf(14),
    fontWeight: '700',
    color: Theme.colors.textPrimary,
    marginBottom: hp(1),
    lineHeight: rf(20),
  },
  newsDate: {
    fontSize: rf(11),
    color: Theme.colors.textSecondary,
  },
  readMore: {
    color: Theme.colors.techBlue,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
  },
  loadingText: {
    marginTop: hp(2),
    fontSize: rf(14),
    color: Theme.colors.textSecondary,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: hp(10),
  },
  emptyText: {
    fontSize: rf(18),
    fontWeight: '700',
    color: Theme.colors.textPrimary,
    marginTop: hp(2),
  },
  emptySubtext: {
    fontSize: rf(14),
    color: Theme.colors.textSecondary,
    marginTop: hp(0.5),
  },
});

