
import { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';

import { auth } from '../../config/firebase';
import { getProposal, getComments, addComment } from '../../services/api';
import { Proposal, ProposalComment } from '../../services/api';

export default function ProposalDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [comments, setComments] = useState<ProposalComment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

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

  if (loading) {
    return (
      <View style={styles.center}>
        <Text>Loading proposal...</Text>
      </View>
    );
  }

  if (!proposal) {
    return (
      <View style={styles.center}>
        <Text>Proposal not found.</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <TouchableOpacity onPress={() => router.back()}>
        <Text style={styles.backText}>← Back to Dashboard</Text>
      </TouchableOpacity>

      <View style={styles.card}>
        <Text style={styles.title}>{proposal.title}</Text>
        <Text style={styles.category}>{proposal.category}</Text>
        <Text style={styles.description}>{proposal.description}</Text>
        <Text style={styles.status}>Status: {proposal.status}</Text>
      </View>

      <Text style={styles.sectionTitle}>Comments</Text>

      <View style={styles.card}>
        <TextInput
          style={styles.input}
          placeholder="Write a comment..."
          multiline
          value={commentText}
          onChangeText={setCommentText}
        />

        <TouchableOpacity
          style={styles.button}
          onPress={handleAddComment}
          disabled={submitting}
        >
          <Text style={styles.buttonText}>
            {submitting ? 'Posting...' : 'Post Comment'}
          </Text>
        </TouchableOpacity>
      </View>

      {comments.length === 0 ? (
        <Text style={styles.emptyText}>
          No comments yet. Be the first to comment!
        </Text>
      ) : (
        comments.map((comment) => (
          <View key={comment._id} style={styles.commentCard}>
            <Text style={styles.commentText}>{comment.comment}</Text>
            <Text style={styles.commentDate}>
              {comment.created_at.slice(0, 10)}
            </Text>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F4F6F9',
    padding: 20,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  category: {
    color: '#2563EB',
    fontWeight: '600',
    marginBottom: 10,
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 15,
  },
  status: {
    color: '#555555',
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  input: {
    minHeight: 90,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    textAlignVertical: 'top',
    marginBottom: 12,
  },
  button: {
    backgroundColor: '#2563EB',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  backText: {
    color: '#2563EB',
    fontSize: 16,
    marginBottom: 20,
  },
  emptyText: {
    textAlign: 'center',
    color: '#666666',
    marginTop: 10,
  },
  commentCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 10,
    marginBottom: 12,
  },
  commentText: {
    fontSize: 16,
    marginBottom: 8,
  },
  commentDate: {
    color: '#777777',
    fontSize: 12,
  },
});
