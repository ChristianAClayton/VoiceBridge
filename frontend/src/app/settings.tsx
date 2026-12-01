
import { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  Switch,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';

import { auth } from '../config/firebase';

import {
  getUserProfile,
  updateUserProfile,
  getNotificationPreferences,
  updateNotificationPreferences,
  NotificationPreferences,
} from '../services/api';

// VoiceBridge Settings Screen.
export default function SettingsScreen() {
  const router = useRouter();

  // Account information.
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);

  // Notification preferences.
  const [statusUpdates, setStatusUpdates] = useState(true);
  const [newComments, setNewComments] = useState(true);

  // Screen loading and saving states.
  const [loading, setLoading] = useState(true);
  const [savingAccount, setSavingAccount] = useState(false);
  const [savingNotifications, setSavingNotifications] = useState(false);

  // Load account information and notification preferences.
  useEffect(() => {
    loadSettings();
  }, []);

  async function loadSettings() {
    try {
      setLoading(true);

      const currentUser = auth.currentUser;

      if (!currentUser) {
        Alert.alert('Session Expired', 'Please sign in again.');
        router.replace('/');
        return;
      }

      const idToken = await currentUser.getIdToken();

      const [profile, preferences] = await Promise.all([
        getUserProfile(idToken),
        getNotificationPreferences(idToken),
      ]);

      setName(profile.name || '');
      setEmail(profile.email || currentUser.email || '');
      setIsAnonymous(profile.is_anonymous ?? false);

      setStatusUpdates(preferences.status_updates);
      setNewComments(preferences.new_comments);
    } catch (error: any) {
      Alert.alert(
        'Error',
        error.message || 'Unable to load your settings.'
      );
    } finally {
      setLoading(false);
    }
  }

  // Save the updated account name and anonymous preference.
  async function handleSaveAccount() {
    const cleanedName = name.trim();

    if (!cleanedName) {
      Alert.alert('Missing Name', 'Please enter your name.');
      return;
    }

    try {
      setSavingAccount(true);

      const currentUser = auth.currentUser;

      if (!currentUser) {
        throw new Error('You must be signed in to update your account.');
      }

      const idToken = await currentUser.getIdToken();

      await updateUserProfile(
        cleanedName,
        isAnonymous,
        idToken
      );

      setName(cleanedName);

      Alert.alert(
        'Success',
        isAnonymous
          ? 'Your account has been updated. Your name will appear as Anonymous on proposals and comments.'
          : 'Your account information has been updated. Your name will appear on proposals and comments.'
      );
    } catch (error: any) {
      Alert.alert(
        'Update Failed',
        error.message || 'Unable to update your account.'
      );
    } finally {
      setSavingAccount(false);
    }
  }

  // Save notification preferences.
  async function handleSaveNotifications() {
    try {
      setSavingNotifications(true);

      const currentUser = auth.currentUser;

      if (!currentUser) {
        throw new Error('You must be signed in to update settings.');
      }

      const idToken = await currentUser.getIdToken();

      const preferences: NotificationPreferences = {
        status_updates: statusUpdates,
        new_comments: newComments,
      };

      await updateNotificationPreferences(preferences, idToken);

      Alert.alert(
        'Success',
        'Your notification preferences have been saved.'
      );
    } catch (error: any) {
      Alert.alert(
        'Update Failed',
        error.message || 'Unable to save notification preferences.'
      );
    } finally {
      setSavingNotifications(false);
    }
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#700000" />
        <Text style={styles.loadingText}>Loading settings...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Page Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Text style={styles.backButtonText}>‹</Text>
          </TouchableOpacity>

          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>Settings</Text>
            <Text style={styles.headerSubtitle}>
              Manage your VoiceBridge account
            </Text>
          </View>
        </View>

        {/* Account Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account Information</Text>

          <Text style={styles.fieldLabel}>Full Name</Text>

          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Enter your name"
            placeholderTextColor="#8A7568"
            maxLength={100}
          />

          <Text style={styles.fieldLabel}>Email Address</Text>

          <TextInput
            style={[styles.input, styles.disabledInput]}
            value={email}
            editable={false}
            placeholder="Email address"
            placeholderTextColor="#8A7568"
          />

          <Text style={styles.helperText}>
            Your email is managed through your Firebase login account.
          </Text>

          {/* Anonymous Posting */}
          <View style={styles.preferenceDivider} />

          <View style={styles.preferenceRow}>
            <View style={styles.preferenceTextContainer}>
              <Text style={styles.preferenceTitle}>
                Anonymous Posting
              </Text>

              <Text style={styles.preferenceDescription}>
                Hide your name on proposals and comments. Your account
                will still be used to manage your activity.
              </Text>
            </View>

            <Switch
              value={isAnonymous}
              onValueChange={setIsAnonymous}
              trackColor={{
                false: '#D8CBB9',
                true: '#A64B4B',
              }}
              thumbColor={isAnonymous ? '#700000' : '#F5EBD8'}
            />
          </View>

          <Text style={styles.helperText}>
            {isAnonymous
              ? 'Your proposals and comments will display Anonymous.'
              : 'Your proposals and comments will display your account name.'}
          </Text>

          <TouchableOpacity
            style={[
              styles.saveButton,
              savingAccount && styles.disabledButton,
            ]}
            onPress={handleSaveAccount}
            disabled={savingAccount}
          >
            {savingAccount ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.saveButtonText}>
                Save Account Changes
              </Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Notification Preferences */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Notification Preferences
          </Text>

          <Text style={styles.sectionDescription}>
            Choose which notifications you want to receive.
          </Text>

          {/* Proposal Status Updates */}
          <View style={styles.preferenceRow}>
            <View style={styles.preferenceTextContainer}>
              <Text style={styles.preferenceTitle}>
                Proposal Status Updates
              </Text>

              <Text style={styles.preferenceDescription}>
                Receive notifications when an administrator changes
                the status of your proposal.
              </Text>
            </View>

            <Switch
              value={statusUpdates}
              onValueChange={setStatusUpdates}
              trackColor={{
                false: '#D8CBB9',
                true: '#A64B4B',
              }}
              thumbColor={statusUpdates ? '#700000' : '#F5EBD8'}
            />
          </View>

          <View style={styles.preferenceDivider} />

          {/* New Comments */}
          <View style={styles.preferenceRow}>
            <View style={styles.preferenceTextContainer}>
              <Text style={styles.preferenceTitle}>
                New Proposal Comments
              </Text>

              <Text style={styles.preferenceDescription}>
                Receive notifications when someone comments on
                one of your proposals.
              </Text>
            </View>

            <Switch
              value={newComments}
              onValueChange={setNewComments}
              trackColor={{
                false: '#D8CBB9',
                true: '#A64B4B',
              }}
              thumbColor={newComments ? '#700000' : '#F5EBD8'}
            />
          </View>

          <TouchableOpacity
            style={[
              styles.saveButton,
              savingNotifications && styles.disabledButton,
            ]}
            onPress={handleSaveNotifications}
            disabled={savingNotifications}
          >
            {savingNotifications ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.saveButtonText}>
                Save Notification Preferences
              </Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Application Information */}
        <View style={styles.footer}>
          <Text style={styles.footerTitle}>VoiceBridge</Text>
          <Text style={styles.footerText}>
            Connecting Students and Administration
          </Text>
          <Text style={styles.footerVersion}>Version 1.0.0</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// Screen styling.
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5EBD8',
  },

  loadingContainer: {
    flex: 1,
    backgroundColor: '#F5EBD8',
    justifyContent: 'center',
    alignItems: 'center',
  },

  loadingText: {
    color: '#700000',
    marginTop: 12,
    fontSize: 15,
    fontWeight: '600',
  },

  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 28,
    marginTop: 10,
  },

  backButton: {
    width: 43,
    height: 43,
    backgroundColor: '#700000',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },

  backButtonText: {
    color: '#FFFFFF',
    fontSize: 32,
    lineHeight: 36,
    fontWeight: 'bold',
    marginTop: -3,
  },

  headerTextContainer: {
    flex: 1,
  },

  headerTitle: {
    color: '#700000',
    fontSize: 27,
    fontWeight: 'bold',
  },

  headerSubtitle: {
    color: '#6D5A50',
    fontSize: 14,
    marginTop: 3,
  },

  section: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E5D8C4',
  },

  sectionTitle: {
    color: '#700000',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 18,
  },

  sectionDescription: {
    color: '#6D5A50',
    fontSize: 14,
    lineHeight: 21,
    marginTop: -10,
    marginBottom: 15,
  },

  fieldLabel: {
    color: '#4A0000',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 12,
  },

  input: {
    backgroundColor: '#FDFBF7',
    borderWidth: 1,
    borderColor: '#D8CBB9',
    borderRadius: 9,
    paddingHorizontal: 13,
    paddingVertical: 13,
    color: '#4A0000',
    fontSize: 15,
  },

  disabledInput: {
    backgroundColor: '#F1EDE6',
    color: '#8A7568',
  },

  helperText: {
    color: '#8A7568',
    fontSize: 12,
    marginTop: 7,
    lineHeight: 18,
  },

  saveButton: {
    backgroundColor: '#700000',
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 22,
  },

  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: 'bold',
  },

  disabledButton: {
    opacity: 0.6,
  },

  preferenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
    gap: 12,
  },

  preferenceTextContainer: {
    flex: 1,
  },

  preferenceTitle: {
    color: '#4A0000',
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 5,
  },

  preferenceDescription: {
    color: '#6D5A50',
    fontSize: 13,
    lineHeight: 19,
  },

  preferenceDivider: {
    height: 1,
    backgroundColor: '#E5D8C4',
  },

  footer: {
    alignItems: 'center',
    marginTop: 5,
    paddingVertical: 20,
  },

  footerTitle: {
    color: '#700000',
    fontSize: 18,
    fontWeight: 'bold',
  },

  footerText: {
    color: '#6D5A50',
    fontSize: 13,
    marginTop: 5,
  },

  footerVersion: {
    color: '#8A7568',
    fontSize: 11,
    marginTop: 8,
  },
});
