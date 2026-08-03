module.exports = async function handler(req, res) {
  const { url } = req.query || {};

  if (typeof url !== 'string' || !/^https:\/\//.test(url)) {
    return res.status(400).json({ error: 'invalid_url' });
  }

  try {
    const imgRes = await fetch(url);
    if (!imgRes.ok) {
      return res.status(502).json({ error: 'image_unreachable' });
    }

    const contentType = imgRes.headers.get('content-type') || 'image/png';
    const ext = contentType.includes('jpeg') ? 'jpg' : contentType.split('/')[1] || 'png';
    const buffer = Buffer.from(await imgRes.arrayBuffer());

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="buket-${Date.now()}.${ext}"`);
    return res.status(200).send(buffer);
  } catch {
    return res.status(502).json({ error: 'download_failed' });
  }
};
