import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Theme } from '../../constants/Theme';
import { Card } from '../../components/common/Card';
import { useNavigation } from '@react-navigation/native';
import { farmerAPI } from '../../config/api';
import { useLanguage } from '../../context/LanguageContext';
import { wp, hp, rf } from '../../utils/responsive';

export default function RewardPointsScreen() {
  const navigation = useNavigation();
  const { t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [rewardData, setRewardData] = useState(null);
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  useEffect(() => {
    loadRewardPoints();
    loadHistory();
  }, []);

  const loadRewardPoints = async () => {
    try {
      setLoading(true);
      const response = await farmerAPI.getRewardPoints();
      if (response.data.success) {
        setRewardData(response.data.data);
      }
    } catch (error) {
      console.error('Error loading reward points:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const loadHistory = async () => {
    try {
      setLoadingHistory(true);
      const response = await farmerAPI.getRewardPointsHistory(50, 0);
      if (response.data.success) {
        setHistory(response.data.data.transactions || []);
      }
    } catch (error) {
      console.error('Error loading reward points history:', error);
    } finally {
      setLoadingHistory(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadRewardPoints();
    loadHistory();
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getTransactionIcon = (type, source) => {
    if (type === 'earned') {
      return 'add-circle';
    } else if (type === 'redeemed') {
      return 'remove-circle';
    }
    return 'gift';
  };

  const getTransactionColor = (type) => {
    if (type === 'earned') {
      return '#4CAF50';
    } else if (type === 'redeemed') {
      return '#F44336';
    }
    return '#FF9800';
  };

  const getSourceLabel = (source) => {
    const labels = {
      task_completion: 'Task Completed',
      treatment_completion: 'Treatment Completed',
      prescription_completion: 'Prescription Completed',
      referral: 'Referral Bonus',
      bonus: 'Bonus Points',
      redemption: 'Points Redeemed',
      other: 'Other',
    };
    return labels[source] || 'Points';
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color={Theme.colors.primaryGreen} />
        <Text style={styles.loadingText}>{t('common.loading')}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Gradient Header */}
      <LinearGradient
        colors={['#FFB74D', '#FF9800']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={rf(24)} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Reward Points</Text>
          <View style={{ width: rf(24) }} />
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Total Points Card */}
        <Card style={styles.totalPointsCard}>
          <LinearGradient
            colors={['#FFB74D', '#FF9800']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.totalPointsGradient}
          >
            <View style={styles.totalPointsContent}>
              <View style={styles.trophyContainer}>
                <Ionicons name="trophy" size={rf(48)} color="#FFFFFF" />
              </View>
              <Text style={styles.totalPointsLabel}>Total Reward Points</Text>
              <Text style={styles.totalPointsValue}>
                {rewardData?.totalPoints || 0}
              </Text>
              <View style={styles.pointsStats}>
                <View style={styles.statItem}>
                  <Ionicons name="arrow-up-circle" size={rf(20)} color="#FFFFFF" />
                  <Text style={styles.statLabel}>Earned</Text>
                  <Text style={styles.statValue}>
                    {rewardData?.totalEarned || 0}
                  </Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statItem}>
                  <Ionicons name="arrow-down-circle" size={rf(20)} color="#FFFFFF" />
                  <Text style={styles.statLabel}>Redeemed</Text>
                  <Text style={styles.statValue}>
                    {rewardData?.totalRedeemed || 0}
                  </Text>
                </View>
              </View>
            </View>
          </LinearGradient>
        </Card>

        {/* How to Earn Points */}
        <Card style={styles.infoCard}>
          <View style={styles.sectionHeader}>
            <Ionicons name="information-circle" size={rf(22)} color={Theme.colors.primaryGreen} />
            <Text style={styles.sectionTitle}>How to Earn Points</Text>
          </View>
          <View style={styles.infoList}>
            <View style={styles.infoItem}>
              <View style={styles.infoIconContainer}>
                <Ionicons name="gift" size={rf(20)} color="#FF9800" />
              </View>
              <View style={styles.infoTextContainer}>
                <Text style={styles.infoTitle}>Account Creation</Text>
                <Text style={styles.infoDescription}>
                  Welcome bonus when you create your account
                </Text>
              </View>
              <Text style={styles.infoPoints}>+10</Text>
            </View>
            <View style={styles.infoDivider} />
            <View style={styles.infoItem}>
              <View style={styles.infoIconContainer}>
                <Ionicons name="checkmark-circle" size={rf(20)} color="#4CAF50" />
              </View>
              <View style={styles.infoTextContainer}>
                <Text style={styles.infoTitle}>Complete Tasks</Text>
                <Text style={styles.infoDescription}>
                  Complete prescription tasks to earn +5 points per task
                </Text>
              </View>
              <Text style={styles.infoPoints}>+5</Text>
            </View>
            <View style={styles.infoDivider} />
            <View style={styles.infoItem}>
              <View style={styles.infoIconContainer}>
                <Ionicons name="people" size={rf(20)} color="#9C27B0" />
              </View>
              <View style={styles.infoTextContainer}>
                <Text style={styles.infoTitle}>Refer Friends</Text>
                <Text style={styles.infoDescription}>
                  Invite other farmers to join Jeevsarthi
                </Text>
              </View>
              <Text style={styles.infoPoints}>+50</Text>
            </View>
          </View>
        </Card>

        {/* Transaction History */}
        <Card style={styles.historyCard}>
          <View style={styles.sectionHeader}>
            <Ionicons name="time-outline" size={rf(22)} color={Theme.colors.primaryGreen} />
            <Text style={styles.sectionTitle}>Transaction History</Text>
          </View>

          {loadingHistory ? (
            <View style={styles.historyLoading}>
              <ActivityIndicator size="small" color={Theme.colors.primaryGreen} />
            </View>
          ) : history.length > 0 ? (
            <View style={styles.historyList}>
              {history.map((transaction, index) => (
                <View key={transaction._id || index}>
                  <View style={styles.transactionItem}>
                    <View style={[styles.transactionIconContainer, { backgroundColor: `${getTransactionColor(transaction.type)}20` }]}>
                      <Ionicons
                        name={getTransactionIcon(transaction.type, transaction.source)}
                        size={rf(24)}
                        color={getTransactionColor(transaction.type)}
                      />
                    </View>
                    <View style={styles.transactionDetails}>
                      <Text style={styles.transactionTitle}>
                        {transaction.description || getSourceLabel(transaction.source)}
                      </Text>
                      <Text style={styles.transactionDate}>
                        {formatDate(transaction.createdAt)}
                      </Text>
                    </View>
                    <View style={styles.transactionPoints}>
                      <Text
                        style={[
                          styles.transactionPointsText,
                          { color: getTransactionColor(transaction.type) },
                        ]}
                      >
                        {transaction.type === 'earned' ? '+' : '-'}
                        {transaction.points}
                      </Text>
                    </View>
                  </View>
                  {index < history.length - 1 && <View style={styles.transactionDivider} />}
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.emptyHistory}>
              <Ionicons name="receipt-outline" size={rf(48)} color={Theme.colors.textSecondary} />
              <Text style={styles.emptyHistoryText}>No transactions yet</Text>
              <Text style={styles.emptyHistorySubtext}>
                Complete tasks to start earning reward points!
              </Text>
            </View>
          )}
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: Theme.spacing.md,
    fontSize: rf(Theme.typography.fontSize.md),
    color: Theme.colors.textSecondary,
  },
  header: {
    paddingTop: hp(6),
    paddingBottom: hp(3),
    paddingHorizontal: wp(4),
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: rf(Theme.typography.fontSize.xl),
    fontWeight: 'bold',
    color: '#FFFFFF',
    flex: 1,
    textAlign: 'center',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: wp(4),
    paddingBottom: hp(8),
    marginTop: -hp(2),
  },
  totalPointsCard: {
    padding: 0,
    marginBottom: Theme.spacing.lg,
    borderRadius: rf(24),
    overflow: 'hidden',
    backgroundColor: 'transparent',
    ...Theme.shadows.lg,
  },
  totalPointsGradient: {
    padding: wp(6),
    borderRadius: rf(24),
  },
  totalPointsContent: {
    alignItems: 'center',
  },
  trophyContainer: {
    width: wp(20),
    height: wp(20),
    borderRadius: wp(10),
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: hp(1.5),
  },
  totalPointsLabel: {
    fontSize: rf(14),
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '500',
    marginBottom: hp(0.5),
  },
  totalPointsValue: {
    fontSize: rf(48),
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: hp(2),
    letterSpacing: -1,
  },
  pointsStats: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-around',
    marginTop: hp(1),
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statDivider: {
    width: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  statLabel: {
    fontSize: rf(12),
    color: 'rgba(255, 255, 255, 0.9)',
    marginTop: hp(0.5),
    fontWeight: '500',
  },
  statValue: {
    fontSize: rf(18),
    fontWeight: '700',
    color: '#FFFFFF',
    marginTop: hp(0.3),
  },
  infoCard: {
    padding: Theme.spacing.lg,
    marginBottom: Theme.spacing.lg,
    borderRadius: rf(24),
    borderWidth: 0,
    backgroundColor: '#FFFFFF',
    ...Theme.shadows.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Theme.spacing.lg,
    gap: Theme.spacing.sm,
  },
  sectionTitle: {
    fontSize: rf(Theme.typography.fontSize.lg),
    fontWeight: 'bold',
    color: Theme.colors.textPrimary,
  },
  infoList: {
    gap: 0,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Theme.spacing.md,
  },
  infoIconContainer: {
    width: wp(12),
    height: wp(12),
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Theme.spacing.md,
  },
  infoTextContainer: {
    flex: 1,
  },
  infoTitle: {
    fontSize: rf(Theme.typography.fontSize.md),
    fontWeight: '600',
    color: Theme.colors.textPrimary,
    marginBottom: hp(0.3),
  },
  infoDescription: {
    fontSize: rf(Theme.typography.fontSize.sm),
    color: Theme.colors.textSecondary,
  },
  infoPoints: {
    fontSize: rf(Theme.typography.fontSize.lg),
    fontWeight: '700',
    color: Theme.colors.primaryGreen,
    marginLeft: Theme.spacing.sm,
  },
  infoDivider: {
    height: 1,
    backgroundColor: Theme.colors.border,
    marginLeft: wp(18),
  },
  historyCard: {
    padding: Theme.spacing.lg,
    marginBottom: Theme.spacing.lg,
    borderRadius: rf(24),
    borderWidth: 0,
    backgroundColor: '#FFFFFF',
    ...Theme.shadows.md,
  },
  historyLoading: {
    padding: Theme.spacing.xl,
    alignItems: 'center',
  },
  historyList: {
    gap: 0,
  },
  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Theme.spacing.md,
  },
  transactionIconContainer: {
    width: wp(14),
    height: wp(14),
    borderRadius: rf(12),
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Theme.spacing.md,
  },
  transactionDetails: {
    flex: 1,
  },
  transactionTitle: {
    fontSize: rf(Theme.typography.fontSize.md),
    fontWeight: '600',
    color: Theme.colors.textPrimary,
    marginBottom: hp(0.3),
  },
  transactionDate: {
    fontSize: rf(Theme.typography.fontSize.xs),
    color: Theme.colors.textSecondary,
  },
  transactionPoints: {
    marginLeft: Theme.spacing.sm,
  },
  transactionPointsText: {
    fontSize: rf(Theme.typography.fontSize.lg),
    fontWeight: '700',
  },
  transactionDivider: {
    height: 1,
    backgroundColor: Theme.colors.border,
    marginLeft: wp(18),
  },
  emptyHistory: {
    padding: Theme.spacing.xl,
    alignItems: 'center',
    gap: hp(1),
  },
  emptyHistoryText: {
    fontSize: rf(Theme.typography.fontSize.lg),
    fontWeight: '600',
    color: Theme.colors.textPrimary,
  },
  emptyHistorySubtext: {
    fontSize: rf(Theme.typography.fontSize.sm),
    color: Theme.colors.textSecondary,
    textAlign: 'center',
  },
});

