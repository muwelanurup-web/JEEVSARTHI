import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../constants/Theme';
import { useNavigation } from '@react-navigation/native';
import { farmerAPI, prescriptionAPI } from '../../config/api';
import { useLanguage } from '../../context/LanguageContext';
import { wp, hp, rf } from '../../utils/responsive';

export default function FarmerTasksScreen() {
  const navigation = useNavigation();
  const { t } = useLanguage();
  const [animalsWithTasks, setAnimalsWithTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadAnimalsWithTasks();
  }, []);

  const loadAnimalsWithTasks = async () => {
    setLoading(true);
    try {
      // Get all animals
      const animalsResponse = await farmerAPI.getAnimals();
      if (animalsResponse.data.success) {
        const animals = animalsResponse.data.data || [];
        
        // Get tasks for all animals and filter animals that have pending tasks
        const animalsWithPendingTasks = [];
        
        for (const animal of animals) {
          try {
            const tasksResponse = await prescriptionAPI.getAnimalTasks(animal._id);
            if (tasksResponse.data.success) {
              const tasks = tasksResponse.data.data.tasks || [];
              const pendingTasks = tasks.filter(task => !task.isCompleted);
              
              if (pendingTasks.length > 0) {
                animalsWithPendingTasks.push({
                  animal,
                  pendingTasksCount: pendingTasks.length,
                  totalTasksCount: tasks.length,
                });
              }
            }
          } catch (error) {
            // Skip animals with errors
            console.error(`Error loading tasks for animal ${animal._id}:`, error);
          }
        }
        
        setAnimalsWithTasks(animalsWithPendingTasks);
      }
    } catch (error) {
      console.error('Error loading animals with tasks:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadAnimalsWithTasks();
  };

  const filteredAnimals = animalsWithTasks.filter((item) => {
    const animal = item.animal;
    const name = animal.animalName || animal.name || '';
    const id = animal.pashuAadhaarId || animal.tagId || '';
    const searchLower = searchQuery.toLowerCase();
    return (
      name.toLowerCase().includes(searchLower) ||
      id.toLowerCase().includes(searchLower)
    );
  });

  if (loading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color={Theme.colors.primaryGreen} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={rf(24)} color="#0d1b10" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>JEEVSARTHI</Text>
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.headerIcon}>
            <Ionicons name="search" size={rf(24)} color="#0d1b10" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerIcon}>
            <Ionicons name="ellipsis-vertical" size={rf(24)} color="#0d1b10" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Page Heading */}
        <View style={styles.headingContainer}>
          <Text style={styles.pageTitle}>My Tasks</Text>
          <Text style={styles.pageSubtitle}>
            Animals with pending prescription tasks
          </Text>
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <View style={styles.searchInputContainer}>
            <View style={styles.searchIconContainer}>
              <Ionicons name="search" size={rf(20)} color="#6B7280" />
            </View>
            <TextInput
              style={styles.searchInput}
              placeholder="Search by Animal Name or ID"
              placeholderTextColor="#9CA3AF"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                onPress={() => setSearchQuery('')}
                style={styles.clearButton}
              >
                <Ionicons name="close-circle" size={rf(20)} color="#6B7280" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Animal Cards */}
        <View style={styles.cardsContainer}>
          {filteredAnimals.length > 0 ? (
            filteredAnimals.map((item, index) => {
              const animal = item.animal;
              return (
                <View key={animal._id || index} style={styles.animalCard}>
                  <View style={styles.cardContent}>
                    <View style={styles.animalInfo}>
                      <View style={styles.animalNameRow}>
                        <Ionicons 
                          name="paw" 
                          size={rf(20)} 
                          color={Theme.colors.primaryGreen} 
                          style={styles.animalIcon}
                        />
                        <View style={styles.animalNameContainer}>
                          <Text style={styles.animalName}>
                            {animal.animalName || animal.name || 'Unnamed Animal'}
                          </Text>
                          <Text style={styles.animalId}>
                            ID: {animal.pashuAadhaarId || animal.tagId || 'N/A'}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.taskBadge}>
                        <Text style={styles.taskBadgeText}>
                          {item.pendingTasksCount} / {item.totalTasksCount}
                        </Text>
                        <Text style={styles.taskBadgeLabel}>Pending</Text>
                      </View>
                    </View>
                  </View>
                  
                  <TouchableOpacity
                    style={styles.viewTaskButton}
                    onPress={() => {
                      navigation.navigate('AnimalTasksDetail', {
                        animalId: animal._id,
                        animalData: animal,
                      });
                    }}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.viewTaskButtonText}>View Tasks</Text>
                    <Ionicons name="chevron-forward" size={rf(18)} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              );
            })
          ) : (
            <View style={styles.emptyStateCard}>
              <View style={styles.emptyIconContainer}>
                <Ionicons name="checkmark-done-circle-outline" size={rf(48)} color={Theme.colors.textSecondary} />
              </View>
              <Text style={styles.emptyTitle}>No Tasks Available</Text>
              <Text style={styles.emptySubtitle}>
                {searchQuery 
                  ? 'No animals found matching your search'
                  : 'All tasks are completed! No pending tasks for your animals.'}
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.backgroundLight,
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.5),
    backgroundColor: Theme.colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
  },
  headerTitle: {
    fontSize: rf(18),
    fontWeight: '700',
    color: Theme.colors.textPrimary,
  },
  headerRight: {
    flexDirection: 'row',
    gap: wp(2),
  },
  headerIcon: {
    width: wp(10),
    height: wp(10),
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Theme.colors.backgroundLight,
    borderRadius: wp(5),
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingBottom: hp(4),
  },
  headingContainer: {
    paddingHorizontal: wp(4),
    paddingTop: hp(2),
    paddingBottom: hp(1),
  },
  pageTitle: {
    fontSize: rf(24),
    fontWeight: '800',
    color: Theme.colors.textPrimary,
    marginBottom: hp(0.5),
    letterSpacing: -0.3,
  },
  pageSubtitle: {
    fontSize: rf(14),
    color: Theme.colors.textSecondary,
  },
  searchContainer: {
    paddingHorizontal: wp(4),
    paddingBottom: hp(1.5),
  },
  searchInputContainer: {
    flexDirection: 'row',
    height: hp(6),
    backgroundColor: Theme.colors.background,
    borderRadius: rf(12),
    borderWidth: 1,
    borderColor: '#E5E7EB',
    overflow: 'hidden',
    alignItems: 'center',
  },
  searchIconContainer: {
    width: wp(12),
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchInput: {
    flex: 1,
    paddingHorizontal: wp(2),
    fontSize: rf(16),
    color: '#0d1b10',
  },
  clearButton: {
    padding: wp(2),
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardsContainer: {
    paddingHorizontal: wp(4),
    gap: hp(1.5),
  },
  animalCard: {
    backgroundColor: Theme.colors.background,
    borderRadius: rf(16),
    marginBottom: hp(1.5),
    overflow: 'hidden',
    ...Theme.shadows.md,
  },
  cardContent: {
    padding: wp(4),
  },
  animalInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  animalNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: wp(3),
  },
  animalIcon: {
    marginRight: wp(1),
  },
  animalNameContainer: {
    flex: 1,
    gap: hp(0.3),
  },
  animalName: {
    fontSize: rf(18),
    fontWeight: '700',
    color: Theme.colors.textPrimary,
    letterSpacing: -0.3,
  },
  animalId: {
    fontSize: rf(13),
    color: Theme.colors.textSecondary,
    fontWeight: '500',
  },
  taskBadge: {
    alignItems: 'center',
    backgroundColor: '#F3E8FF',
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.8),
    borderRadius: rf(12),
    minWidth: wp(18),
  },
  taskBadgeText: {
    fontSize: rf(16),
    fontWeight: '700',
    color: '#9575CD',
  },
  taskBadgeLabel: {
    fontSize: rf(10),
    color: '#9575CD',
    fontWeight: '500',
    marginTop: hp(0.2),
  },
  viewTaskButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#9575CD',
    paddingVertical: hp(1.5),
    paddingHorizontal: wp(4),
    gap: wp(2),
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  viewTaskButtonText: {
    fontSize: rf(15),
    fontWeight: '700',
    color: '#FFFFFF',
  },
  emptyStateCard: {
    marginTop: hp(4),
    padding: wp(8),
    borderRadius: rf(12),
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    gap: hp(1.5),
  },
  emptyIconContainer: {
    width: wp(16),
    height: wp(16),
    borderRadius: wp(8),
    backgroundColor: 'rgba(149, 117, 205, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: rf(18),
    fontWeight: 'bold',
    color: '#1F2937',
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: rf(14),
    color: '#6B7280',
    textAlign: 'center',
  },
});

