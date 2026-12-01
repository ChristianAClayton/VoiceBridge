
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  TextInput,
  Alert,
  Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';

import { auth } from '../config/firebase';
import { logoutUser } from '../services/auth';

import {
  getUserProfile,
  getProposals,
  createProposal,
  submitVote,
  getProposalResults,
  updateProposal,
  deleteProposal,
  updateProposalStatus,
  getNotifications,
} from '../services/api';

import type { Proposal } from '../services/api';

// VoiceBridge VB logo.
const voiceBridgeLogo = require('../../assets/voicebridge-vb.png');

export default function DashboardScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [userName, setUserName] = useState('Student');
  const [userRole, setUserRole] = useState('student');

  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showHeader, setShowHeader] = useState(true);

  const lastScrollY = useRef(0);

  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Proposal creation states.
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Technology');

  // Proposal editing states.
  const [editingProposalId, setEditingProposalId] =
    useState<string | null>(null);

  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editCategory, setEditCategory] = useState('Technology');

  // Load dashboard information.
  const loadDashboard = useCallback(async () => {
    const user = auth.currentUser;

    if (!user) {
      router.replace('/');
      return;
    }

    try {
      const token = await user.getIdToken();

      const [profile, proposalData, notificationData] = await Promise.all([
        getUserProfile(token),
        getProposals(),
        getNotifications(token),
      ]);

      setUserName(profile.name || 'Student');
      setUserRole(profile.role || 'student');
      setProposals(proposalData);

      // Count unread notifications.
      setUnreadCount(
        notificationData.notifications.filter(
          (notification) => !notification.is_read
        ).length
      );
    } catch (error: any) {
      Alert.alert(
        'Dashboard Error',
        error.message || 'Unable to load dashboard.'
      );
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [router]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user) {
        router.replace('/');
      } else {
        loadDashboard();
      }
    });

    return unsubscribe;
  }, [loadDashboard, router]);

  // Refresh unread notifications whenever the dashboard becomes active.
  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      const refreshUnreadCount = async () => {
        const user = auth.currentUser;

        if (!user) {
          return;
        }

        try {
          const token = await user.getIdToken();
          const notificationData = await getNotifications(token);

          if (isActive) {
            setUnreadCount(
              notificationData.notifications.filter(
                (notification) => !notification.is_read
              ).length
            );
          }
        } catch (error) {
          console.error(
            'Unable to refresh unread notifications:',
            error
          );
        }
      };

      refreshUnreadCount();

      return () => {
        isActive = false;
      };
    }, [])
  );

  // Refresh dashboard.
  const refreshDashboard = async () => {
    setRefreshing(true);
    await loadDashboard();
  };

  // Sign out.
  const handleLogout = async () => {
    try {
      await logoutUser();
      router.replace('/');
    } catch (error: any) {
      Alert.alert('Logout Error', error.message);
    }
  };

  // Create a new proposal.
  const handleCreateProposal = async () => {
    if (!title.trim() || !description.trim()) {
      Alert.alert(
        'Missing Information',
        'Enter a title and description.'
      );
      return;
    }

    const user = auth.currentUser;

    if (!user) {
      router.replace('/');
      return;
    }

    setSubmitting(true);

    try {
      const token = await user.getIdToken();

      await createProposal(
        title.trim(),
        description.trim(),
        category,
        token
      );

      Alert.alert('Success', 'Your proposal has been submitted!');

      setTitle('');
      setDescription('');
      setCategory('Technology');
      setShowForm(false);

      await loadDashboard();
    } catch (error: any) {
      Alert.alert(
        'Submission Error',
        error.message || 'Unable to submit proposal.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Begin editing a proposal.
  const handleEditProposal = (proposal: Proposal) => {
    setEditingProposalId(proposal._id);
    setEditTitle(proposal.title);
    setEditDescription(proposal.description);
    setEditCategory(proposal.category);
  };

  // Cancel editing.
  const handleCancelEdit = () => {
    setEditingProposalId(null);
    setEditTitle('');
    setEditDescription('');
    setEditCategory('Technology');
  };

  // Save proposal changes.
  const handleUpdateProposal = async () => {
    if (!editingProposalId) {
      return;
    }

    if (!editTitle.trim() || !editDescription.trim()) {
      Alert.alert(
        'Missing Information',
        'Please complete the title and description.'
      );
      return;
    }

    const user = auth.currentUser;

    if (!user) {
      router.replace('/');
      return;
    }

    setSubmitting(true);

    try {
      const token = await user.getIdToken();

      await updateProposal(
        editingProposalId,
        editTitle.trim(),
        editDescription.trim(),
        editCategory,
        token
      );

      handleCancelEdit();

      await loadDashboard();

      Alert.alert(
        'Success',
        'Your proposal has been updated!'
      );
    } catch (error: any) {
      Alert.alert(
        'Update Error',
        error.message || 'Unable to update proposal.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Delete a proposal (administrators only).
  const handleDeleteProposal = async (proposalId: string) => {
    Alert.alert(
      'Delete Proposal',
      'Are you sure you want to delete this proposal? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const user = auth.currentUser;

            if (!user) {
              router.replace('/');
              return;
            }

            try {
              const token = await user.getIdToken();

              await deleteProposal(proposalId, token);

              await loadDashboard();

              Alert.alert(
                'Success',
                'The proposal has been deleted successfully.'
              );
            } catch (error: any) {
              Alert.alert(
                'Delete Error',
                error.message || 'Unable to delete proposal.'
              );
            }
          },
        },
      ]
    );
  };

  // Update proposal status (administrators only).
  const handleUpdateProposalStatus = async (
    proposalId: string,
    status: 'open' | 'closed' | 'approved' | 'rejected'
  ) => {
    const user = auth.currentUser;

    if (!user) {
      router.replace('/');
      return;
    }

    try {
      const token = await user.getIdToken();

      await updateProposalStatus(proposalId, status, token);

      await loadDashboard();

      Alert.alert(
        'Success',
        `Proposal status updated to ${status}.`
      );
    } catch (error: any) {
      Alert.alert(
        'Status Update Error',
        error.message || 'Unable to update proposal status.'
      );
    }
  };

  // Submit a vote.
  const handleVote = async (
    proposalId: string,
    vote: 'support' | 'oppose'
  ) => {
    const user = auth.currentUser;

    if (!user) {
      router.replace('/');
      return;
    }

    try {
      const token = await user.getIdToken();

      await submitVote(proposalId, vote, token);

      const results = await getProposalResults(proposalId);

      Alert.alert(
        'Vote Submitted',
        `Support: ${results.support}\nOppose: ${results.oppose}\nTotal votes: ${results.total_votes}`
      );
    } catch (error: any) {
      Alert.alert(
        'Voting Error',
        error.message || 'Unable to submit vote.'
      );
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#700000" />
        <Text style={styles.loadingText}>
          Loading VoiceBridge...
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      {/* Main dashboard content. */}
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: insets.top + 90 },
        ]}
        scrollEventThrottle={16}
        onScroll={(event) => {
          const currentScrollY = event.nativeEvent.contentOffset.y;
          const difference = currentScrollY - lastScrollY.current;

          // Hide the header while scrolling down.
          if (difference > 8 && currentScrollY > 40) {
            setShowHeader(false);
            setMenuOpen(false);
          }

          // Bring the header back while scrolling up.
          if (difference < -8) {
            setShowHeader(true);
          }

          lastScrollY.current = currentScrollY;
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refreshDashboard}
            tintColor="#700000"
          />
        }
      >
        {/* Welcome section */}
        <View style={styles.welcomeCard}>
          <Text style={styles.welcomeLabel}>WELCOME BACK</Text>

          <Text style={styles.welcomeName}>
            Hello, {userName}!
          </Text>

          <Text style={styles.welcomeDescription}>
            Your campus. Your ideas. Your voice.
          </Text>
        </View>

        {/* Dashboard statistics - administrators only */}
        {userRole === 'admin' && (
          <View style={styles.statsContainer}>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>
                {proposals.length}
              </Text>
              <Text style={styles.statLabel}>
                Campus Proposals
              </Text>
            </View>

            <View style={styles.statCard}>
              <Text style={styles.statNumber}>
                {proposals.filter((p) => p.status === 'open').length}
              </Text>
              <Text style={styles.statLabel}>
                Open Proposals
              </Text>
            </View>
          </View>
        )}

        {/* Proposal submission form */}
        {showForm && (
          <View style={styles.formCard}>
            <Text style={styles.sectionTitle}>
              New Campus Proposal
            </Text>

            <Text style={styles.label}>Proposal Title</Text>

            <TextInput
              style={styles.input}
              placeholder="Enter proposal title"
              value={title}
              onChangeText={setTitle}
            />

            <Text style={styles.label}>Description</Text>

            <TextInput
              style={[styles.input, styles.descriptionInput]}
              placeholder="Explain your campus improvement idea..."
              value={description}
              onChangeText={setDescription}
              multiline
              textAlignVertical="top"
            />

            <Text style={styles.label}>Category</Text>

            <View style={styles.categoryContainer}>
              {[
                'Technology',
                'Facilities',
                'Academics',
                'Student Life',
              ].map((item) => (
                <Pressable
                  key={item}
                  style={[
                    styles.categoryButton,
                    category === item && styles.selectedCategory,
                  ]}
                  onPress={() => setCategory(item)}
                >
                  <Text
                    style={[
                      styles.categoryText,
                      category === item &&
                        styles.selectedCategoryText,
                    ]}
                  >
                    {item}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Pressable
              style={[
                styles.submitButton,
                submitting && styles.disabledButton,
              ]}
              onPress={handleCreateProposal}
              disabled={submitting}
            >
              <Text style={styles.submitButtonText}>
                {submitting ? 'Submitting...' : 'Submit Proposal'}
              </Text>
            </Pressable>
          </View>
        )}

        {/* Campus proposals */}
        <View style={styles.proposalsHeader}>
          <Text style={styles.sectionTitle}>
            Campus Proposals
          </Text>

          {/* Total count visible to administrators only */}
          {userRole === 'admin' && (
            <Text style={styles.proposalCount}>
              {proposals.length} total
            </Text>
          )}
        </View>

        {proposals.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>
              No proposals yet
            </Text>

            <Text style={styles.emptyDescription}>
              Be the first student to share an idea for improving campus!
            </Text>
          </View>
        ) : (
          proposals.map((proposal) => (
            <View key={proposal._id} style={styles.proposalCard}>
              <View style={styles.proposalTop}>
                <Text style={styles.categoryBadge}>
                  {proposal.category}
                </Text>

                <Text style={styles.status}>
                  {proposal.status.toUpperCase()}
                </Text>
              </View>

              {editingProposalId === proposal._id ? (
                /* Proposal editing form */
                <View style={styles.editForm}>
                  <Text style={styles.editHeading}>
                    Edit Proposal
                  </Text>

                  <Text style={styles.label}>
                    Proposal Title
                  </Text>

                  <TextInput
                    style={styles.input}
                    value={editTitle}
                    onChangeText={setEditTitle}
                    placeholder="Enter proposal title"
                  />

                  <Text style={styles.label}>
                    Description
                  </Text>

                  <TextInput
                    style={[
                      styles.input,
                      styles.descriptionInput,
                    ]}
                    value={editDescription}
                    onChangeText={setEditDescription}
                    placeholder="Enter proposal description"
                    multiline
                    textAlignVertical="top"
                  />

                  <Text style={styles.label}>Category</Text>

                  <View style={styles.categoryContainer}>
                    {[
                      'Technology',
                      'Facilities',
                      'Academics',
                      'Student Life',
                    ].map((item) => (
                      <Pressable
                        key={item}
                        style={[
                          styles.categoryButton,
                          editCategory === item &&
                            styles.selectedCategory,
                        ]}
                        onPress={() => setEditCategory(item)}
                      >
                        <Text
                          style={[
                            styles.categoryText,
                            editCategory === item &&
                              styles.selectedCategoryText,
                          ]}
                        >
                          {item}
                        </Text>
                      </Pressable>
                    ))}
                  </View>

                  <Pressable
                    style={[
                      styles.submitButton,
                      submitting && styles.disabledButton,
                    ]}
                    onPress={handleUpdateProposal}
                    disabled={submitting}
                  >
                    <Text style={styles.submitButtonText}>
                      {submitting ? 'Saving...' : 'Save Changes'}
                    </Text>
                  </Pressable>

                  <Pressable
                    style={styles.cancelButton}
                    onPress={handleCancelEdit}
                  >
                    <Text style={styles.cancelText}>
                      Cancel Editing
                    </Text>
                  </Pressable>
                </View>
              ) : (
                <>
                  <Text style={styles.proposalTitle}>
                    {proposal.title}
                  </Text>

                  <Text style={styles.proposalDescription}>
                    {proposal.description}
                  </Text>

                  <Text style={styles.proposalDate}>
                    Submitted: {proposal.created_at.slice(0, 10)}
                  </Text>

                  {/* Edit button for proposal owner */}
                  {proposal.creator_id === auth.currentUser?.uid &&
                    proposal.status === 'open' && (
                      <Pressable
                        style={styles.editButton}
                        onPress={() => handleEditProposal(proposal)}
                      >
                        <Text style={styles.editButtonText}>
                          Edit Proposal
                        </Text>
                      </Pressable>
                    )}

                  {/* Delete button for administrators */}
                  {userRole === 'admin' && (
                    <Pressable
                      style={styles.deleteButton}
                      onPress={() =>
                        handleDeleteProposal(proposal._id)
                      }
                    >
                      <Text style={styles.deleteButtonText}>
                        Delete Proposal
                      </Text>
                    </Pressable>
                  )}

                  {/* Administrator proposal status controls */}
                  {userRole === 'admin' && (
                    <View style={styles.adminControls}>
                      <Text style={styles.adminHeading}>
                        Admin Controls
                      </Text>

                      <Pressable
                        style={styles.approveButton}
                        onPress={() =>
                          handleUpdateProposalStatus(
                            proposal._id,
                            'approved'
                          )
                        }
                      >
                        <Text style={styles.adminButtonText}>
                          Approve Proposal
                        </Text>
                      </Pressable>

                      <Pressable
                        style={styles.rejectButton}
                        onPress={() =>
                          handleUpdateProposalStatus(
                            proposal._id,
                            'rejected'
                          )
                        }
                      >
                        <Text style={styles.adminButtonText}>
                          Reject Proposal
                        </Text>
                      </Pressable>

                      <Pressable
                        style={styles.closeButton}
                        onPress={() =>
                          handleUpdateProposalStatus(
                            proposal._id,
                            'closed'
                          )
                        }
                      >
                        <Text style={styles.adminButtonText}>
                          Close Voting
                        </Text>
                      </Pressable>

                      <Pressable
                        style={styles.reopenButton}
                        onPress={() =>
                          handleUpdateProposalStatus(
                            proposal._id,
                            'open'
                          )
                        }
                      >
                        <Text style={styles.adminButtonText}>
                          Reopen Proposal
                        </Text>
                      </Pressable>
                    </View>
                  )}

                  {/* Voting controls */}
                  {proposal.status === 'open' && (
                    <View style={styles.voteContainer}>
                      <Pressable
                        style={styles.supportButton}
                        onPress={() =>
                          handleVote(proposal._id, 'support')
                        }
                        accessibilityRole="button"
                        accessibilityLabel="Thumbs up: Support proposal"
                      >
                        <Text style={styles.voteIcon}>👍</Text>
                      </Pressable>

                      <Pressable
                        style={styles.opposeButton}
                        onPress={() =>
                          handleVote(proposal._id, 'oppose')
                        }
                        accessibilityRole="button"
                        accessibilityLabel="Thumbs down: Oppose proposal"
                      >
                        <Text style={styles.voteIcon}>👎</Text>
                      </Pressable>
                    </View>
                  )}

                  {/* Comments navigation */}
                  <Pressable
                    style={styles.commentsButton}
                    onPress={() =>
                      router.push(`/proposal/${proposal._id}`)
                    }
                  >
                    <Text style={styles.commentsText}>
                      View Proposal & Comments
                    </Text>
                  </Pressable>
                </>
              )}
            </View>
          ))
        )}

        <Text style={styles.footer}>
          VoiceBridge | Connecting Students and Administration
        </Text>
      </ScrollView>

      {/* Tap anywhere outside the open menu to dismiss it. */}
      {menuOpen && (
        <Pressable
          style={styles.menuBackdrop}
          onPress={() => setMenuOpen(false)}
          accessibilityRole="button"
          accessibilityLabel="Close menu"
        />
      )}

      {/* Fixed header adjusted for the iPhone safe area. */}
      {showHeader && (
        <View
          style={[
            styles.fixedHeader,
            { top: insets.top },
          ]}
        >
          <Pressable
            style={styles.headerBrandArea}
            onPress={() => {
              if (menuOpen) setMenuOpen(false);
            }}
          >
            <Image
              source={voiceBridgeLogo}
              style={styles.headerLogo}
              resizeMode="contain"
              accessibilityLabel="VoiceBridge logo"
            />

            <View style={styles.headerTextContainer}>
              <Text style={styles.brand}>VoiceBridge</Text>
              <Text style={styles.subtitle}>
                {userRole === 'admin'
                  ? 'Administrator Dashboard'
                  : 'Student Dashboard'}
              </Text>
            </View>
          </Pressable>

          <View style={styles.menuContainer}>
            <Pressable
              style={styles.menuButton}
              onPress={() => setMenuOpen((previous) => !previous)}
              accessibilityRole="button"
              accessibilityLabel={
                unreadCount > 0
                  ? `Open menu, ${unreadCount} unread notifications`
                  : 'Open menu'
              }
              accessibilityState={{ expanded: menuOpen }}
            >
              <Text style={styles.menuIcon}>☰</Text>

              {/* Notification dot appears when unread notifications exist. */}
              {unreadCount > 0 && (
                <View style={styles.notificationDot} />
              )}
            </Pressable>

            {menuOpen && (
              <View style={styles.menuDropdown}>
                <Pressable
                  style={styles.menuItem}
                  onPress={() => {
                    setMenuOpen(false);
                    router.push('/notifications');
                  }}
                >
                  <Text style={styles.menuItemText}>
                    Notifications
                    {unreadCount > 0 ? ` (${unreadCount} unread)` : ''}
                  </Text>
                </Pressable>

                <Pressable
                  style={styles.menuItem}
                  onPress={() => {
                    setMenuOpen(false);
                    router.push('/profile');
                  }}
                >
                  <Text style={styles.menuItemText}>My Profile</Text>
                </Pressable>

                <Pressable
                  style={styles.menuItem}
                  onPress={() => {
                    setMenuOpen(false);
                    router.push('/settings');
                  }}
                >
                  <Text style={styles.menuItemText}>Settings</Text>
                </Pressable>

                {userRole === 'admin' && (
                  <Pressable
                    style={styles.menuItem}
                    onPress={() => {
                      setMenuOpen(false);
                      router.push('/admin-users');
                    }}
                  >
                    <Text style={styles.menuItemText}>Manage Users</Text>
                  </Pressable>
                )}

                <Pressable
                  style={[styles.menuItem, styles.lastMenuItem]}
                  onPress={() => {
                    setMenuOpen(false);
                    handleLogout();
                  }}
                >
                  <Text style={styles.menuItemText}>Sign Out</Text>
                </Pressable>
              </View>
            )}
          </View>
        </View>
      )}

      {/* Floating square button for creating a proposal. */}
      <Pressable
        style={[
          styles.floatingCreateButton,
          { bottom: Math.max(insets.bottom, 24) },
        ]}
        onPress={() => {
          setShowForm((previous) => !previous);
          setMenuOpen(false);
        }}
        accessibilityRole="button"
        accessibilityLabel={
          showForm ? 'Close proposal form' : 'Create proposal'
        }
      >
        <Text style={styles.floatingCreateButtonText}>
          {showForm ? '×' : '+'}
        </Text>
      </Pressable>
    </View>
  );
}

// VoiceBridge dark red, white, and cream styling.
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
    paddingBottom: 115,
  },

  fixedHeader: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 30,
    elevation: 30,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
    backgroundColor: '#F5EBD8',
    borderBottomWidth: 1,
    borderBottomColor: '#E5D8C4',
  },

  headerBrandArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  headerLogo: {
    width: 48,
    height: 48,
  },

  headerTextContainer: {
    flex: 1,
  },

  menuBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 25,
    backgroundColor: 'transparent',
  },

  floatingCreateButton: {
    position: 'absolute',
    right: 22,
    zIndex: 15,
    elevation: 15,
    width: 62,
    height: 62,
    borderRadius: 13,
    backgroundColor: '#700000',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
  },

  floatingCreateButtonText: {
    color: '#FFFFFF',
    fontSize: 38,
    lineHeight: 42,
    fontWeight: '400',
    textAlign: 'center',
  },

  brand: {
    fontSize: 25,
    fontWeight: 'bold',
    color: '#700000',
  },

  subtitle: {
    color: '#700000',
    marginTop: 3,
  },

  // Hamburger menu styles.
  menuContainer: {
    position: 'relative',
    zIndex: 40,
    elevation: 40,
  },

  menuButton: {
    backgroundColor: '#700000',
    width: 46,
    height: 46,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },

  menuIcon: {
    color: '#FFFFFF',
    fontSize: 27,
    fontWeight: 'bold',
  },

  // Small filled dot at the top-left of the hamburger button.
  notificationDot: {
    position: 'absolute',
    top: 4,
    left: 4,
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#700000',
    zIndex: 2,
  },

  menuDropdown: {
    position: 'absolute',
    top: 54,
    right: 0,
    width: 205,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5D8C4',
    paddingVertical: 5,
    zIndex: 41,
    elevation: 41,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
  },

  menuItem: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F5EBD8',
  },

  lastMenuItem: {
    borderBottomWidth: 0,
  },

  menuItemText: {
    color: '#700000',
    fontSize: 15,
    fontWeight: '600',
  },

  welcomeCard: {
    backgroundColor: '#700000',
    padding: 24,
    borderRadius: 17,
    marginBottom: 18,
  },

  welcomeLabel: {
    color: '#F5EBD8',
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 1.5,
  },

  welcomeName: {
    color: '#FFFFFF',
    fontSize: 27,
    fontWeight: 'bold',
    marginTop: 10,
  },

  welcomeDescription: {
    color: '#F5EBD8',
    marginTop: 8,
  },

  statsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 18,
  },

  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    padding: 18,
    borderRadius: 13,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5D8C4',
  },

  statNumber: {
    fontSize: 27,
    fontWeight: 'bold',
    color: '#700000',
  },

  statLabel: {
    fontSize: 12,
    color: '#700000',
    marginTop: 5,
  },

  formCard: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 14,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#E5D8C4',
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#700000',
  },

  label: {
    fontWeight: '600',
    color: '#700000',
    marginTop: 16,
    marginBottom: 7,
  },

  input: {
    borderWidth: 1,
    borderColor: '#D8C7B0',
    borderRadius: 9,
    padding: 12,
    color: '#4A0000',
    backgroundColor: '#FFFFFF',
  },

  descriptionInput: {
    height: 105,
  },

  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 3,
  },

  categoryButton: {
    borderWidth: 1,
    borderColor: '#700000',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },

  selectedCategory: {
    backgroundColor: '#700000',
    borderColor: '#700000',
  },

  categoryText: {
    color: '#700000',
    fontSize: 12,
  },

  selectedCategoryText: {
    color: '#FFFFFF',
  },

  submitButton: {
    backgroundColor: '#700000',
    padding: 15,
    borderRadius: 9,
    alignItems: 'center',
    marginTop: 20,
  },

  disabledButton: {
    opacity: 0.6,
  },

  submitButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },

  proposalsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },

  proposalCount: {
    color: '#700000',
    fontSize: 12,
  },

  emptyCard: {
    backgroundColor: '#FFFFFF',
    padding: 25,
    borderRadius: 13,
    alignItems: 'center',
  },

  emptyTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#700000',
  },

  emptyDescription: {
    textAlign: 'center',
    color: '#6D5A50',
    marginTop: 8,
    lineHeight: 20,
  },

  proposalCard: {
    backgroundColor: '#FFFFFF',
    padding: 18,
    borderRadius: 13,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E5D8C4',
  },

  proposalTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  categoryBadge: {
    backgroundColor: '#F5EBD8',
    color: '#700000',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    fontSize: 11,
    fontWeight: '600',
  },

  status: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#700000',
  },

  proposalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#700000',
    marginTop: 14,
  },

  proposalDescription: {
    color: '#6D5A50',
    lineHeight: 21,
    marginTop: 8,
  },

  proposalDate: {
    color: '#8A7568',
    fontSize: 11,
    marginTop: 12,
  },

  voteContainer: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },

  supportButton: {
    flex: 1,
    backgroundColor: '#700000',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },

  opposeButton: {
    flex: 1,
    backgroundColor: '#4A0000',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },

  voteIcon: {
    fontSize: 25,
    textAlign: 'center',
  },

  commentsButton: {
    borderWidth: 1,
    borderColor: '#700000',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 12,
    backgroundColor: '#F5EBD8',
  },

  commentsText: {
    color: '#700000',
    fontWeight: '600',
  },

  editForm: {
    marginTop: 14,
  },

  editHeading: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#700000',
  },

  editButton: {
    backgroundColor: '#F5EBD8',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 14,
  },

  editButtonText: {
    color: '#700000',
    fontWeight: 'bold',
  },

  cancelButton: {
    borderWidth: 1,
    borderColor: '#D8C7B0',
    padding: 13,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },

  cancelText: {
    color: '#700000',
    fontWeight: '600',
  },

  deleteButton: {
    backgroundColor: '#F5EBD8',
    borderWidth: 1,
    borderColor: '#700000',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 12,
  },

  deleteButtonText: {
    color: '#700000',
    fontWeight: 'bold',
  },

  adminControls: {
    marginTop: 18,
    padding: 14,
    backgroundColor: '#F5EBD8',
    borderRadius: 10,
  },

  adminHeading: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#700000',
    marginBottom: 10,
  },

  approveButton: {
    backgroundColor: '#700000',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 8,
  },

  rejectButton: {
    backgroundColor: '#4A0000',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 8,
  },

  closeButton: {
    backgroundColor: '#8A7568',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 8,
  },

  reopenButton: {
    backgroundColor: '#700000',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },

  adminButtonText: {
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
