
import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';

import { loginUser, registerUser } from '../services/auth';
import { registerProfile, getUserProfile } from '../services/api';
import { useRouter } from 'expo-router';

export default function HomeScreen() {
  const router = useRouter();
  const [isRegistering, setIsRegistering] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Handle Firebase registration and login.
  const handleSubmit = async () => {
    if (!email.trim() || !password.trim()) {
      alert('Please enter your email and password.');
      return;
    }

    if (isRegistering && !name.trim()) {
      alert('Please enter your full name.');
      return;
    }

    setIsLoading(true);

    try {
      if (isRegistering) {
        // Create the user's Firebase account.
        const user = await registerUser(email.trim(), password);

        // Retrieve the Firebase authentication token.
        const idToken = await user.getIdToken();

        // Create the user's student profile in MongoDB.
        await registerProfile(name.trim(), idToken);

        alert('Account created successfully! You can now sign in.');

        // Return to the login screen.
        setIsRegistering(false);
        setName('');
        setPassword('');
      } else {
        // Authenticate the user through Firebase.
        const user = await loginUser(email.trim(), password);

        // Retrieve the Firebase authentication token.
        const idToken = await user.getIdToken();

        // Verify the user's profile through the backend.
        await getUserProfile(idToken);

        router.replace('/dashboard');
      }
    } catch (error: any) {
      alert(error.message || 'Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* VoiceBridge logo and introduction */}
          <View style={styles.logoContainer}>
            <View style={styles.logoCircle}>
              <Text style={styles.logoText}>VB</Text>
            </View>

            <Text style={styles.appName}>VoiceBridge</Text>

            <Text style={styles.tagline}>
              Connecting Students and Administration
            </Text>
          </View>

          {/* Login and registration form */}
          <View style={styles.formContainer}>
            <Text style={styles.heading}>
              {isRegistering ? 'Create Account' : 'Welcome Back'}
            </Text>

            <Text style={styles.description}>
              {isRegistering
                ? 'Join the conversation and make your voice heard.'
                : 'Sign in to share ideas and help shape your campus.'}
            </Text>

            {/* Display name field during registration */}
            {isRegistering && (
              <>
                <Text style={styles.label}>Full Name</Text>

                <TextInput
                  style={styles.input}
                  placeholder="Enter your full name"
                  placeholderTextColor="#8A7568"
                  value={name}
                  onChangeText={setName}
                />
              </>
            )}

            {/* Email field */}
            <Text style={styles.label}>Email Address</Text>

            <TextInput
              style={styles.input}
              placeholder="Enter your school email"
              placeholderTextColor="#8A7568"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              value={email}
              onChangeText={setEmail}
            />

            {/* Password field */}
            <Text style={styles.label}>Password</Text>

            <TextInput
              style={styles.input}
              placeholder="Enter your password"
              placeholderTextColor="#8A7568"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />

            {/* Submit button */}
            <Pressable
              style={[
                styles.primaryButton,
                isLoading && styles.disabledButton,
              ]}
              onPress={handleSubmit}
              disabled={isLoading}
            >
              <Text style={styles.primaryButtonText}>
                {isLoading
                  ? 'Please wait...'
                  : isRegistering
                    ? 'Create Account'
                    : 'Sign In'}
              </Text>
            </Pressable>

            {/* Switch between login and registration */}
            <View style={styles.switchContainer}>
              <Text style={styles.switchText}>
                {isRegistering
                  ? 'Already have an account? '
                  : "Don't have an account? "}
              </Text>

              <Pressable
                onPress={() => setIsRegistering(!isRegistering)}
                disabled={isLoading}
              >
                <Text style={styles.switchLink}>
                  {isRegistering ? 'Sign In' : 'Register'}
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Footer */}
          <Text style={styles.footer}>
            Your campus. Your ideas. Your voice.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// VoiceBridge dark red, white, and cream styling.
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5EBD8',
  },

  keyboardView: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 25,
    paddingVertical: 35,
  },

  logoContainer: {
    alignItems: 'center',
    marginBottom: 35,
  },

  logoCircle: {
    width: 75,
    height: 75,
    borderRadius: 22,
    backgroundColor: '#700000',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },

  logoText: {
    color: '#FFFFFF',
    fontSize: 27,
    fontWeight: 'bold',
  },

  appName: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#700000',
  },

  tagline: {
    fontSize: 13,
    color: '#6D5A50',
    marginTop: 7,
    textAlign: 'center',
  },

  formContainer: {
    backgroundColor: '#FFFFFF',
    padding: 25,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E8D9C2',
    shadowColor: '#4A0000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 4,
  },

  heading: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#700000',
    marginBottom: 8,
  },

  description: {
    fontSize: 14,
    color: '#6D5A50',
    lineHeight: 21,
    marginBottom: 25,
  },

  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4A0000',
    marginBottom: 8,
  },

  input: {
    height: 50,
    borderWidth: 1,
    borderColor: '#E3D5C1',
    borderRadius: 10,
    paddingHorizontal: 14,
    fontSize: 15,
    color: '#4A0000',
    marginBottom: 20,
    backgroundColor: '#FFFCF7',
  },

  primaryButton: {
    height: 52,
    backgroundColor: '#700000',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 5,
  },

  disabledButton: {
    opacity: 0.6,
  },

  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },

  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    marginTop: 22,
  },

  switchText: {
    color: '#6D5A50',
    fontSize: 14,
  },

  switchLink: {
    color: '#700000',
    fontSize: 14,
    fontWeight: 'bold',
  },

  footer: {
    textAlign: 'center',
    color: '#6D5A50',
    fontSize: 12,
    marginTop: 30,
  },
});
