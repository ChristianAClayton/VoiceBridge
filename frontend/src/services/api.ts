
const API_URL = process.env.EXPO_PUBLIC_API_URL;

// Proposal information returned by the backend.
export interface Proposal {
  _id: string;
  title: string;
  description: string;
  category: string;
  creator_id: string;
  author_name?: string;
  status: 'open' | 'closed' | 'approved' | 'rejected';
  created_at: string;
}

// Registered user information.
export interface User {
  uid: string;
  name: string;
  email: string;
  role: 'student' | 'admin';
  is_anonymous: boolean;
}

// Comment information returned by the backend.
export interface ProposalComment {
  _id: string;
  user_id: string;
  proposal_id: string;
  comment: string;
  author_name?: string;
  created_at: string;
}

// Notification information returned by the backend.
export interface Notification {
  _id: string;
  recipient_uid: string;
  type: 'status_update' | 'new_comment';
  title: string;
  message: string;
  proposal_id: string;
  is_read: boolean;
  created_at: string;
}

// Notification preferences.
export interface NotificationPreferences {
  status_updates: boolean;
  new_comments: boolean;
}

// Shared function for communicating with FastAPI.
async function apiRequest(
  endpoint: string,
  method: string = 'GET',
  idToken?: string,
  body?: object
): Promise<any> {
  if (!API_URL) {
    throw new Error(
      'Backend API URL is not configured. Check your frontend .env file.'
    );
  }

  // Remove trailing slashes from the backend URL.
  const baseUrl = API_URL.replace(/\/+$/, '');

  // Prepare request headers.
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  };

  // Attach Firebase authentication token when provided.
  if (idToken) {
    headers.Authorization = `Bearer ${idToken}`;
  }

  let response: Response;

  try {
    response = await fetch(`${baseUrl}${endpoint}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    throw new Error(
      `Unable to connect to VoiceBridge backend. Check your internet connection and backend URL. ${
        error instanceof Error ? error.message : ''
      }`
    );
  }

  // Read response as text first to prevent JSON parsing crashes.
  const responseText = await response.text();

  // Handle empty responses.
  if (!responseText.trim()) {
    if (!response.ok) {
      throw new Error(
        `Backend request failed. HTTP ${response.status}: ${response.statusText}`
      );
    }

    return null;
  }

  // Convert response text into JSON.
  let data: any;

  try {
    data = JSON.parse(responseText);
  } catch {
    const preview = responseText.substring(0, 300);

    throw new Error(
      `Backend returned an invalid JSON response. HTTP ${response.status}. ` +
      `Content-Type: ${response.headers.get('content-type') || 'unknown'}. ` +
      `Response: ${preview}`
    );
  }

  // Handle unsuccessful HTTP responses.
  if (!response.ok) {
    throw new Error(
      data?.detail ||
      data?.message ||
      `Backend request failed. HTTP ${response.status}.`
    );
  }

  return data;
}

// Register a new user profile in the VoiceBridge backend.
export async function registerProfile(
  name: string,
  idToken: string
) {
  return apiRequest('/auth/register', 'POST', idToken, { name });
}

// Retrieve the signed-in user's profile.
export async function getUserProfile(
  idToken: string
): Promise<User> {
  return apiRequest('/users/me', 'GET', idToken);
}

// Update the signed-in user's name and anonymous preference.
export async function updateUserProfile(
  name: string,
  isAnonymous: boolean,
  idToken: string
) {
  return apiRequest('/users/me', 'PUT', idToken, {
    name,
    is_anonymous: isAnonymous,
  });
}

// Retrieve notification preferences.
export async function getNotificationPreferences(
  idToken: string
): Promise<NotificationPreferences> {
  return apiRequest(
    '/users/me/notification-preferences',
    'GET',
    idToken
  );
}

// Save notification preferences.
export async function updateNotificationPreferences(
  preferences: NotificationPreferences,
  idToken: string
) {
  return apiRequest(
    '/users/me/notification-preferences',
    'PUT',
    idToken,
    preferences
  );
}

// Retrieve all campus proposals.
export async function getProposals(): Promise<Proposal[]> {
  return apiRequest('/proposals');
}

// Retrieve one proposal.
export async function getProposal(
  proposalId: string
): Promise<Proposal> {
  return apiRequest(`/proposals/${proposalId}`);
}

// Submit a new proposal.
export async function createProposal(
  title: string,
  description: string,
  category: string,
  idToken: string
) {
  return apiRequest('/proposals', 'POST', idToken, {
    title,
    description,
    category,
  });
}

// Update an existing proposal.
export async function updateProposal(
  proposalId: string,
  title: string,
  description: string,
  category: string,
  idToken: string
) {
  return apiRequest(
    `/proposals/${proposalId}`,
    'PUT',
    idToken,
    {
      title,
      description,
      category,
    }
  );
}

// Submit a support or oppose vote.
export async function submitVote(
  proposalId: string,
  vote: 'support' | 'oppose',
  idToken: string
) {
  return apiRequest(
    `/proposals/${proposalId}/vote`,
    'POST',
    idToken,
    { vote }
  );
}

// Retrieve voting results.
export async function getProposalResults(
  proposalId: string
) {
  return apiRequest(`/proposals/${proposalId}/results`);
}

// Submit a comment.
export async function addComment(
  proposalId: string,
  comment: string,
  idToken: string
) {
  return apiRequest(
    `/proposals/${proposalId}/comments`,
    'POST',
    idToken,
    { comment }
  );
}

// Retrieve comments for a proposal.
export async function getComments(
  proposalId: string
): Promise<ProposalComment[]> {
  return apiRequest(`/proposals/${proposalId}/comments`);
}

// Delete a proposal (admin only).
export async function deleteProposal(
  proposalId: string,
  idToken: string
) {
  return apiRequest(
    `/proposals/${proposalId}`,
    'DELETE',
    idToken
  );
}

// Update a proposal's status (admin only).
export async function updateProposalStatus(
  proposalId: string,
  status: 'open' | 'closed' | 'approved' | 'rejected',
  idToken: string
) {
  return apiRequest(
    `/proposals/${proposalId}/status`,
    'PUT',
    idToken,
    { status }
  );
}

// Retrieve all registered users (admin only).
export async function getAllUsers(
  idToken: string
) {
  return apiRequest('/users', 'GET', idToken);
}

// Update a registered user's role (admin only).
export async function updateUserRole(
  uid: string,
  role: 'student' | 'admin',
  idToken: string
) {
  return apiRequest(
    `/users/${uid}/role`,
    'PUT',
    idToken,
    { role }
  );
}

// Retrieve notifications for the signed-in user.
export async function getNotifications(
  idToken: string
): Promise<{
  count: number;
  notifications: Notification[];
}> {
  return apiRequest('/notifications', 'GET', idToken);
}

// Mark a notification as read.
export async function markNotificationAsRead(
  notificationId: string,
  idToken: string
) {
  return apiRequest(
    `/notifications/${notificationId}/read`,
    'PUT',
    idToken
  );
}
