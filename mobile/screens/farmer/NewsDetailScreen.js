import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Dimensions,
  Share,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../constants/Theme';
import { useNavigation, useRoute } from '@react-navigation/native';
import { newsAPI } from '../../config/api';
import { wp, hp, rf } from '../../utils/responsive';

const { width } = Dimensions.get('window');

const getCategoryColor = (category) => {
  const categories = {
    scheme: '#1FA464',
    drug: '#3D7BF2',
    disease: '#DF3434',
    general: '#989898',
  };
  return categories[category] || '#989898';
};

const formatDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

export default function NewsDetailScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { newsId, newsItem: initialNewsItem } = route.params || {};
  
  const [newsItem, setNewsItem] = useState(initialNewsItem);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Always load from API to get fullDescription (list API excludes it)
    if (newsId) {
      loadNewsDetail();
    } else if (initialNewsItem) {
      // If no newsId but have initialNewsItem, use it but still try to load if has _id
      if (initialNewsItem._id) {
        loadNewsDetail();
      } else {
        setLoading(false);
      }
    } else {
      setLoading(false);
    }
  }, [newsId]);

  const loadNewsDetail = async () => {
    try {
      setLoading(true);
      // Use newsId from params, or try to get from initialNewsItem
      const idToLoad = newsId || initialNewsItem?._id;
      
      if (!idToLoad) {
        setLoading(false);
        return;
      }
      
      const response = await newsAPI.getNewsById(idToLoad);
      
      if (response.data.success) {
        const newsData = response.data.data;
        setNewsItem(newsData);
      } else {
        // Fallback to initialNewsItem if API fails
        setNewsItem(initialNewsItem || getMockNewsItem());
      }
    } catch (error) {
      // Fallback to initialNewsItem or mock data
      setNewsItem(initialNewsItem || getMockNewsItem());
    } finally {
      setLoading(false);
    }
  };

  const getMockNewsItem = () => {
    return {
      _id: newsId || '1',
      title: 'New Government Subsidy for Dairy Farmers Announced',
      category: 'scheme',
      imageUrl: 'https://images.unsplash.com/photo-1560493676-04071c5f467b?w=800',
      description: 'The government has announced a new subsidy scheme for dairy farmers across the country. This initiative aims to support small and medium-scale dairy operations.',
      fullDescription: `The government has announced a new subsidy scheme for dairy farmers across the country. This initiative aims to support small and medium-scale dairy operations and improve the overall dairy sector.

Key Highlights:
• 33% subsidy on dairy farming equipment
• Interest-free loans for dairy farm setup
• Free veterinary services for registered farmers
• Training programs on modern dairy practices

Eligibility Criteria:
- Must be a registered dairy farmer
- Minimum 5 cattle ownership
- Valid Aadhaar card required

Application Process:
1. Visit the nearest agriculture office
2. Submit required documents
3. Complete verification process
4. Receive approval within 15 days

For more information, contact your local agriculture department or visit the official government portal.`,
      createdAt: '2023-10-25T00:00:00.000Z',
    };
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `${newsItem?.title}\n\n${newsItem?.description?.substring(0, 100)}...`,
        title: newsItem?.title,
      });
    } catch (error) {
      // Share error handled silently
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Theme.colors.primaryGreen} />
        <Text style={styles.loadingText}>Loading news...</Text>
      </View>
    );
  }

  if (!newsItem) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorText}>News not found</Text>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const categoryColor = getCategoryColor(newsItem.category);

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
            style={styles.headerIconButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={rf(24)} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.headerIconButton}
            onPress={handleShare}
          >
            <Ionicons name="share-social-outline" size={rf(24)} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* News Image */}
        <Image
          source={{ uri: newsItem.imageUrl || 'https://via.placeholder.com/800x400' }}
          style={styles.newsImage}
          resizeMode="cover"
        />

        {/* News Content */}
        <View style={styles.contentContainer}>
          {/* Category Tag */}
          <View style={[styles.categoryTag, { backgroundColor: `${categoryColor}15` }]}>
            <Text style={[styles.categoryText, { color: categoryColor }]}>
              {newsItem.category?.charAt(0).toUpperCase() + newsItem.category?.slice(1) || 'General'}
            </Text>
          </View>

          {/* Title */}
          <Text style={styles.newsTitle}>{newsItem.title}</Text>

          {/* Date */}
          <View style={styles.dateContainer}>
            <Ionicons name="calendar-outline" size={rf(16)} color={Theme.colors.textSecondary} />
            <Text style={styles.newsDate}>{formatDate(newsItem.createdAt)}</Text>
          </View>

          {/* Divider */}
          <View style={styles.divider} />

          {/* Always show Description first */}
          {newsItem.description && (
            <Text style={styles.newsDescription}>{newsItem.description}</Text>
          )}

          {/* Full Article Content - Show if fullDescription exists */}
          {newsItem.fullDescription && String(newsItem.fullDescription).trim().length > 0 ? (
            <View style={styles.fullArticleContainer}>
              {newsItem.description && (
                <>
                  <View style={styles.divider} />
                  <Text style={styles.fullArticleTitle}>Full Article</Text>
                </>
              )}
              <Text style={styles.fullArticleContent}>
                {String(newsItem.fullDescription).trim()}
              </Text>
            </View>
          ) : null}
          
        </View>
      </ScrollView>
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
    paddingBottom: hp(2),
    paddingHorizontal: wp(4),
    borderBottomLeftRadius: rf(24),
    borderBottomRightRadius: rf(24),
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerIconButton: {
    width: wp(10),
    height: wp(10),
    borderRadius: wp(5),
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: hp(5),
  },
  newsImage: {
    width: width,
    height: hp(30),
    backgroundColor: '#E5E7EB',
  },
  contentContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: rf(24),
    borderTopRightRadius: rf(24),
    marginTop: -rf(24),
    padding: wp(5),
    paddingTop: wp(6),
  },
  categoryTag: {
    alignSelf: 'flex-start',
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.75),
    borderRadius: rf(16),
    marginBottom: hp(2),
  },
  categoryText: {
    fontSize: rf(12),
    fontWeight: '700',
  },
  newsTitle: {
    fontSize: rf(24),
    fontWeight: '800',
    color: Theme.colors.textPrimary,
    marginBottom: hp(2),
    lineHeight: rf(32),
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(2),
    marginBottom: hp(2),
  },
  newsDate: {
    fontSize: rf(14),
    color: Theme.colors.textSecondary,
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: hp(2),
  },
  newsDescription: {
    fontSize: rf(16),
    color: Theme.colors.textPrimary,
    lineHeight: rf(26),
    marginBottom: hp(2),
  },
  fullArticleContainer: {
    marginTop: hp(2),
  },
  fullArticleTitle: {
    fontSize: rf(20),
    fontWeight: '700',
    color: Theme.colors.textPrimary,
    marginBottom: hp(1.5),
  },
  fullArticleContent: {
    fontSize: rf(16),
    color: Theme.colors.textPrimary,
    lineHeight: rf(26),
    marginBottom: hp(2),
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
  errorText: {
    fontSize: rf(18),
    fontWeight: '700',
    color: Theme.colors.textPrimary,
    marginBottom: hp(2),
  },
  backButton: {
    backgroundColor: Theme.colors.primaryGreen,
    paddingHorizontal: wp(6),
    paddingVertical: hp(1.5),
    borderRadius: rf(12),
    marginTop: hp(2),
  },
  backButtonText: {
    color: '#FFFFFF',
    fontSize: rf(14),
    fontWeight: '600',
  },
});

