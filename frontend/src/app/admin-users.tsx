
import { useEffect, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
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
    const userName = targetUser.name || targetUser.email;

    const confirmed = await new Promise<boolean>((resolve) => {
      if (Platform.OS === 'web') {
        resolve(
          window.confirm(
            `Are you sure you want to ${action} ${userName}?`
          )
        );
      } else {
        Alert.alert(
          'Confirm Role Change',
          `Are you sure you want to ${action} ${userName}?`,
          [
            {
              text: 'Cancel',
              style: 'cancel',
              onPress: () => resolve(false),
            },
            {
              text: 'Confirm',
              onPress: () => resolve(true),
            },
          ]
        );
      }
    });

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

      if (Platform.OS === 'web') {
        window.alert('User role updated successfully.');
      } else {
        Alert.alert('Success', 'User role updated successfully.');
      }
    } catch (err: any) {
      if (Platform.OS === 'web') {
        window.alert(err.message || 'Unable to update user role.');
      } else {
        Alert.alert(
          'Error',
          err.message || 'Unable to update user role.'
        );
      }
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
          <ActivityIndicator
            size="large"
            color="#700000"
            style={styles.loader}
          />
        ) : error ? (
          <Text style={styles.error}>{error}</Text>
        ) : (
          <>
            <View style={styles.countCard}>
              <Text style={styles.countNumber}>
                {users.length}
              </Text>
              <Text style={styles.countLabel}>
                Registered Users
              </Text>
            </View>

            {users.map((item) => (
              <View key={item.uid} style={styles.userCard}>
                <Text style={styles.userName}>
                  {item.name || 'Unnamed User'}
                </Text>

                <Text style={styles.userEmail}>
                  {item.email}
                </Text>

                <View style={styles.roleContainer}>
                  <Text style={styles.roleLabel}>Role:</Text>
                  <Text style={styles.role}>
                    {item.role === 'admin'
                      ? 'Administrator'
                      : 'Student'}
                  </Text>
                </View>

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

                {auth.currentUser?.uid === item.uid && (
                  <Text style={styles.currentUserLabel}>
                    Your Account
                  </Text>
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

// VoiceBridge dark red, white, and cream styling.
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5EBD8',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  backButton: {
    backgroundColor: '#4A0000',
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
    color: '#700000',
  },
  subtitle: {
    fontSize: 16,
    color: '#6D5A50',
    marginBottom: 20,
  },
  countCard: {
    backgroundColor: '#700000',
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
  },
  countNumber: {
    fontSize: 30,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  countLabel: {
    fontSize: 14,
    color: '#FFFFFF',
    marginTop: 4,
  },
  userCard: {
    backgroundColor: '#FFFFFF',
    padding: 18,
    borderRadius: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E8D9C2',
  },
  userName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#4A0000',
    marginBottom: 5,
  },
  userEmail: {
    fontSize: 14,
    color: '#6D5A50',
    marginBottom: 12,
  },
  roleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  roleLabel: {
    fontSize: 14,
    color: '#6D5A50',
  },
  role: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#700000',
  },
  roleButton: {
    backgroundColor: '#700000',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 14,
  },
  roleButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  currentUserLabel: {
    color: '#6D5A50',
    fontSize: 12,
    fontWeight: 'bold',
    marginTop: 14,
  },
  disabledButton: {
    opacity: 0.6,
  },
  loader: {
    marginTop: 30,
  },
  error: {
    color: '#A00000',
    fontSize: 16,
  },
  empty: {
    fontSize: 15,
    color: '#6D5A50',
  },
});

