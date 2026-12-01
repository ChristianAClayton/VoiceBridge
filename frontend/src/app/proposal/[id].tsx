
import { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';

import { auth } from '../../config/firebase';
import {
  getProposal,
  getComments,
  addComment,
  Proposal,
  ProposalComment,
} from '../../services/api';

export default function ProposalDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [comments, setComments] = useState<ProposalComment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Check authentication and load proposal information.
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user) {
        router.replace('/');
      } else {
        loadProposal();
      }
    });

    return unsubscribe;
  }, [id]);

  // Retrieve proposal details and comments.
  async function loadProposal() {
    try {
      const [proposalData, commentData] = await Promise.all([
        getProposal(id),
        getComments(id),
      ]);

      setProposal(proposalData);
      setComments(commentData);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Unable to load proposal.');
    } finally {
      setLoading(false);
    }
  }

  // Submit a new comment.
  async function handleAddComment() {
    if (!commentText.trim()) {
      Alert.alert('Missing comment', 'Please enter a comment first.');
      return;
    }

    try {
      setSubmitting(true);

      const user = auth.currentUser;

      if (!user) {
        Alert.alert('Authentication required', 'Please sign in again.');
        return;
      }

      const idToken = await user.getIdToken();

      await addComment(id, commentText.trim(), idToken);

      setCommentText('');
      await loadProposal();

      Alert.alert('Success', 'Your comment was posted.');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Unable to post comment.');
    } finally {
      setSubmitting(false);
    }
  }

  // Display loading state.
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#700000" />
        <Text style={styles.loadingText}>Loading proposal...</Text>
      </View>
    );
  }

  // Display message if proposal cannot be found.
  if (!proposal) {
    return (
      <View style={styles.center}>
        <Text style={styles.notFoundText}>Proposal not found.</Text>

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <TouchableOpacity onPress={() => router.back()}>
        <Text style={styles.backText}>‹ Back to Dashboard</Text>
      </TouchableOpacity>

      {/* Proposal information */}
      <View style={styles.card}>
        <Text style={styles.title}>{proposal.title}</Text>

        <View style={styles.categoryBadge}>
          <Text style={styles.category}>{proposal.category}</Text>
        </View>

        <Text style={styles.authorName}>
          Posted by: {proposal.author_name || 'Anonymous'}
        </Text>

        <Text style={styles.description}>
          {proposal.description}
        </Text>

        <View style={styles.statusContainer}>
          <Text style={styles.statusLabel}>Status:</Text>
          <Text style={styles.status}>
            {proposal.status.toUpperCase()}
          </Text>
        </View>
      </View>

      {/* Comments section */}
      <Text style={styles.sectionTitle}>Comments</Text>

      <View style={styles.card}>
        <Text style={styles.inputLabel}>Share Your Thoughts</Text>

        <TextInput
          style={styles.input}
          placeholder="Write a comment..."
          placeholderTextColor="#8A7568"
          multiline
          value={commentText}
          onChangeText={setCommentText}
          textAlignVertical="top"
        />

        <TouchableOpacity
          style={[
            styles.button,
            submitting && styles.disabledButton,
          ]}
          onPress={handleAddComment}
          disabled={submitting}
        >
          <Text style={styles.buttonText}>
            {submitting ? 'Posting...' : 'Post Comment'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Display existing comments */}
      {comments.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>
            No comments yet. Be the first to comment!
          </Text>
        </View>
      ) : (
        comments.map((comment) => (
          <View key={comment._id} style={styles.commentCard}>
            <Text style={styles.commentAuthor}>
              {comment.author_name || 'Anonymous'}
            </Text>

            <Text style={styles.commentText}>
              {comment.comment}
            </Text>

            <Text style={styles.commentDate}>
              {comment.created_at.slice(0, 10)}
            </Text>
          </View>
        ))
      )}
    </ScrollView>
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
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5EBD8',
    padding: 20,
  },
  loadingText: {
    color: '#6D5A50',
    marginTop: 12,
    fontSize: 15,
  },
  notFoundText: {
    color: '#700000',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  backButton: {
    backgroundColor: '#700000',
    padding: 12,
    borderRadius: 8,
  },
  backButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  backText: {
    color: '#700000',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  card: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E8D9C2',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#4A0000',
    marginBottom: 12,
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#F5EBD8',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    marginBottom: 14,
  },
  category: {
    color: '#700000',
    fontWeight: 'bold',
    fontSize: 13,
  },
  authorName: {
    color: '#8A7568',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 14,
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
    color: '#4A0000',
    marginBottom: 18,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: '#E8D9C2',
    paddingTop: 14,
  },
  statusLabel: {
    color: '#6D5A50',
    fontWeight: '600',
  },
  status: {
    color: '#700000',
    fontWeight: 'bold',
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#700000',
    marginBottom: 15,
  },
  inputLabel: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#4A0000',
    marginBottom: 10,
  },
  input: {
    minHeight: 90,
    borderWidth: 1,
    borderColor: '#E3D5C1',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    color: '#4A0000',
    backgroundColor: '#FFFCF7',
  },
  button: {
    backgroundColor: '#700000',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  disabledButton: {
    opacity: 0.6,
  },
  emptyContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E8D9C2',
  },
  emptyText: {
    textAlign: 'center',
    color: '#6D5A50',
    marginTop: 5,
  },
  commentCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E8D9C2',
  },
  commentAuthor: {
    color: '#700000',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  commentText: {
    fontSize: 16,
    color: '#4A0000',
    marginBottom: 8,
  },
  commentDate: {
    color: '#8A7568',
    fontSize: 12,
  },
});
