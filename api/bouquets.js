module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'method_not_allowed' });
  }

  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const supabaseKey = process.env.SUPABASE_ANON_KEY?.trim();

  if (!supabaseUrl || !supabaseKey) {
    return res.status(500).json({ error: 'server_misconfigured' });
  }

  try {
    const dbRes = await fetch(
      `${supabaseUrl}/rest/v1/bouquets?select=*&order=created_at.desc&limit=20`,
      {
        headers: {
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`,
        },
      }
    );

    if (!dbRes.ok) {
      return res.status(502).json({ error: 'db_error' });
    }

    const bouquets = await dbRes.json();
    return res.status(200).json({ bouquets });
  } catch {
    return res.status(502).json({ error: 'db_unreachable' });
  }
};
