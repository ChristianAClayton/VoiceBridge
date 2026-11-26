
import { useEffect, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';

import { auth } from '../config/firebase';
import {
  getUserProfile,
  getAllUsers,
  updateUserRole,
  type User,
} from '../services/api';

export default function AdminUsersScreen() {
  const router = useRouter();

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingUid, setUpdatingUid] = useState<string | null>(null);

  // Change a registered user's role.
  const handleRoleChange = async (
    targetUser: User,
    newRole: 'student' | 'admin'
  ) => {
    const action = newRole === 'admin' ? 'promote' : 'demote';

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${targetUser.name || targetUser.email}?`
    );

    if (!confirmed) {
      return;
    }

    const currentUser = auth.currentUser;

    if (!currentUser) {
      router.replace('/');
      return;
    }

    try {
      setUpdatingUid(targetUser.uid);

      const token = await currentUser.getIdToken();

      await updateUserRole(targetUser.uid, newRole, token);

      const response = await getAllUsers(token);
      setUsers(response.users || []);

      window.alert('User role updated successfully.');
    } catch (err: any) {
      window.alert(err.message || 'Unable to update user role.');
    } finally {
      setUpdatingUid(null);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.replace('/');
        return;
      }

      try {
        setLoading(true);
        setError('');

        const token = await user.getIdToken();

        // Verify the current user's role.
        const profile = await getUserProfile(token);

        if (profile.role !== 'admin') {
          router.replace('/dashboard');
          return;
        }

        // Retrieve all registered users.
        const response = await getAllUsers(token);

        setUsers(response.users || []);
      } catch (err: any) {
        setError(err.message || 'Unable to load users.');
      } finally {
        setLoading(false);
      }
    });

    return unsubscribe;
  }, [router]);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable
          style={styles.backButton}
          onPress={() => router.replace('/dashboard')}
        >
          <Text style={styles.backButtonText}>
            Back to Dashboard
          </Text>
        </Pressable>

        <Text style={styles.title}>User Management</Text>

        <Text style={styles.subtitle}>
          View and manage registered VoiceBridge users.
        </Text>

        {loading ? (
          <ActivityIndicator size="large" color="#2563EB" />
        ) : error ? (
          <Text style={styles.error}>{error}</Text>
        ) : (
          <>
            <Text style={styles.count}>
              Registered Users: {users.length}
            </Text>

            {users.map((item) => (
              <View key={item.uid} style={styles.userCard}>
                <Text style={styles.userName}>
                  {item.name || 'Unnamed User'}
                </Text>

                <Text style={styles.userEmail}>
                  {item.email}
                </Text>

                <Text style={styles.role}>
                  Role: {item.role}
                </Text>

                {/* Promote or demote other users. */}
                {auth.currentUser?.uid !== item.uid && (
                  <Pressable
                    style={[
                      styles.roleButton,
                      updatingUid === item.uid && styles.disabledButton,
                    ]}
                    disabled={updatingUid === item.uid}
                    onPress={() =>
                      handleRoleChange(
                        item,
                        item.role === 'student' ? 'admin' : 'student'
                      )
                    }
                  >
                    <Text style={styles.roleButtonText}>
                      {updatingUid === item.uid
                        ? 'Updating...'
                        : item.role === 'student'
                          ? 'Promote to Administrator'
                          : 'Demote to Student'}
                    </Text>
                  </Pressable>
                )}
              </View>
            ))}

            {users.length === 0 && (
              <Text style={styles.empty}>
                No registered users found.
              </Text>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  content: {
    padding: 20,
  },
  backButton: {
    backgroundColor: '#374151',
    padding: 12,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginBottom: 20,
  },
  backButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#111827',
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 20,
  },
  count: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  userCard: {
    backgroundColor: '#FFFFFF',
    padding: 18,
    borderRadius: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  userName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 5,
  },
  userEmail: {
    fontSize: 14,
    color: '#4B5563',
    marginBottom: 8,
  },
  role: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2563EB',
  },
  roleButton: {
    backgroundColor: '#142B50',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 14,
  },
  roleButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  disabledButton: {
    opacity: 0.6,
  },
  error: {
    color: '#DC2626',
    fontSize: 16,
  },
  empty: {
    fontSize: 15,
    color: '#6B7280',
  },
});

