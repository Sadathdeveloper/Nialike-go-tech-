module.exports = async (req, res) => {
  if (req.method === 'GET') {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];
    const MY_TOKEN = process.env.WA_VERIFY_TOKEN || process.env.WHATSAPP_VERIFY_TOKEN || 'mwaliko123';
    if (mode === 'subscribe' && token === MY_TOKEN) return res.status(200).send(challenge);
    return res.status(403).send('Forbidden');
  }

  if (req.method === 'POST') {
    try {
      const msg = req.body?.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
      if (msg) {
        const from = String(msg.from || '');
        const text = String(
          msg.button?.text || msg.button?.payload ||
          msg.interactive?.button_reply?.title || msg.interactive?.button_reply?.id ||
          msg.text?.body || ''
        ).toLowerCase();

        let rsvp = null;
        if (text.includes('nitashiriki') || text.includes('nitakuja')) rsvp = 'yes';
        if (text.includes('udhuru') || text.includes('sitakuja')) rsvp = 'no';

        if (rsvp && from) {
          const URL = process.env.SUPABASE_URL;
          const KEY = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY;
          const base = URL.replace(/\/$/, '') + '/rest/v1/portal_data';
          const headers = { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' };

          const r = await fetch(base + '?id=eq.1&select=data', { headers });
          const j = await r.json();
          const data = j?.[0]?.data;

          if (data?.guests) {
            const tail = from.slice(-9);
            const g = data.guests.find(x => String(x.phone || '').replace(/\D/g, '').slice(-9) === tail);
            if (g) {
              g.rsvp = rsvp;
              g.rsvpAt = new Date().toISOString();
              await fetch(base, {
                method: 'POST',
                headers: { ...headers, Prefer: 'resolution=merge-duplicates' },
                body: JSON.stringify({ id: 1, data })
              });
            }
          }
        }
      }
    } catch (e) { console.log('WEBHOOK ERROR', e.message); }
    return res.status(200).send('OK');
  }

  return res.status(405).send('Method Not Allowed');
};