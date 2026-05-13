import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
  Modal,
  TextInput,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../constants/Theme';
import { useNavigation, useRoute } from '@react-navigation/native';
import { farmerAPI, treatmentAPI, prescriptionAPI } from '../../config/api';
import { useAuth } from '../../context/AuthContext';
import { wp, hp, rf } from '../../utils/responsive';
import * as ImagePicker from 'expo-image-picker';

export default function AnimalDetailsScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { user } = useAuth();
  const { animalId, animalData } = route.params || {};
  const [animal, setAnimal] = useState(animalData || null);
  const [prescriptions, setPrescriptions] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [tasksByPrescription, setTasksByPrescription] = useState([]);
  const [withdrawalAlert, setWithdrawalAlert] = useState(null);
  const [loading, setLoading] = useState(!animalData);
  const [loadingPrescriptions, setLoadingPrescriptions] = useState(true);
  const [loadingTasks, setLoadingTasks] = useState(true);
  const [loadingWithdrawalAlerts, setLoadingWithdrawalAlerts] = useState(true);
  const [activeTab, setActiveTab] = useState(route.params?.tab || 'details');
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingImage, setEditingImage] = useState(false);
  const getSafePhone = (raw) => {
    if (raw === undefined || raw === null) return '';
    if (typeof raw === 'string' || typeof raw === 'number') return String(raw);
    if (typeof raw === 'object' && raw.phone) return String(raw.phone);
    return '';
  };

  const [editForm, setEditForm] = useState({
    frontPhoto: '',
    weight: '',
    healthStatus: 'healthy',
    ownerName: '',
    ownerPhone: '',
    ownerEmail: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!animalData && animalId) {
      loadAnimalDetails();
    } else if (animal) {
      loadPrescriptions();
      loadTasks();
      loadWithdrawalAlerts();
      // Initialize edit form
      setEditForm({
        frontPhoto: animal.frontPhoto || '',
        weight: animal.weight ? String(animal.weight) : '',
        healthStatus: animal.healthStatus || 'healthy',
        ownerName: user?.name || '',
        ownerPhone: getSafePhone(user?.phone),
        ownerEmail: user?.email || '',
      });
    }
  }, [animalId, animal, user]);

  const loadAnimalDetails = async () => {
    setLoading(true);
    try {
      const response = await farmerAPI.getAnimals();
      if (response.data.success) {
        const animals = response.data.data || [];
        const foundAnimal = animals.find(a => a._id === animalId || a.pashuAadhaarId === animalId || a.tagId === animalId);
        if (foundAnimal) {
          setAnimal(foundAnimal);
        } else {
          Alert.alert('Error', 'Animal not found');
          navigation.goBack();
        }
      }
    } catch (error) {
      // Error loading animal
      Alert.alert('Error', 'Failed to load animal details');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const loadPrescriptions = async () => {
    if (!animal?._id) return;
    setLoadingPrescriptions(true);
    try {
      const response = await prescriptionAPI.getAnimalPrescriptions(animal._id);
      if (response.data.success) {
        setPrescriptions(response.data.data || []);
      }
    } catch (error) {
      // Error loading prescriptions
    } finally {
      setLoadingPrescriptions(false);
    }
  };

  const loadTasks = async () => {
    if (!animal?._id) return;
    setLoadingTasks(true);
    try {
      const response = await prescriptionAPI.getAnimalTasks(animal._id);
      if (response.data.success) {
        setTasks(response.data.data.tasks || []);
        setTasksByPrescription(response.data.data.tasksByPrescription || []);
      }
    } catch (error) {
      // Silently handle errors - tasks endpoint might not be available or return 500
      // Set empty arrays to show "No tasks available" state
      setTasks([]);
      setTasksByPrescription([]);
    } finally {
      setLoadingTasks(false);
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
        // Reload tasks
        await loadTasks();
        Alert.alert('Success', isCompleted ? 'Task marked as complete!' : 'Task marked as incomplete');
      }
    } catch (error) {
      // Silently handle task update errors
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

  const loadWithdrawalAlerts = async () => {
    if (!animal?._id) return;
    setLoadingWithdrawalAlerts(true);
    try {
      const response = await farmerAPI.getAlerts({ animalId: animal._id });
      if (response.data.success) {
        const allAlerts = response.data.data || [];
        // Filter alerts that have withdrawal end date in metadata
        const alertsWithWithdrawal = allAlerts.filter(alert => {
          const metadata = alert.metadata || {};
          const withdrawalDate = metadata.withdrawalEndDate;
          if (!withdrawalDate) return false;
          
          // Check if withdrawal period is still active (not expired)
          const endDate = new Date(withdrawalDate);
          const now = new Date();
          const isActive = endDate >= now;
          
          return isActive && (
            alert.type === 'warning' || 
            alert.title?.toLowerCase().includes('withdrawal') ||
            alert.prescriptionId
          );
        });
        
        // Sort by creation date (latest first) to get the most recent prescription
        alertsWithWithdrawal.sort((a, b) => {
          const dateA = new Date(a.createdAt || 0);
          const dateB = new Date(b.createdAt || 0);
          return dateB - dateA; // Latest first
        });
        
        // Get only the latest one (most recent prescription)
        const latestAlert = alertsWithWithdrawal.length > 0 ? alertsWithWithdrawal[0] : null;
        setWithdrawalAlert(latestAlert);
      }
    } catch (error) {
      // Silently handle withdrawal alerts loading errors
    } finally {
      setLoadingWithdrawalAlerts(false);
    }
  };

  const calculateWithdrawalProgress = (withdrawalEndDate) => {
    if (!withdrawalEndDate) return { progress: 0, daysRemaining: 0, isExpired: false };
    
    const endDate = new Date(withdrawalEndDate);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const end = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
    
    // Find start date (30 days before end date as default, or from metadata)
    const defaultStartDate = new Date(end);
    defaultStartDate.setDate(defaultStartDate.getDate() - 30);
    
    const totalDays = Math.ceil((end - defaultStartDate) / (1000 * 60 * 60 * 24));
    const daysElapsed = Math.ceil((today - defaultStartDate) / (1000 * 60 * 60 * 24));
    const daysRemaining = Math.ceil((end - today) / (1000 * 60 * 60 * 24));
    
    const progress = Math.max(0, Math.min(100, (daysElapsed / totalDays) * 100));
    const isExpired = today > end;
    
    return {
      progress: isExpired ? 100 : progress,
      daysRemaining: isExpired ? 0 : daysRemaining,
      isExpired,
      totalDays,
    };
  };

  const formatWithdrawalDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const getStatusColor = (status) => {
    const statusType = (status || 'healthy').toLowerCase();
    if (statusType.includes('healthy') || statusType.includes('safe')) {
      return { bg: '#D4EDDA', text: '#155724' };
    } else if (statusType.includes('warning') || statusType.includes('moderate')) {
      return { bg: '#FFF3CD', text: '#856404' };
    } else if (statusType.includes('sick') || statusType.includes('danger') || statusType.includes('critical')) {
      return { bg: '#F8D7DA', text: '#721C24' };
    }
    return { bg: '#D4EDDA', text: '#155724' };
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).replace(/\//g, ' / ');
  };

  const formatDateOfBirth = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).replace(/\//g, ' / ');
  };

  const calculateAgeFromDOB = (dateOfBirth) => {
    if (!dateOfBirth) return null;
    
    const today = new Date();
    const birthDate = new Date(dateOfBirth);
    
    let years = today.getFullYear() - birthDate.getFullYear();
    let months = today.getMonth() - birthDate.getMonth();
    
    if (months < 0 || (months === 0 && today.getDate() < birthDate.getDate())) {
      years--;
      months += 12;
    }
    
    if (today.getDate() < birthDate.getDate()) {
      months--;
      if (months < 0) {
        months += 12;
        years--;
      }
    }
    
    if (years > 0) {
      return `${years} ${years === 1 ? 'Year' : 'Years'}`;
    } else if (months > 0) {
      return `${months} ${months === 1 ? 'Month' : 'Months'}`;
    } else {
      const days = Math.floor((today - birthDate) / (1000 * 60 * 60 * 24));
      return `${days} ${days === 1 ? 'Day' : 'Days'}`;
    }
  };

  const formatGender = (gender) => {
    if (!gender) return 'N/A';
    return gender.charAt(0).toUpperCase() + gender.slice(1);
  };

  const handleEditPress = () => {
    setEditForm({
      frontPhoto: animal.frontPhoto || '',
      weight: animal.weight ? String(animal.weight) : '',
      healthStatus: animal.healthStatus || 'healthy',
      ownerName: user?.name || '',
      ownerPhone: user?.phone || '',
      ownerEmail: user?.email || '',
    });
    setShowEditModal(true);
  };

  const handleImagePicker = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Gallery permission is required to select image');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        if (asset.base64) {
          const imageUri = `data:image/jpeg;base64,${asset.base64}`;
          setEditForm({ ...editForm, frontPhoto: imageUri });
        } else {
          setEditForm({ ...editForm, frontPhoto: asset.uri });
        }
      }
    } catch (error) {
      // Error picking image
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // Update animal
      const updateData = {
        frontPhoto: editForm.frontPhoto,
        weight: editForm.weight ? parseFloat(editForm.weight) : undefined,
        healthStatus: editForm.healthStatus === 'warning' ? 'unhealthy' : editForm.healthStatus, // Map warning to unhealthy for backend
      };

      try {
        await farmerAPI.updateAnimal(animal._id, updateData);
      } catch (error) {
        // Error updating animal
        // If API endpoint doesn't exist, update local state only
        if (error.response?.status === 404) {
          // Update endpoint not available, updating local state only
        } else {
          throw error;
        }
      }
      
      // Update local state
      setAnimal({
        ...animal,
        frontPhoto: editForm.frontPhoto,
        weight: editForm.weight ? parseFloat(editForm.weight) : animal.weight,
        healthStatus: editForm.healthStatus === 'warning' ? 'unhealthy' : editForm.healthStatus,
      });

      // Update owner profile if changed
      if (editForm.ownerName !== user?.name || editForm.ownerPhone !== user?.phone || editForm.ownerEmail !== user?.email) {
        try {
          await farmerAPI.updateProfile({
            name: editForm.ownerName,
            phone: editForm.ownerPhone,
            email: editForm.ownerEmail,
          });
        } catch (error) {
          // Error updating profile
        }
      }

      setShowEditModal(false);
      Alert.alert('Success', 'Animal details updated successfully');
    } catch (error) {
      // Error saving
      Alert.alert('Error', error.response?.data?.message || 'Failed to update animal details');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={rf(24)} color="#111813" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Animal Details</Text>
          <TouchableOpacity>
            <Ionicons name="ellipsis-vertical" size={rf(24)} color="#111813" />
          </TouchableOpacity>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Theme.colors.primaryGreen} />
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </View>
    );
  }

  if (!animal) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={rf(24)} color="#111813" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Animal Details</Text>
          <TouchableOpacity>
            <Ionicons name="ellipsis-vertical" size={rf(24)} color="#111813" />
          </TouchableOpacity>
        </View>
        <View style={styles.emptyContainer}>
          <Ionicons name="paw-outline" size={rf(64)} color={Theme.colors.textSecondary} />
          <Text style={styles.emptyText}>Animal not found</Text>
        </View>
      </View>
    );
  }

  // Calculate status same way as TotalAnimalsScreen (Safe/Unsafe based on withdrawal + health)
  const checkWithdrawalStatus = (animalId) => {
    if (!withdrawalAlert) {
      return { hasActiveWithdrawal: false, isExpired: false };
    }
    
    const withdrawalEndDate = withdrawalAlert.metadata?.withdrawalEndDate;
    if (!withdrawalEndDate) {
      return { hasActiveWithdrawal: false, isExpired: false };
    }
    
    const endDate = new Date(withdrawalEndDate);
    const now = new Date();
    const isExpired = endDate < now;
    
    return {
      hasActiveWithdrawal: !isExpired,
      isExpired,
      withdrawalEndDate,
    };
  };

  const withdrawalStatus = checkWithdrawalStatus(animal._id);
  
  // Determine status same as TotalAnimalsScreen
  let statusColor = '#28A745'; // Safe - Green (default)
  let statusBg = 'rgba(40, 167, 69, 0.1)';
  let statusText = 'Safe';
  
  // If animal has active withdrawal period, show as Unsafe (Red)
  if (withdrawalStatus.hasActiveWithdrawal) {
    statusColor = '#DC3545'; // Unsafe - Red
    statusBg = 'rgba(220, 53, 69, 0.1)';
    statusText = 'Unsafe';
  } else if (withdrawalStatus.isExpired) {
    // Withdrawal period completed, show as Safe (Green)
    statusColor = '#28A745'; // Safe - Green
    statusBg = 'rgba(40, 167, 69, 0.1)';
    statusText = 'Safe';
  } else {
    // No active withdrawal, check health status
    const healthStatus = animal.healthStatus || animal.status || 'healthy';
    const statusType = healthStatus.toLowerCase();
    
    if (statusType.includes('warning') || statusType.includes('moderate')) {
      statusColor = '#FFC107'; // Warning - Yellow
      statusBg = 'rgba(255, 193, 7, 0.1)';
      statusText = 'Warning';
    } else if (statusType.includes('danger') || statusType.includes('critical') || statusType.includes('sick')) {
      statusColor = '#DC3545'; // Danger - Red
      statusBg = 'rgba(220, 53, 69, 0.1)';
      statusText = 'Danger';
    } else {
      statusColor = '#28A745'; // Safe - Green
      statusBg = 'rgba(40, 167, 69, 0.1)';
      statusText = 'Safe';
    }
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={rf(24)} color="#111813" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Animal Details</Text>
        <TouchableOpacity>
          <Ionicons name="ellipsis-vertical" size={rf(24)} color="#111813" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Animal Profile Section */}
        <View style={styles.profileSection}>
          <TouchableOpacity style={styles.editButton} onPress={handleEditPress}>
            <Ionicons name="create-outline" size={rf(20)} color="#608a6b" />
          </TouchableOpacity>
          
          <View style={styles.profileContent}>
            {/* Animal Image */}
            <View style={styles.animalImageContainer}>
              {animal.frontPhoto ? (
                <Image
                  source={{ uri: animal.frontPhoto }}
                  style={styles.animalImage}
                  resizeMode="cover"
                />
              ) : (
                <View style={styles.animalImagePlaceholder}>
                  <Ionicons name="paw" size={rf(48)} color={Theme.colors.primaryGreen} />
                </View>
              )}
            </View>

            {/* Animal Name and ID */}
            <View style={styles.nameContainer}>
              <Text style={styles.animalName}>
                {animal.animalName || animal.name || 'Unnamed Animal'}
              </Text>
              <Text style={styles.animalId}>
                ID: {animal.pashuAadhaarId || animal.tagId || 'N/A'}
              </Text>
            </View>

            {/* Status Badge (Safe/Unsafe) - Same as TotalAnimalsScreen */}
            <View style={[styles.statusBadge, { backgroundColor: statusBg }]}>
              <Text style={[styles.statusText, { color: statusColor }]}>
                {statusText}
              </Text>
            </View>

            {/* Key Details Grid */}
            <View style={styles.detailsGrid}>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Ear Tag</Text>
                <Text style={styles.detailValue}>{animal.earTagNumber || 'N/A'}</Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Breed</Text>
                <Text style={styles.detailValue}>{animal.breed || 'N/A'}</Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Species</Text>
                <Text style={styles.detailValue}>
                  {animal.species ? `${animal.species.charAt(0).toUpperCase() + animal.species.slice(1)}${animal.species.toLowerCase() === 'cow' ? ' (Bos taurus)' : ''}` : 'N/A'}
                </Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Gender</Text>
                <Text style={styles.detailValue}>{formatGender(animal.gender)}</Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Age</Text>
                <Text style={styles.detailValue}>
                  {animal.dateOfBirth 
                    ? calculateAgeFromDOB(animal.dateOfBirth) || 'N/A'
                    : (animal.age ? `${animal.age} ${animal.ageUnit === 'years' ? 'Years' : animal.ageUnit === 'months' ? 'Months' : 'Years'}` : 'N/A')}
                </Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Weight</Text>
                <Text style={styles.detailValue}>{animal.weight ? `${animal.weight} kg` : 'N/A'}</Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Date of Birth</Text>
                <Text style={styles.detailValue}>{formatDateOfBirth(animal.dateOfBirth)}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Owner Details Section */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Owner Details</Text>
          <View style={styles.ownerDetails}>
            <View style={styles.ownerItem}>
              <Ionicons name="person-outline" size={rf(20)} color="#608a6b" />
              <Text style={styles.ownerText}>{user?.name || 'N/A'}</Text>
            </View>
            <View style={styles.ownerItem}>
              <Ionicons name="call-outline" size={rf(20)} color="#608a6b" />
              <Text style={styles.ownerText}>{getSafePhone(user?.phone) || 'N/A'}</Text>
            </View>
            <View style={styles.ownerItem}>
              <Ionicons name="mail-outline" size={rf(20)} color="#608a6b" />
              <Text style={styles.ownerText}>{user?.email || 'N/A'}</Text>
            </View>
          </View>
        </View>

        {/* AI Health Analysis Button */}
        <TouchableOpacity
          style={styles.aiAnalysisButton}
          onPress={() => navigation.navigate('AIQRScanHelper', {
            animalId: animal._id,
            pashuAadhaarId: animal.pashuAadhaarId,
          })}
          activeOpacity={0.8}
        >
          <View style={styles.aiAnalysisContent}>
            <Ionicons name="sparkles" size={rf(24)} color="#FFFFFF" />
            <View style={styles.aiAnalysisTextContainer}>
              <Text style={styles.aiAnalysisTitle}>AI Health Analysis</Text>
              <Text style={styles.aiAnalysisSubtitle}>
                Get AI-powered health insights and risk assessment
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={rf(20)} color="#FFFFFF" />
          </View>
        </TouchableOpacity>

        {/* Task Section */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Daily Tasks</Text>
            {tasksByPrescription.length > 0 && (
              <Text style={styles.taskCountText}>
                {tasks.filter(t => !t.isCompleted).length} Pending
              </Text>
            )}
          </View>
          {loadingTasks ? (
            <View style={styles.loadingTreatments}>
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

        {/* Withdrawal Period Progress Section */}
        {withdrawalAlert && (
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Withdrawal Period</Text>
              <Ionicons name="time-outline" size={rf(20)} color={Theme.colors.primaryGreen} />
            </View>
            {loadingWithdrawalAlerts ? (
              <View style={styles.loadingTreatments}>
                <ActivityIndicator size="small" color={Theme.colors.primaryGreen} />
              </View>
            ) : (
              <View style={styles.withdrawalContainer}>
                {(() => {
                  const alert = withdrawalAlert;
                  const withdrawalEndDate = alert.metadata?.withdrawalEndDate;
                  if (!withdrawalEndDate) return null;
                  
                  const { progress, daysRemaining, isExpired } = 
                    calculateWithdrawalProgress(withdrawalEndDate);
                  
                  const medicineName = alert.metadata?.medicine || 'Medicine';
                  
                  return (
                    <View style={styles.withdrawalCard}>
                      <View style={styles.withdrawalHeader}>
                        <View style={styles.withdrawalInfo}>
                          <Text style={styles.withdrawalMedicineName}>{medicineName}</Text>
                          <Text style={styles.withdrawalAlertTitle}>{alert.title}</Text>
                        </View>
                        <View style={[
                          styles.withdrawalStatusBadge,
                          isExpired ? styles.withdrawalStatusExpired : 
                          daysRemaining <= 3 ? styles.withdrawalStatusUrgent :
                          styles.withdrawalStatusActive
                        ]}>
                          <Text style={[
                            styles.withdrawalStatusText,
                            isExpired && { color: '#065F46' },
                            daysRemaining <= 3 && !isExpired && { color: '#DC2626' },
                            daysRemaining > 3 && !isExpired && { color: '#1E40AF' }
                          ]}>
                            {isExpired ? 'Completed' : daysRemaining <= 1 ? 'Ending' : `${daysRemaining} days`}
                          </Text>
                        </View>
                      </View>
                      
                      {/* Progress Bar */}
                      <View style={styles.progressBarContainer}>
                        <View style={styles.progressBarTrack}>
                          <View 
                            style={[
                              styles.progressBarFill,
                              {
                                width: `${progress}%`,
                                backgroundColor: isExpired ? '#10B981' : 
                                  daysRemaining <= 3 ? '#EF4444' : 
                                  daysRemaining <= 7 ? '#F59E0B' : '#3B82F6'
                              }
                            ]}
                          />
                        </View>
                        <View style={styles.progressBarLabels}>
                          <Text style={styles.progressBarLabel}>
                            {isExpired ? 'Completed' : `${daysRemaining} days remaining`}
                          </Text>
                          <Text style={styles.progressBarDate}>
                            Until: {formatWithdrawalDate(withdrawalEndDate)}
                          </Text>
                        </View>
                      </View>
                      
                      {/* Warning Message */}
                      {!isExpired && daysRemaining > 0 && (
                        <View style={[
                          styles.withdrawalWarning,
                          daysRemaining <= 3 && styles.withdrawalWarningUrgent
                        ]}>
                          <Ionicons 
                            name={daysRemaining <= 3 ? "warning" : "information-circle"} 
                            size={rf(16)} 
                            color={daysRemaining <= 3 ? "#DC2626" : "#1E40AF"} 
                          />
                          <Text style={[
                            styles.withdrawalWarningText,
                            daysRemaining <= 3 && styles.withdrawalWarningTextUrgent
                          ]}>
                            {daysRemaining <= 3 
                              ? `⚠️ Do not sell milk/meat until ${formatWithdrawalDate(withdrawalEndDate)}`
                              : `Do not sell milk/meat until withdrawal period ends on ${formatWithdrawalDate(withdrawalEndDate)}`
                            }
                          </Text>
                        </View>
                      )}
                      
                      {isExpired && (
                        <View style={styles.withdrawalCompleted}>
                          <Ionicons name="checkmark-circle" size={rf(16)} color="#10B981" />
                          <Text style={styles.withdrawalCompletedText}>
                            ✅ Withdrawal period completed. You can now sell milk/meat safely.
                          </Text>
                        </View>
                      )}
                    </View>
                  );
                })()}
              </View>
            )}
          </View>
        )}

        {/* Prescription History Section */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Prescription History</Text>
          {loadingPrescriptions ? (
            <View style={styles.loadingTreatments}>
              <ActivityIndicator size="small" color={Theme.colors.primaryGreen} />
            </View>
          ) : prescriptions.length > 0 ? (
            <View style={styles.prescriptionsList}>
              {prescriptions.map((prescription, index) => (
                <View key={prescription._id || index} style={styles.prescriptionItem}>
                  <View style={styles.prescriptionHeader}>
                    <Text style={styles.prescriptionDate}>
                      {formatDate(prescription.createdAt)}
                    </Text>
                    <View style={[
                      styles.statusBadgeSmall,
                      prescription.status === 'DISPENSED' 
                        ? { backgroundColor: '#D4EDDA' }
                        : { backgroundColor: '#FFF3CD' }
                    ]}>
                      <Text style={[
                        styles.statusTextSmall,
                        prescription.status === 'DISPENSED'
                          ? { color: '#155724' }
                          : { color: '#856404' }
                      ]}>
                        {prescription.status || 'PENDING'}
                      </Text>
                    </View>
                  </View>
                  <View style={[styles.prescriptionContent, { borderLeftColor: index === 0 ? Theme.colors.primaryGreen : 'rgba(13, 242, 70, 0.5)' }]}>
                    <View style={styles.prescriptionRow}>
                      <Text style={styles.prescriptionLabel}>Disease:</Text>
                      <Text style={styles.prescriptionValue}>{prescription.disease || 'N/A'}</Text>
                    </View>
                    {prescription.symptoms && prescription.symptoms.length > 0 && (
                      <View style={styles.prescriptionRow}>
                        <Text style={styles.prescriptionLabel}>Symptoms:</Text>
                        <Text style={styles.prescriptionValue}>
                          {Array.isArray(prescription.symptoms) 
                            ? prescription.symptoms.join(', ') 
                            : prescription.symptoms}
                        </Text>
                      </View>
                    )}
                    {prescription.diagnosis && (
                      <View style={styles.prescriptionRow}>
                        <Text style={styles.prescriptionLabel}>Diagnosis:</Text>
                        <Text style={styles.prescriptionValue}>{prescription.diagnosis}</Text>
                      </View>
                    )}
                    {prescription.medicines && prescription.medicines.length > 0 && (
                      <View style={styles.medicinesContainer}>
                        <Text style={styles.medicinesTitle}>Medicines ({prescription.medicines.length}):</Text>
                        {prescription.medicines.map((medicine, medIndex) => (
                          <View key={medIndex} style={styles.medicineItem}>
                            <Text style={styles.medicineName}>
                              {medIndex + 1}. {medicine.name || 'N/A'}
                            </Text>
                            <View style={styles.medicineDetails}>
                              <Text style={styles.medicineDetail}>
                                {medicine.dosage || 'N/A'} • {medicine.frequency || 'N/A'} • {medicine.days || 'N/A'} days
                              </Text>
                              {medicine.quantity && (
                                <Text style={styles.medicineDetail}>
                                  Quantity: {medicine.quantity}
                                </Text>
                              )}
                            </View>
                          </View>
                        ))}
                      </View>
                    )}
                    {prescription.vetId?.name && (
                      <Text style={styles.prescriptionVet}>
                        Prescribed by: {prescription.vetId.name}
                      </Text>
                    )}
                    {prescription.notes && (
                      <View style={styles.prescriptionNotes}>
                        <Text style={styles.prescriptionNotesText}>{prescription.notes}</Text>
                      </View>
                    )}
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.noTreatments}>No prescription history available</Text>
          )}
        </View>

        {/* Additional Information Section */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Additional Information</Text>
          <Text style={styles.additionalInfo}>
            {animal.notes || animal.additionalInfo || 'No additional information available.'}
          </Text>
        </View>
      </ScrollView>

      {/* Edit Modal */}
      <Modal
        visible={showEditModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowEditModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Animal Details</Text>
              <TouchableOpacity onPress={() => setShowEditModal(false)}>
                <Ionicons name="close" size={rf(24)} color="#111813" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
              {/* Animal Image */}
              <View style={styles.editImageSection}>
                <Text style={styles.editLabel}>Animal Image</Text>
                <TouchableOpacity style={styles.imagePickerButton} onPress={handleImagePicker}>
                  {editForm.frontPhoto ? (
                    <Image source={{ uri: editForm.frontPhoto }} style={styles.editImagePreview} />
                  ) : (
                    <View style={styles.imagePlaceholder}>
                      <Ionicons name="camera" size={rf(32)} color="#608a6b" />
                      <Text style={styles.imagePlaceholderText}>Tap to select image</Text>
                    </View>
                  )}
                </TouchableOpacity>
              </View>

              {/* Weight */}
              <View style={styles.editField}>
                <Text style={styles.editLabel}>Weight (kg)</Text>
                <TextInput
                  style={styles.editInput}
                  value={editForm.weight}
                  onChangeText={(text) => setEditForm({ ...editForm, weight: text })}
                  placeholder="Enter weight"
                  keyboardType="decimal-pad"
                />
              </View>

              {/* Health Status */}
              <View style={styles.editField}>
                <Text style={styles.editLabel}>Health Status</Text>
                <View style={styles.statusButtons}>
                  <TouchableOpacity
                    style={[
                      styles.statusButton,
                      editForm.healthStatus === 'healthy' && styles.statusButtonActive,
                      { backgroundColor: editForm.healthStatus === 'healthy' ? '#D4EDDA' : '#F5F5F5' },
                    ]}
                    onPress={() => setEditForm({ ...editForm, healthStatus: 'healthy' })}
                  >
                    <Text style={[styles.statusButtonText, { color: editForm.healthStatus === 'healthy' ? '#155724' : '#666' }]}>
                      Healthy
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.statusButton,
                      editForm.healthStatus === 'warning' && styles.statusButtonActive,
                      { backgroundColor: editForm.healthStatus === 'warning' ? '#FFF3CD' : '#F5F5F5' },
                    ]}
                    onPress={() => setEditForm({ ...editForm, healthStatus: 'warning' })}
                  >
                    <Text style={[styles.statusButtonText, { color: editForm.healthStatus === 'warning' ? '#856404' : '#666' }]}>
                      Warning
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.statusButton,
                      editForm.healthStatus === 'unhealthy' && styles.statusButtonActive,
                      { backgroundColor: editForm.healthStatus === 'unhealthy' ? '#F8D7DA' : '#F5F5F5' },
                    ]}
                    onPress={() => setEditForm({ ...editForm, healthStatus: 'unhealthy' })}
                  >
                    <Text style={[styles.statusButtonText, { color: editForm.healthStatus === 'unhealthy' ? '#721C24' : '#666' }]}>
                      Danger
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Owner Information */}
              <View style={styles.editSection}>
                <Text style={styles.editSectionTitle}>Owner Information</Text>
                
                <View style={styles.editField}>
                  <Text style={styles.editLabel}>Name</Text>
                  <TextInput
                    style={styles.editInput}
                    value={editForm.ownerName}
                    onChangeText={(text) => setEditForm({ ...editForm, ownerName: text })}
                    placeholder="Enter owner name"
                  />
                </View>

                <View style={styles.editField}>
                  <Text style={styles.editLabel}>Phone</Text>
                  <TextInput
                    style={styles.editInput}
                    value={editForm.ownerPhone}
                    onChangeText={(text) => setEditForm({ ...editForm, ownerPhone: text })}
                    placeholder="Enter phone number"
                    keyboardType="phone-pad"
                  />
                </View>

                <View style={styles.editField}>
                  <Text style={styles.editLabel}>Email</Text>
                  <TextInput
                    style={styles.editInput}
                    value={editForm.ownerEmail}
                    onChangeText={(text) => setEditForm({ ...editForm, ownerEmail: text })}
                    placeholder="Enter email"
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>
              </View>

              {/* Save Button */}
              <TouchableOpacity
                style={[styles.saveButton, saving && styles.saveButtonDisabled]}
                onPress={handleSave}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveButtonText}>Save Changes</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: wp(4),
    paddingVertical: hp(1.5),
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  headerTitle: {
    fontSize: rf(18),
    fontWeight: 'bold',
    color: '#111813',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: wp(4),
    paddingBottom: hp(4),
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: hp(10),
  },
  loadingText: {
    marginTop: hp(2),
    fontSize: rf(16),
    color: '#608a6b',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: hp(10),
  },
  emptyText: {
    marginTop: hp(2),
    fontSize: rf(16),
    color: '#608a6b',
  },
  profileSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: rf(16),
    padding: wp(4),
    marginBottom: hp(2),
    position: 'relative',
  },
  editButton: {
    position: 'absolute',
    top: 0,
    right: 0,
    zIndex: 10,
    padding: wp(2),
    borderRadius: rf(20),
    backgroundColor: '#f5f8f6',
  },
  profileContent: {
    alignItems: 'center',
    gap: hp(1.5),
  },
  animalImageContainer: {
    width: wp(32),
    height: wp(32),
    borderRadius: rf(12),
    overflow: 'hidden',
    backgroundColor: '#F5F5F5',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  animalImage: {
    width: '100%',
    height: '100%',
  },
  animalImagePlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
  },
  nameContainer: {
    alignItems: 'center',
    gap: hp(0.5),
  },
  animalName: {
    fontSize: rf(24),
    fontWeight: 'bold',
    color: '#111813',
    textAlign: 'center',
  },
  animalId: {
    fontSize: rf(14),
    color: '#608a6b',
  },
  statusBadge: {
    paddingHorizontal: wp(4),
    paddingVertical: hp(0.75),
    borderRadius: rf(20),
  },
  statusText: {
    fontSize: rf(14),
    fontWeight: '600',
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: hp(1),
    gap: wp(4),
  },
  detailItem: {
    width: '47%',
    gap: hp(0.5),
  },
  detailLabel: {
    fontSize: rf(14),
    color: '#608a6b',
  },
  detailValue: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#111813',
  },
  aiAnalysisButton: {
    backgroundColor: '#9C27B0',
    borderRadius: rf(16),
    padding: wp(4),
    marginBottom: hp(2),
    shadowColor: '#9C27B0',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  aiAnalysisContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(3),
  },
  aiAnalysisTextContainer: {
    flex: 1,
  },
  aiAnalysisTitle: {
    fontSize: rf(16),
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: hp(0.3),
  },
  aiAnalysisSubtitle: {
    fontSize: rf(12),
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: rf(16),
  },
  sectionCard: {
    backgroundColor: '#f5f8f6',
    borderRadius: rf(16),
    padding: wp(4),
    marginBottom: hp(2),
    gap: hp(1.5),
  },
  sectionTitle: {
    fontSize: rf(16),
    fontWeight: 'bold',
    color: '#111813',
  },
  ownerDetails: {
    gap: hp(1),
  },
  ownerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: wp(3),
  },
  ownerText: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#111813',
  },
  treatmentsList: {
    gap: hp(2),
  },
  loadingTreatments: {
    paddingVertical: hp(2),
    alignItems: 'center',
  },
  treatmentItem: {
    gap: hp(0.5),
  },
  treatmentDate: {
    fontSize: rf(12),
    fontWeight: '600',
    color: '#608a6b',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  treatmentContent: {
    borderLeftWidth: 2,
    paddingLeft: wp(3),
    gap: hp(0.5),
  },
  treatmentRow: {
    flexDirection: 'row',
    gap: wp(2),
  },
  treatmentLabel: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#111813',
  },
  treatmentValue: {
    fontSize: rf(14),
    color: '#608a6b',
  },
  treatmentVet: {
    fontSize: rf(12),
    color: '#608a6b',
    marginTop: hp(0.5),
  },
  noTreatments: {
    fontSize: rf(14),
    color: '#608a6b',
    fontStyle: 'italic',
  },
  additionalInfo: {
    fontSize: rf(14),
    color: '#608a6b',
    lineHeight: rf(20),
    marginTop: hp(0.5),
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: hp(1.5),
  },
  // Edit Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: rf(20),
    borderTopRightRadius: rf(20),
    maxHeight: hp(90),
    paddingBottom: Platform.OS === 'ios' ? hp(2) : hp(1),
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: wp(4),
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  modalTitle: {
    fontSize: rf(20),
    fontWeight: 'bold',
    color: '#111813',
  },
  modalScroll: {
    padding: wp(4),
  },
  editImageSection: {
    marginBottom: hp(2),
  },
  imagePickerButton: {
    width: wp(40),
    height: wp(40),
    borderRadius: rf(12),
    overflow: 'hidden',
    alignSelf: 'center',
    marginTop: hp(1),
  },
  editImagePreview: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E0E0E0',
    borderStyle: 'dashed',
  },
  imagePlaceholderText: {
    marginTop: hp(0.5),
    fontSize: rf(12),
    color: '#608a6b',
  },
  editField: {
    marginBottom: hp(2),
  },
  editLabel: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#111813',
    marginBottom: hp(0.5),
  },
  editInput: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: rf(10),
    padding: wp(3),
    fontSize: rf(16),
    color: '#111813',
    backgroundColor: '#FFFFFF',
  },
  editSection: {
    marginTop: hp(1),
    marginBottom: hp(2),
  },
  editSectionTitle: {
    fontSize: rf(16),
    fontWeight: 'bold',
    color: '#111813',
    marginBottom: hp(1.5),
  },
  statusButtons: {
    flexDirection: 'row',
    gap: wp(2),
    marginTop: hp(0.5),
  },
  statusButton: {
    flex: 1,
    paddingVertical: hp(1),
    paddingHorizontal: wp(3),
    borderRadius: rf(10),
    borderWidth: 1,
    borderColor: '#E0E0E0',
    alignItems: 'center',
  },
  statusButtonActive: {
    borderWidth: 2,
  },
  statusButtonText: {
    fontSize: rf(14),
    fontWeight: '600',
  },
  saveButton: {
    backgroundColor: Theme.colors.primaryGreen,
    paddingVertical: hp(1.5),
    borderRadius: rf(12),
    alignItems: 'center',
    marginTop: hp(2),
    marginBottom: hp(2),
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: rf(16),
    fontWeight: 'bold',
  },
  // Prescription Styles
  prescriptionsList: {
    gap: hp(2),
  },
  prescriptionItem: {
    gap: hp(0.5),
  },
  prescriptionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: hp(0.5),
  },
  prescriptionDate: {
    fontSize: rf(12),
    fontWeight: '600',
    color: '#608a6b',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  statusBadgeSmall: {
    paddingHorizontal: wp(2.5),
    paddingVertical: hp(0.3),
    borderRadius: rf(12),
  },
  statusTextSmall: {
    fontSize: rf(10),
    fontWeight: '600',
  },
  prescriptionContent: {
    borderLeftWidth: 2,
    paddingLeft: wp(3),
    gap: hp(0.5),
  },
  prescriptionRow: {
    flexDirection: 'row',
    gap: wp(2),
    flexWrap: 'wrap',
  },
  prescriptionLabel: {
    fontSize: rf(14),
    fontWeight: '600',
    color: '#111813',
  },
  prescriptionValue: {
    fontSize: rf(14),
    color: '#608a6b',
    flex: 1,
  },
  medicinesContainer: {
    marginTop: hp(0.5),
    padding: wp(3),
    backgroundColor: '#FFFFFF',
    borderRadius: rf(8),
    gap: hp(1),
  },
  medicinesTitle: {
    fontSize: rf(14),
    fontWeight: '700',
    color: '#111813',
    marginBottom: hp(0.5),
  },
  medicineItem: {
    padding: wp(2),
    backgroundColor: '#F9FAFB',
    borderRadius: rf(6),
    marginBottom: hp(0.5),
  },
  medicineName: {
    fontSize: rf(14),
    fontWeight: '700',
    color: '#111813',
    marginBottom: hp(0.3),
  },
  medicineDetails: {
    gap: hp(0.2),
  },
  medicineDetail: {
    fontSize: rf(12),
    color: '#608a6b',
  },
  prescriptionVet: {
    fontSize: rf(12),
    color: '#608a6b',
    marginTop: hp(0.5),
    fontStyle: 'italic',
  },
  prescriptionNotes: {
    marginTop: hp(0.5),
    padding: wp(2),
    backgroundColor: '#F0F9FF',
    borderRadius: rf(6),
  },
  prescriptionNotesText: {
    fontSize: rf(12),
    color: '#1E40AF',
    fontStyle: 'italic',
  },
  // Task Section Styles
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: hp(1),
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
  // Withdrawal Progress Styles
  withdrawalContainer: {
    gap: hp(1.5),
  },
  withdrawalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: rf(12),
    padding: wp(4),
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: hp(1.5),
  },
  withdrawalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: hp(0.5),
  },
  withdrawalInfo: {
    flex: 1,
  },
  withdrawalMedicineName: {
    fontSize: rf(16),
    fontWeight: '700',
    color: '#111813',
    marginBottom: hp(0.3),
  },
  withdrawalAlertTitle: {
    fontSize: rf(12),
    color: '#608a6b',
    fontWeight: '500',
  },
  withdrawalStatusBadge: {
    paddingHorizontal: wp(3),
    paddingVertical: hp(0.5),
    borderRadius: rf(12),
    marginLeft: wp(2),
  },
  withdrawalStatusActive: {
    backgroundColor: '#DBEAFE',
  },
  withdrawalStatusUrgent: {
    backgroundColor: '#FEE2E2',
  },
  withdrawalStatusExpired: {
    backgroundColor: '#D1FAE5',
  },
  withdrawalStatusText: {
    fontSize: rf(11),
    fontWeight: '700',
    color: '#1E40AF',
  },
  progressBarContainer: {
    gap: hp(0.8),
  },
  progressBarTrack: {
    height: hp(1.2),
    backgroundColor: '#E5E7EB',
    borderRadius: rf(6),
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: rf(6),
    transition: 'width 0.3s ease',
  },
  progressBarLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressBarLabel: {
    fontSize: rf(12),
    fontWeight: '600',
    color: '#374151',
  },
  progressBarDate: {
    fontSize: rf(11),
    color: '#6B7280',
    fontWeight: '500',
  },
  withdrawalWarning: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#EFF6FF',
    padding: wp(3),
    borderRadius: rf(8),
    gap: wp(2),
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  withdrawalWarningUrgent: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  withdrawalWarningText: {
    flex: 1,
    fontSize: rf(12),
    color: '#1E40AF',
    lineHeight: rf(16),
  },
  withdrawalWarningTextUrgent: {
    color: '#DC2626',
    fontWeight: '600',
  },
  withdrawalCompleted: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F0FDF4',
    padding: wp(3),
    borderRadius: rf(8),
    gap: wp(2),
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  withdrawalCompletedText: {
    flex: 1,
    fontSize: rf(12),
    color: '#065F46',
    lineHeight: rf(16),
    fontWeight: '500',
  },
});
