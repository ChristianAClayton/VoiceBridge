
import { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';

import { auth } from '../config/firebase';
import {
  getNotifications,
  markNotificationAsRead,
  Notification as AppNotification,
} from '../services/api';

export default function NotificationsScreen() {
  const router = useRouter();

  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [markingId, setMarkingId] = useState<string | null>(null);

  // Loads notifications for the currently signed-in user.
  const loadNotifications = useCallback(async () => {
    try {
      const user = auth.currentUser;

      if (!user) {
        setNotifications([]);
        return;
      }

      const token = await user.getIdToken();
      const response = await getNotifications(token);

      setNotifications(response.notifications || []);
    } catch (error) {
      console.error('Error loading notifications:', error);
      Alert.alert(
        'Error',
        'Unable to load notifications. Please try again.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Checks authentication and loads notifications.
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        loadNotifications();
      } else {
        setNotifications([]);
        setLoading(false);
        router.replace('/');
      }
    });

    return unsubscribe;
  }, [loadNotifications, router]);

  // Refreshes the notification list.
  const handleRefresh = () => {
    setRefreshing(true);
    loadNotifications();
  };

  // Marks one notification as read.
  const handleMarkAsRead = async (notificationId: string) => {
    try {
      const user = auth.currentUser;

      if (!user) {
        Alert.alert('Session Expired', 'Please log in again.');
        return;
      }

      setMarkingId(notificationId);

      const token = await user.getIdToken();

      await markNotificationAsRead(notificationId, token);

      setNotifications((previousNotifications) =>
        previousNotifications.map((notification) =>
          notification._id === notificationId
            ? { ...notification, is_read: true }
            : notification
        )
      );
    } catch (error) {
      console.error('Error marking notification as read:', error);
      Alert.alert(
        'Error',
        'Unable to mark this notification as read.'
      );
    } finally {
      setMarkingId(null);
    }
  };

  // Returns a readable date and time.
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) {
      return 'Date unavailable';
    }

    return date.toLocaleString();
  };

  const unreadCount = notifications.filter(
    (notification) => !notification.is_read
  ).length;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#700000"
            colors={['#700000']}
          />
        }
      >
        <View style={styles.header}>
          <Text style={styles.heading}>Notifications</Text>
          <Text style={styles.subtitle}>
            Stay updated on your proposals and activity.
          </Text>
        </View>

        <View style={styles.summaryCard}>
          <Text style={styles.summaryNumber}>{unreadCount}</Text>
          <Text style={styles.summaryLabel}>Unread Notifications</Text>
        </View>

        {loading ? (
          <ActivityIndicator
            size="large"
            color="#700000"
            style={styles.loader}
          />
        ) : notifications.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>
              No Notifications Yet
            </Text>
            <Text style={styles.emptyMessage}>
              When you receive updates about proposals or comments,
              they will appear here.
            </Text>
          </View>
        ) : (
          <View style={styles.notificationList}>
            {notifications.map((notification) => (
              <View
                key={notification._id}
                style={[
                  styles.notificationCard,
                  !notification.is_read && styles.unreadCard,
                ]}
              >
                <View style={styles.notificationHeader}>
                  <Text style={styles.notificationTitle}>
                    {notification.title}
                  </Text>

                  {!notification.is_read && (
                    <View style={styles.unreadBadge}>
                      <Text style={styles.unreadBadgeText}>
                        NEW
                      </Text>
                    </View>
                  )}
                </View>

                <Text style={styles.notificationMessage}>
                  {notification.message}
                </Text>

                <Text style={styles.dateText}>
                  {formatDate(notification.created_at)}
                </Text>

                {!notification.is_read && (
                  <Pressable
                    style={[
                      styles.markReadButton,
                      markingId === notification._id &&
                        styles.disabledButton,
                    ]}
                    onPress={() =>
                      handleMarkAsRead(notification._id)
                    }
                    disabled={markingId === notification._id}
                  >
                    <Text style={styles.markReadButtonText}>
                      {markingId === notification._id
                        ? 'Updating...'
                        : 'Mark as Read'}
                    </Text>
                  </Pressable>
                )}

                {notification.is_read && (
                  <Text style={styles.readText}>
                    <Text style={styles.checkmark}>✓</Text> Read
                  </Text>
                )}
              </View>
            ))}
          </View>
        )}

        <Pressable
          style={styles.backButton}
          onPress={() => router.replace('/dashboard')}
        >
          <Text style={styles.backButtonText}>
            Back to Dashboard
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

// VoiceBridge dark red, white, and cream styling.
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5EBD8',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 20,
  },
  heading: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#700000',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: '#6D5A50',
  },
  summaryCard: {
    backgroundColor: '#700000',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 22,
  },
  summaryNumber: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: 'bold',
  },
  summaryLabel: {
    color: '#FFFFFF',
    fontSize: 14,
    marginTop: 4,
  },
  loader: {
    marginTop: 40,
  },
  emptyContainer: {
    backgroundColor: '#FFFFFF',
    padding: 25,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E8D9C2',
    alignItems: 'center',
    marginTop: 10,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#700000',
    marginBottom: 8,
  },
  emptyMessage: {
    fontSize: 14,
    color: '#6D5A50',
    textAlign: 'center',
    lineHeight: 21,
  },
  notificationList: {
    gap: 14,
  },
  notificationCard: {
    backgroundColor: '#FFFFFF',
    padding: 18,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E8D9C2',
  },
  unreadCard: {
    borderLeftWidth: 5,
    borderLeftColor: '#700000',
  },
  notificationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    gap: 10,
  },
  notificationTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: 'bold',
    color: '#4A0000',
  },
  unreadBadge: {
    backgroundColor: '#F5EBD8',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
  },
  unreadBadgeText: {
    color: '#700000',
    fontSize: 10,
    fontWeight: 'bold',
  },
  notificationMessage: {
    fontSize: 14,
    color: '#6D5A50',
    lineHeight: 21,
    marginBottom: 12,
  },
  dateText: {
    fontSize: 12,
    color: '#8A7568',
    marginBottom: 12,
  },
  markReadButton: {
    backgroundColor: '#700000',
    padding: 11,
    borderRadius: 8,
    alignItems: 'center',
  },
  disabledButton: {
    opacity: 0.6,
  },
  markReadButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 13,
  },
  readText: {
    color: '#6D5A50',
    fontSize: 13,
    fontWeight: '600',
  },
  checkmark: {
    color: '#700000',
    fontWeight: 'bold',
  },
  backButton: {
    backgroundColor: '#4A0000',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 25,
  },
  backButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 14,
  },
});
