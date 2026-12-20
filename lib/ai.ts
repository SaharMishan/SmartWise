import { auth } from '../firebase';

// Calls the server-side Gemini proxy (netlify/functions/gemini.mjs).
// The Gemini API key never reaches the browser; the proxy verifies the
// signed-in Firebase user before forwarding the request.
export async function generateAI(request: {
  contents: string;
  config?: Record<string, unknown>;
}): Promise<{ text: string }> {
  const user = auth.currentUser;
  if (!user) throw new Error('Not signed in');
  const idToken = await user.getIdToken();
  const res = await fetch('/.netlify/functions/gemini', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(request),
  });
  if (!res.ok) throw new Error(`AI proxy error: ${res.status}`);
  return res.json();
}

// UX improvements are in this branch; see PR #2.
