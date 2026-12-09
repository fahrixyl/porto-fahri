const MODEL = 'gemini-3.8-flash';

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });

export async function onRequest({ request, env }) {
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const apiKey = env.GEMINI_API_KEY;
  if (!apiKey) return json({ error: 'Missing GEMINI_API_KEY environment variable' }, 500);

  let body;
  try { body = await request.json(); }
  catch { return json({ error: 'Invalid JSON body' }, 400); }

  const messages = body?.messages;
  if (!Array.isArray(messages) || messages.length === 0) {
    return json({ error: 'Messages must be a non-empty array' }, 400);
  }

  const systemText = messages
    .filter((m) => m && m.role === 'system')
    .map((m) => String(m.content || ''))
    .filter(Boolean)
    .join('\n\n');

  const contents = [];
  for (const message of messages) {
    if (!message || !['user', 'assistant'].includes(message.role)) continue;
    const text = String(message.content || '').trim();
    if (!text) continue;
    const role = message.role === 'assistant' ? 'model' : 'user';
    const previous = contents[contents.length - 1];
    if (previous && previous.role === role) previous.parts[0].text += '\n\n' + text;
    else contents.push({ role, parts: [{ text }] });
  }
  while (contents.length && contents[0].role !== 'user') contents.shift();
  if (!contents.length) return json({ error: 'No valid user messages provided' }, 400);

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        ...(systemText ? { systemInstruction: { parts: [{ text: systemText }] } } : {}),
        contents,
        generationConfig: { temperature: 0.7, maxOutputTokens: 600 }
      })
    });
    const data = await response.json();
    if (!response.ok) {
      console.error('Gemini API error:', data);
      return json({ error: data?.error?.message || 'Gemini API request failed' }, response.status);
    }
    const answer = (data?.candidates?.[0]?.content?.parts || [])
      .map((part) => part.text || '').join('').trim();
    if (!answer) return json({ error: 'Gemini returned an empty response' }, 502);
    return json({ choices: [{ message: { role: 'assistant', content: answer } }] });
  } catch (error) {
    console.error('Gemini request failed:', error);
    return json({ error: 'Internal server error' }, 500);
  }
}
