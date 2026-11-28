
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
import { logoutUser } from '../services/auth';

import {
  getUserProfile,
  getProposals,
} from '../services/api';

import type { Proposal } from '../services/api';

export default function ProfileScreen() {
  const router = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('student');
  const [proposals, setProposals] = useState<Proposal[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Load the signed-in user's profile and proposals.
  const loadProfile = useCallback(async () => {
    const user = auth.currentUser;

    if (!user) {
      router.replace('/');
      return;
    }

    try {
      const token = await user.getIdToken();

      const [profile, allProposals] = await Promise.all([
        getUserProfile(token),
        getProposals(),
      ]);

      setName(profile.name || 'User');
      setEmail(profile.email || user.email || '');
      setRole(profile.role || 'student');

      // Only display proposals submitted by this user.
      setProposals(
        allProposals.filter(
          (proposal) => proposal.creator_id === user.uid
        )
      );
    } catch (error: any) {
      Alert.alert(
        'Profile Error',
        error.message || 'Unable to load your profile.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [router]);

  // Check authentication and load the profile.
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user) {
        router.replace('/');
      } else {
        loadProfile();
      }
    });

    return unsubscribe;
  }, [loadProfile, router]);

  // Refresh profile information.
  const refreshProfile = async () => {
    setRefreshing(true);
    await loadProfile();
  };

  // Sign out of VoiceBridge.
  const handleLogout = async () => {
    try {
      await logoutUser();
      router.replace('/');
    } catch (error: any) {
      Alert.alert(
        'Logout Error',
        error.message || 'Unable to sign out.'
      );
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#700000" />
        <Text style={styles.loadingText}>
          Loading your profile...
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refreshProfile}
            tintColor="#700000"
          />
        }
      >
        {/* Page header */}
        <View style={styles.header}>
          <Text style={styles.brand}>VoiceBridge</Text>

          <Pressable
            style={styles.backButton}
            onPress={() => router.replace('/dashboard')}
          >
            <Text style={styles.backButtonText}>
              Back to Dashboard
            </Text>
          </Pressable>
        </View>

        {/* Profile information */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {name.charAt(0).toUpperCase() || 'U'}
            </Text>
          </View>

          <Text style={styles.profileName}>{name}</Text>

          <Text style={styles.profileEmail}>{email}</Text>

          <View style={styles.roleBadge}>
            <Text style={styles.roleText}>
              {role.toUpperCase()}
            </Text>
          </View>
        </View>

        {/* Proposal statistics */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            My Activity
          </Text>

          <View style={styles.statCard}>
            <Text style={styles.statNumber}>
              {proposals.length}
            </Text>

            <Text style={styles.statLabel}>
              Proposals Submitted
            </Text>
          </View>
        </View>

        {/* User's submitted proposals */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            My Proposals
          </Text>

          {proposals.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>
                No proposals submitted
              </Text>

              <Text style={styles.emptyDescription}>
                Your submitted campus proposals will appear here.
              </Text>

              <Pressable
                style={styles.createButton}
                onPress={() => router.replace('/dashboard')}
              >
                <Text style={styles.buttonText}>
                  Submit a Proposal
                </Text>
              </Pressable>
            </View>
          ) : (
            proposals.map((proposal) => (
              <Pressable
                key={proposal._id}
                style={styles.proposalCard}
                onPress={() =>
                  router.push(`/proposal/${proposal._id}`)
                }
              >
                <View style={styles.proposalHeader}>
                  <Text style={styles.category}>
                    {proposal.category}
                  </Text>

                  <Text style={styles.status}>
                    {proposal.status.toUpperCase()}
                  </Text>
                </View>

                <Text style={styles.proposalTitle}>
                  {proposal.title}
                </Text>

                <Text style={styles.proposalDescription}>
                  {proposal.description}
                </Text>

                <Text style={styles.proposalDate}>
                  Submitted: {proposal.created_at.slice(0, 10)}
                </Text>

                <Text style={styles.viewDetails}>
                  View Proposal and Comments →
                </Text>
              </Pressable>
            ))
          )}
        </View>

        {/* Sign out */}
        <Pressable
          style={styles.logoutButton}
          onPress={handleLogout}
        >
          <Text style={styles.logoutText}>
            Sign Out
          </Text>
        </Pressable>

        <Text style={styles.footer}>
          VoiceBridge | Connecting Students and Administration
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5EBD8',
  },

  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5EBD8',
  },

  loadingText: {
    marginTop: 12,
    color: '#700000',
  },

  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },

  header: {
    marginBottom: 22,
  },

  brand: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#700000',
    marginBottom: 12,
  },

  backButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#700000',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 9,
  },

  backButtonText: {
    color: '#700000',
    fontWeight: '600',
  },

  profileCard: {
    backgroundColor: '#700000',
    borderRadius: 17,
    padding: 25,
    alignItems: 'center',
    marginBottom: 24,
  },

  avatar: {
    width: 75,
    height: 75,
    borderRadius: 40,
    backgroundColor: '#F5EBD8',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },

  avatarText: {
    fontSize: 34,
    fontWeight: 'bold',
    color: '#700000',
  },

  profileName: {
    fontSize: 23,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
  },

  profileEmail: {
    color: '#F5EBD8',
    marginTop: 7,
  },

  roleBadge: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 15,
    paddingVertical: 7,
    borderRadius: 20,
    marginTop: 15,
  },

  roleText: {
    color: '#700000',
    fontWeight: 'bold',
    fontSize: 11,
  },

  section: {
    marginBottom: 24,
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#700000',
    marginBottom: 13,
  },

  statCard: {
    backgroundColor: '#FFFFFF',
    padding: 22,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#E5D8C4',
    alignItems: 'center',
  },

  statNumber: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#700000',
  },

  statLabel: {
    color: '#6D5A50',
    marginTop: 5,
  },

  emptyCard: {
    backgroundColor: '#FFFFFF',
    padding: 22,
    borderRadius: 13,
    alignItems: 'center',
  },

  emptyTitle: {
    color: '#700000',
    fontWeight: 'bold',
    fontSize: 17,
  },

  emptyDescription: {
    color: '#6D5A50',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },

  createButton: {
    backgroundColor: '#700000',
    padding: 13,
    borderRadius: 9,
    marginTop: 17,
  },

  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },

  proposalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 13,
    padding: 17,
    marginBottom: 13,
    borderWidth: 1,
    borderColor: '#E5D8C4',
  },

  proposalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  category: {
    color: '#700000',
    backgroundColor: '#F5EBD8',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    fontSize: 11,
    fontWeight: '600',
  },

  status: {
    color: '#700000',
    fontSize: 10,
    fontWeight: 'bold',
  },

  proposalTitle: {
    color: '#700000',
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 13,
  },

  proposalDescription: {
    color: '#6D5A50',
    lineHeight: 21,
    marginTop: 7,
  },

  proposalDate: {
    color: '#8A7568',
    fontSize: 11,
    marginTop: 11,
  },

  viewDetails: {
    color: '#700000',
    fontWeight: '600',
    marginTop: 14,
  },

  logoutButton: {
    backgroundColor: '#4A0000',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 5,
  },

  logoutText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },

  footer: {
    textAlign: 'center',
    color: '#8A7568',
    fontSize: 11,
    marginTop: 25,
  },
});
