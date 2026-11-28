
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
} from 'react-native';

export default function ExploreScreen() {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Explore VoiceBridge</Text>
        <Text style={styles.subtitle}>
          Connecting Students and Administration
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>About VoiceBridge</Text>
        <Text style={styles.description}>
          VoiceBridge gives students a platform to share ideas, raise
          concerns, and communicate with university administration.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Submit Proposals</Text>
        <Text style={styles.description}>
          Students can submit proposals about technology, facilities,
          academics, and student life.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Share Your Feedback</Text>
        <Text style={styles.description}>
          Participate in discussions by commenting on proposals and
          supporting or opposing ideas.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Stay Updated</Text>
        <Text style={styles.description}>
          Receive notifications when proposals receive comments or
          when their statuses change.
        </Text>
      </View>

      <Text style={styles.footer}>
        VoiceBridge © 2026
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5EBD8',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    backgroundColor: '#700000',
    padding: 25,
    borderRadius: 16,
    marginBottom: 22,
    alignItems: 'center',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 27,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  subtitle: {
    color: '#F5EBD8',
    fontSize: 14,
    marginTop: 10,
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 14,
    marginBottom: 15,
    borderLeftWidth: 5,
    borderLeftColor: '#700000',
  },
  cardTitle: {
    color: '#700000',
    fontSize: 19,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  description: {
    color: '#6D5A50',
    fontSize: 15,
    lineHeight: 23,
  },
  footer: {
    color: '#8A7568',
    textAlign: 'center',
    marginTop: 15,
    fontSize: 13,
  },
});
