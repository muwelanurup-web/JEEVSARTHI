import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../constants/Theme';
import { useNavigation, useRoute } from '@react-navigation/native';
import { prescriptionAPI, farmerAPI } from '../../config/api';
import { wp, hp, rf } from '../../utils/responsive';

export default function AnimalTasksDetailScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { animalId, animalData } = route.params || {};
  
  const [animal, setAnimal] = useState(animalData || null);
  const [tasks, setTasks] = useState([]);
  const [tasksByPrescription, setTasksByPrescription] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (animalData) {
      setAnimal(animalData);
      loadTasks();
    } else if (animalId) {
      loadAnimalDetails();
    }
  }, [animalId, animalData]);

  const loadAnimalDetails = async () => {
    try {
      // Load animal details if not provided
      const response = await farmerAPI.getAnimals();
      if (response.data.success) {
        const animals = response.data.data || [];
        const foundAnimal = animals.find(a => 
          a._id === animalId || 
          a.pashuAadhaarId === animalId || 
          a.tagId === animalId
        );
        if (foundAnimal) {
          setAnimal(foundAnimal);
          loadTasks();
        } else {
          Alert.alert('Error', 'Animal not found');
          navigation.goBack();
        }
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to load animal details');
      navigation.goBack();
    }
  };

  const loadTasks = async () => {
    if (!animal?._id) return;
    setLoading(true);
    try {
      const response = await prescriptionAPI.getAnimalTasks(animal._id);
      if (response.data.success) {
        setTasks(response.data.data.tasks || []);
        setTasksByPrescription(response.data.data.tasksByPrescription || []);
      }
    } catch (error) {
      console.error('Error loading tasks:', error);
      Alert.alert('Error', 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkTaskComplete = async (taskId, isCompleted) => {
    try {
      let response;
      if (isCompleted) {
        response = await prescriptionAPI.markTaskComplete(taskId);
      } else {
        response = await prescriptionAPI.markTaskIncomplete(taskId);
      }

      if (response.data.success) {
        await loadTasks();
        Alert.alert('Success', isCompleted ? 'Task marked as complete!' : 'Task marked as incomplete');
      }
    } catch (error) {
      console.error('Error updating task:', error);
      Alert.alert('Error', 'Failed to update task. Please try again.');
    }
  };

  const formatTaskDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const taskDate = new Date(date);
    taskDate.setHours(0, 0, 0, 0);

    if (taskDate.getTime() === today.getTime()) {
      return 'Today';
    } else if (taskDate.getTime() === today.getTime() + 86400000) {
      return 'Tomorrow';
    } else if (taskDate.getTime() === today.getTime() - 86400000) {
      return 'Yesterday';
    }
    
    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).replace(/\//g, ' / ');
  };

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
          <View style={styles.headerIconPlaceholder} />
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Animal Info Card */}
        <View style={styles.animalInfoCard}>
          <View style={styles.animalInfoHeader}>
            <View style={styles.animalInfoLeft}>
              <Ionicons name="paw" size={rf(24)} color={Theme.colors.primaryGreen} />
              <View style={styles.animalInfoText}>
                <Text style={styles.animalName}>
                  {animal?.animalName || animal?.name || 'Unnamed Animal'}
                </Text>
                <Text style={styles.animalId}>
                  ID: {animal?.pashuAadhaarId || animal?.tagId || 'N/A'}
                </Text>
              </View>
            </View>
            <View style={styles.taskCountBadge}>
              <Text style={styles.taskCountNumber}>
                {tasks.filter(t => !t.isCompleted).length}
              </Text>
              <Text style={styles.taskCountLabel}>Pending</Text>
            </View>
          </View>
        </View>

        {/* Daily Tasks Section */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Daily Tasks</Text>
            {tasksByPrescription.length > 0 && (
              <Text style={styles.taskCountText}>
                {tasks.filter(t => !t.isCompleted).length} Pending
              </Text>
            )}
          </View>
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color={Theme.colors.primaryGreen} />
            </View>
          ) : tasksByPrescription.length > 0 ? (
            <View style={styles.tasksContainer}>
              {tasksByPrescription.map((prescGroup, prescIndex) => (
                <View key={prescGroup.prescriptionId} style={styles.prescriptionTaskGroup}>
                  <View style={styles.prescriptionTaskHeader}>
                    <View style={styles.prescriptionTaskInfo}>
                      <Text style={styles.prescriptionTaskDisease}>{prescGroup.disease}</Text>
                      <Text style={styles.prescriptionTaskVet}>By: {prescGroup.vetName}</Text>
                    </View>
                    <View style={styles.prescriptionTaskProgress}>
                      <Text style={styles.prescriptionTaskProgressText}>
                        {prescGroup.tasks.filter(t => t.isCompleted).length} / {prescGroup.tasks.length}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.tasksList}>
                    {prescGroup.tasks.map((task, taskIndex) => (
                      <View 
                        key={task._id || taskIndex} 
                        style={[
                          styles.taskRow,
                          task.isCompleted && styles.taskRowCompleted,
                        ]}
                      >
                        <View style={styles.taskDateColumn}>
                          <Text style={[
                            styles.taskDateText,
                            task.isCompleted && styles.taskDateTextCompleted,
                          ]}>
                            {formatTaskDate(task.taskDate)}
                          </Text>
                          <Text style={[
                            styles.taskDayText,
                            task.isCompleted && styles.taskDayTextCompleted,
                          ]}>
                            Day {task.dayNumber}
                          </Text>
                        </View>
                        <View style={styles.taskMedicinesColumn}>
                          {task.medicines && task.medicines.length > 0 && (
                            <View style={styles.taskMedicinesList}>
                              {task.medicines.map((med, medIndex) => (
                                <Text key={medIndex} style={[
                                  styles.taskMedicineText,
                                  task.isCompleted && styles.taskMedicineTextCompleted,
                                ]}>
                                  • {med.name} ({med.dosage})
                                </Text>
                              ))}
                            </View>
                          )}
                        </View>
                        <TouchableOpacity
                          style={[
                            styles.taskCheckbox,
                            task.isCompleted && styles.taskCheckboxCompleted,
                          ]}
                          onPress={() => handleMarkTaskComplete(task._id, !task.isCompleted)}
                          activeOpacity={0.7}
                        >
                          {task.isCompleted ? (
                            <Ionicons name="checkmark-circle" size={rf(28)} color="#10B981" />
                          ) : (
                            <Ionicons name="ellipse-outline" size={rf(28)} color="#9CA3AF" />
                          )}
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.emptyTasksContainer}>
              <Ionicons name="checkmark-done-circle-outline" size={rf(48)} color={Theme.colors.textSecondary} />
              <Text style={styles.emptyTasksText}>No tasks available</Text>
              <Text style={styles.emptyTasksSubtext}>Tasks will appear here when prescriptions are assigned</Text>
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
    width: wp(24),
    alignItems: 'flex-end',
  },
  headerIconPlaceholder: {
    width: wp(10),
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingBottom: hp(4),
  },
  animalInfoCard: {
    backgroundColor: Theme.colors.background,
    marginHorizontal: wp(4),
    marginTop: hp(2),
    marginBottom: hp(1),
    borderRadius: rf(16),
    padding: wp(4),
    ...Theme.shadows.md,
  },
  animalInfoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  animalInfoLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: wp(3),
  },
  animalInfoText: {
    flex: 1,
    gap: hp(0.3),
  },
  animalName: {
    fontSize: rf(20),
    fontWeight: '700',
    color: Theme.colors.textPrimary,
    letterSpacing: -0.3,
  },
  animalId: {
    fontSize: rf(14),
    color: Theme.colors.textSecondary,
    fontWeight: '500',
  },
  taskCountBadge: {
    alignItems: 'center',
    backgroundColor: '#F3E8FF',
    paddingHorizontal: wp(4),
    paddingVertical: hp(1),
    borderRadius: rf(12),
    minWidth: wp(20),
  },
  taskCountNumber: {
    fontSize: rf(20),
    fontWeight: '700',
    color: '#9575CD',
  },
  taskCountLabel: {
    fontSize: rf(11),
    color: '#9575CD',
    fontWeight: '500',
    marginTop: hp(0.2),
  },
  sectionCard: {
    backgroundColor: Theme.colors.background,
    marginHorizontal: wp(4),
    marginTop: hp(1),
    borderRadius: rf(16),
    padding: wp(4),
    ...Theme.shadows.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: hp(1),
  },
  sectionTitle: {
    fontSize: rf(20),
    fontWeight: '700',
    color: Theme.colors.textPrimary,
    letterSpacing: -0.3,
  },
  taskCountText: {
    fontSize: rf(12),
    fontWeight: '600',
    color: Theme.colors.primaryGreen,
    backgroundColor: '#E8F5E9',
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.5),
    borderRadius: rf(12),
  },
  tasksContainer: {
    gap: hp(2),
  },
  prescriptionTaskGroup: {
    backgroundColor: '#FFFFFF',
    borderRadius: rf(12),
    padding: wp(3),
    marginBottom: hp(1),
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  prescriptionTaskHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: hp(1.5),
    paddingBottom: hp(1),
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  prescriptionTaskInfo: {
    flex: 1,
  },
  prescriptionTaskDisease: {
    fontSize: rf(15),
    fontWeight: '700',
    color: '#111813',
    marginBottom: hp(0.3),
  },
  prescriptionTaskVet: {
    fontSize: rf(12),
    color: '#608a6b',
  },
  prescriptionTaskProgress: {
    backgroundColor: '#F0F9FF',
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.5),
    borderRadius: rf(12),
  },
  prescriptionTaskProgressText: {
    fontSize: rf(12),
    fontWeight: '600',
    color: '#1E40AF',
  },
  tasksList: {
    gap: hp(1),
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: wp(3),
    backgroundColor: '#F9FAFB',
    borderRadius: rf(10),
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: wp(3),
  },
  taskRowCompleted: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
    opacity: 0.8,
  },
  taskDateColumn: {
    width: wp(22),
    alignItems: 'flex-start',
    gap: hp(0.3),
  },
  taskDateText: {
    fontSize: rf(14),
    fontWeight: '700',
    color: '#111813',
  },
  taskDateTextCompleted: {
    color: '#6B7280',
    textDecorationLine: 'line-through',
  },
  taskDayText: {
    fontSize: rf(11),
    color: '#608a6b',
    fontWeight: '500',
  },
  taskDayTextCompleted: {
    color: '#9CA3AF',
  },
  taskMedicinesColumn: {
    flex: 1,
    justifyContent: 'center',
  },
  taskMedicinesList: {
    gap: hp(0.2),
  },
  taskMedicineText: {
    fontSize: rf(12),
    color: '#374151',
    lineHeight: rf(16),
  },
  taskMedicineTextCompleted: {
    color: '#9CA3AF',
    textDecorationLine: 'line-through',
  },
  taskCheckbox: {
    width: wp(10),
    height: wp(10),
    justifyContent: 'center',
    alignItems: 'center',
  },
  taskCheckboxCompleted: {
    // Completed style already applied
  },
  emptyTasksContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: hp(4),
    gap: hp(1),
  },
  emptyTasksText: {
    fontSize: rf(16),
    fontWeight: '600',
    color: Theme.colors.textSecondary,
    marginTop: hp(1),
  },
  emptyTasksSubtext: {
    fontSize: rf(12),
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    opacity: 0.7,
  },
});

