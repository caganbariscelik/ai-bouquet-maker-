const FAL_ENDPOINT = 'https://fal.run/fal-ai/flux/schnell';

const FLOWER_EN = {
  'Gül': 'roses',
  'Lale': 'tulips',
  'Papatya': 'daisies',
  'Ayçiçeği': 'sunflowers',
  'Lavanta': 'lavender',
  'Zambak': 'lilies',
  'Orkide': 'orchids',
  'Şakayık': 'peonies',
  'Karanfil': 'carnations',
  'Sümbül': 'hyacinths',
  'Nergis': 'daffodils',
  'Menekşe': 'violets',
  'Gardenya': 'gardenias',
  'Yasemin': 'jasmine',
  'Beyaz gül': 'white roses',
  'Kır çiçekleri': 'wildflowers',
};

const STYLE_EN = {
  'Zarif': 'elegant',
  'Renkli': 'colorful',
  'Minimal': 'minimal',
  'Romantik': 'romantic',
  'Doğal': 'natural',
  'Lüks': 'luxurious',
  'Vintage': 'vintage',
};

const MAX_TEXT_LENGTH = 300;

function buildPrompt({ reason, description, flowers, style }) {
  const flowerNames = flowers.map((f) => FLOWER_EN[f]).join(', ');
  const styleName = STYLE_EN[style];
  return `Create a beautiful flower bouquet for a mother. Include ${flowerNames}. ` +
    `The bouquet should feel ${description}. Style: ${styleName}. ` +
    `Reason for the gift: ${reason}. ` +
    `Make it visually pleasing, professionally arranged, detailed, soft lighting, ` +
    `high-quality floral composition, photorealistic.`;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'method_not_allowed' });
  }

  const { reason, description, flowers, style } = req.body || {};

  if (typeof reason !== 'string' || !reason.trim() || reason.length > MAX_TEXT_LENGTH) {
    return res.status(400).json({ error: 'invalid_reason' });
  }
  if (typeof description !== 'string' || !description.trim() || description.length > MAX_TEXT_LENGTH) {
    return res.status(400).json({ error: 'invalid_description' });
  }
  if (!Array.isArray(flowers) || flowers.length === 0 || !flowers.every((f) => FLOWER_EN[f])) {
    return res.status(400).json({ error: 'invalid_flowers' });
  }
  if (typeof style !== 'string' || !STYLE_EN[style]) {
    return res.status(400).json({ error: 'invalid_style' });
  }

  const falKey = process.env.FAL_KEY?.trim();
  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const supabaseKey = process.env.SUPABASE_ANON_KEY?.trim();

  if (!falKey || !supabaseUrl || !supabaseKey) {
    return res.status(500).json({ error: 'server_misconfigured' });
  }

  const prompt = buildPrompt({ reason, description, flowers, style });

  let imageUrl;
  try {
    const falRes = await fetch(FAL_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Key ${falKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ prompt }),
    });

    if (!falRes.ok) {
      return res.status(502).json({ error: 'fal_error' });
    }

    const falData = await falRes.json();
    imageUrl = falData.images?.[0]?.url;

    if (!imageUrl) {
      return res.status(502).json({ error: 'fal_no_image' });
    }
  } catch (err) {
    return res.status(502).json({ error: 'fal_unreachable', debug: String(err && err.message) });
  }

  const record = {
    recipient: 'Annem',
    reason,
    description,
    flowers,
    style,
    image_url: imageUrl,
  };

  let saved = true;
  let savedRecord = { ...record, created_at: new Date().toISOString() };

  try {
    const dbRes = await fetch(`${supabaseUrl}/rest/v1/bouquets`, {
      method: 'POST',
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      },
      body: JSON.stringify(record),
    });

    if (dbRes.ok) {
      const [inserted] = await dbRes.json();
      if (inserted) savedRecord = inserted;
    } else {
      saved = false;
    }
  } catch {
    saved = false;
  }

  return res.status(200).json({ bouquet: savedRecord, saved });
};
