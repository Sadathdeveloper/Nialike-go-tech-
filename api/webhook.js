module.exports = async (req, res) => {
  // 1. VERIFICATION - Meta inapotuma GET
  if (req.method === 'GET') {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    const MY_TOKEN = process.env.WA_VERIFY_TOKEN || process.env.WHATSAPP_VERIFY_TOKEN || 'mwaliko123';

    if (mode === 'subscribe' && token === MY_TOKEN) {
      return res.status(200).send(challenge);
    } else {
      return res.status(403).send('Forbidden');
    }
  }

  // 2. MESSAGES - WhatsApp inapotuma POST
  if (req.method === 'POST') {
    console.log('Message received:', JSON.stringify(req.body));
    return res.status(200).send('OK');
  }

  return res.status(405).send('Method Not Allowed');
};