import { GoogleGenAI } from '@google/genai';

// Server-side Gemini proxy. Requires env vars on Netlify:
//   GEMINI_API_KEY   - Gemini key (server only, never shipped to browser)
// The Firebase web API key below is a public project identifier (same one
// shipped in firebase.ts); it is only used to verify ID tokens.
const MODEL = 'gemini-3-flash-preview';

async function verifyUser(idToken) {
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${process.env.FIREBASE_API_KEY || 'AIzaSyBko53TUoNJLoq4mfDSIPuDlT1rbHIUHUg'}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    }
  );
  if (!res.ok) return null;
  const data = await res.json();
  return data.users?.[0]?.localId ?? null;
}

export default async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const authHeader = req.headers.get('authorization') || '';
  const idToken = authHeader.replace(/^Bearer\s+/i, '');
  if (!idToken || !(await verifyUser(idToken))) {
    return new Response('Unauthorized', { status: 401 });
  }
  let body;
  try {
    body = await req.json();
  } catch {
    return new Response('Bad request', { status: 400 });
  }
  if (typeof body.contents !== 'string' || body.contents.length > 50000) {
    return new Response('Bad request', { status: 400 });
  }
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: body.contents,
    config: body.config ?? {},
  });
  return Response.json({ text: response.text ?? '' });
};
