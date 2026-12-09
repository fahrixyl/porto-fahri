const MODEL = 'gemini-3.8-flash';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Missing GEMINI_API_KEY environment variable' });
  }

  const { messages } = req.body || {};
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'Messages must be a non-empty array' });
  }

  const systemText = messages
    .filter((message) => message && message.role === 'system')
    .map((message) => String(message.content || ''))
    .filter(Boolean)
    .join('\n\n');

  // Gemini accepts only user/model roles. Merge adjacent messages with the same role.
  const contents = [];
  for (const message of messages) {
    if (!message || !['user', 'assistant'].includes(message.role)) continue;
    const text = String(message.content || '').trim();
    if (!text) continue;

    const role = message.role === 'assistant' ? 'model' : 'user';
    const previous = contents[contents.length - 1];
    if (previous && previous.role === role) {
      previous.parts[0].text += '\n\n' + text;
    } else {
      contents.push({ role, parts: [{ text }] });
    }
  }

  // Gemini conversation history must begin with a user message.
  while (contents.length && contents[0].role !== 'user') contents.shift();

  if (!contents.length) {
    return res.status(400).json({ error: 'No valid user messages provided' });
  }

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey
        },
        body: JSON.stringify({
          ...(systemText ? { systemInstruction: { parts: [{ text: systemText }] } } : {}),
          contents,
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 600
          }
        })
      }
    );

    const data = await response.json();
    if (!response.ok) {
      console.error('Gemini API error:', data);
      return res.status(response.status).json({
        error: data?.error?.message || 'Gemini API request failed'
      });
    }

    const answer = (data?.candidates?.[0]?.content?.parts || [])
      .map((part) => part.text || '')
      .join('')
      .trim();

    if (!answer) {
      return res.status(502).json({ error: 'Gemini returned an empty response' });
    }

    // Keep the response shape expected by the existing Play.tsx frontend.
    return res.status(200).json({
      choices: [{ message: { role: 'assistant', content: answer } }]
    });
  } catch (error) {
    console.error('Gemini request failed:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
