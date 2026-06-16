// Serverless function for Vercel to proxy Gemini API requests and protect the API key.
export default async function handler(req, res) {
    // Enable CORS
    res.setHeader('Access-Control-Allow-Credentials', true);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
    res.setHeader(
        'Access-Control-Allow-Headers',
        'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
    );

    if (req.method === 'OPTIONS') {
        res.status(200).end();
        return;
    }

    if (req.method !== 'POST') {
        return res.status(405).json({ error: { message: 'Method Not Allowed' } });
    }

    try {
        const { text } = req.body;
        if (!text) {
            return res.status(400).json({ error: { message: 'No text provided for summarization' } });
        }

        const apiKey = process.env.PAGEFLOW_GEMINI_API_KEY || process.env.GEMINI_API_KEY;
        if (!apiKey) {
            return res.status(500).json({ error: { message: 'Gemini API key is not configured on Vercel environment variables.' } });
        }

        const model = "gemini-2.5-flash";
        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
        
        const payload = {
            contents: [{
                parts: [{
                    text: `You are a helpful reading assistant inside a PDF reader app. Summarize the following text into 3-5 concise bullet points. Be clear and direct.\n\nText:\n${text.substring(0, 12000)}`
                }]
            }],
            generationConfig: {
                temperature: 0.3,
                maxOutputTokens: 400
            }
        };

        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        const responseText = await response.text();
        let data;
        try {
            data = JSON.parse(responseText);
        } catch (jsonErr) {
            console.error('[Gemini API Serverless] non-JSON response:', responseText);
            return res.status(502).json({ error: { message: `Gemini API returned invalid JSON from Google. HTTP ${response.status}` } });
        }

        if (!response.ok) {
            console.error('[Gemini API Serverless] error response:', response.status, data);
            return res.status(response.status).json(data);
        }

        return res.status(200).json(data);

    } catch (err) {
        console.error('[Gemini API Serverless] server error:', err);
        return res.status(500).json({ error: { message: err.message || 'Internal Server Error' } });
    }
}
