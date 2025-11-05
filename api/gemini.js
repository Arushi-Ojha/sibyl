// api/gemini.js
// This is a Vercel Serverless Function (Node.js)

export default async function handler(req, res) {
  // 1. Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    // 2. Get the payload (prompt, etc.) from your React app
    // Vercel's body parser automatically handles JSON
    const requestBody = req.body;

    // 3. Get your secret API key from Vercel's Environment Variables
    // Make sure you named it 'VITE_API_KEY' in your Vercel project settings
    const apiKey = process.env.VITE_API_KEY;

    if (!apiKey) {
      console.error("API key is not configured.");
      throw new Error("API key is not configured.");
    }

    // 4. This is the real Google API URL
    const genAiModel = "gemini-2.5-flash-preview-09-2025";
    const googleApiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${genAiModel}:generateContent?key=${apiKey}`;

    // 5. Call the Google API from the *server*
    const response = await fetch(googleApiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody), // Pass along the payload from the frontend
    });

    // 6. Handle errors from Google
    if (!response.ok) {
      const errorData = await response.json();
      console.error("Google API Error:", errorData);
      return res.status(response.status).json(errorData);
    }

    // 7. Send Google's successful response back to your frontend
    const data = await response.json();
    res.status(200).json(data);

  } catch (e) {
    // 8. Handle any other server-side errors
    console.error("Internal Server Error:", e.message);
    res.status(500).json({ error: e.message });
  }
}