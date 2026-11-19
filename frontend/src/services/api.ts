
const API_URL = process.env.EXPO_PUBLIC_API_URL;

// Register a new user profile in the VoiceBridge backend.
export async function registerProfile(name: string, idToken: string) {
  if (!API_URL) {
    throw new Error('Backend API URL is not configured.');
  }

  const response = await fetch(`${API_URL}/auth/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ name }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.detail || 'Profile registration failed.');
  }

  return data;
}

// Retrieve the signed-in user's profile from the backend.
export async function getUserProfile(idToken: string) {
  if (!API_URL) {
    throw new Error('Backend API URL is not configured.');
  }

  const response = await fetch(`${API_URL}/users/me`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.detail || 'Could not retrieve user profile.');
  }

  return data;
}
