const { setRsvp } = require('./_lib');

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
      console.log('WEBHOOK BODY:', JSON.stringify(req.body));
      const msg = req.body?.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
      const payload = msg?.button?.payload || msg?.interactive?.button_reply?.id || '';
      console.log('PAYLOAD:', payload);
      const [a, ev, gid] = String(payload).split('|');
      if ((a === 'yes' || a === 'no') && ev && gid) await setRsvp(gid, ev, a);
    } catch (e) { console.log('WEBHOOK ERROR', e.message); }
    return res.status(200).send('OK');
  }

  return res.status(405).send('Method Not Allowed');
};