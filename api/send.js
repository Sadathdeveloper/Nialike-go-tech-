/* POST /api/send – inatuma template ya WhatsApp (header ya picha + vitufe) kwa mgeni mmoja */
const { auth, wa } = require('./_lib');

const P = s => String(s == null ? '' : s).replace(/[\r\n\t]+/g, ' ').replace(/ {2,}/g, ' ').trim().slice(0, 900) || '-';
const txt = v => ({ type: 'text', text: P(v) });

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST tu' });
  if (!auth(req)) return res.status(401).json({ error: 'Funguo si sahihi' });
  try {
    const { type, to, guest, event, dr } = req.body || {};
    if (!/^\d{11,15}$/.test(String(to || ''))) throw new Error('Namba si sahihi');
    if (!guest || !event || !dr) throw new Error('Data haijakamilika');
    const site = (process.env.SITE_URL || '').replace(/\/$/, '') || 'https://' + req.headers.host;
    const T = {
      mwaliko: process.env.T_MWALIKO || 'mwaliko_kadi',
      qr: process.env.T_QR || 'mwaliko_qr',
      kumbusho: process.env.T_KUMBUSHO || 'kumbusho',
      asante: process.env.T_ASANTE || 'asante'
    };
    const jina = String(guest.name || '').toUpperCase();
    const title = String(dr.title || '').replace(/\{JINA\}/g, jina);
    let name, comps, img;

    if (type === 'mwaliko') {
      if (!event.card) throw new Error('Tukio halina kadi (picha)');
      name = T.mwaliko;
      comps = [
        { type: 'header', parameters: [{ type: 'image', image: { link: site + '/' + String(event.card).replace(/^\//, '') } }] },
       {
  type: 'body',
  parameters: [
    txt(guest.name),
    txt(dr.body),
    txt([
      dr.map,
      dr.pay && 'Michango: ' + dr.pay,
      dr.close
    ].filter(Boolean).join(' · ') || '-')
  ]
},
        { type: 'button', sub_type: 'quick_reply', index: '0', parameters: [{ type: 'payload', payload: 'yes|' + event.id + '|' + guest.id }] },
        { type: 'button', sub_type: 'quick_reply', index: '1', parameters: [{ type: 'payload', payload: 'no|' + event.id + '|' + guest.id }] }
      ];
    } else if (type === 'qr') {
      name = T.qr;
  // 1. QR ya mgeni
const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(guest.code || guest.id)}`;

// 2. Kadi ya tukio (kutoka Portal)
const cardUrl = event.card?.startsWith('http') ? event.card : `https://${process.env.VERCEL_URL}/${event.card || 'assets/cards/card1.jpg'}`;

// 3. Unganisha Kadi + QR katikati chini kwa Cloudinary (bila sharp)
// Cloudinary inaunganisha picha 2 kuwa 1 kiotomatiki
const qrB64 = Buffer.from(qrUrl).toString('base64').replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const cardEnc = encodeURIComponent(cardUrl);

img = `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD}/image/fetch/w_1080,h_1350,c_fill,l_fetch:${qrB64},w_220,h_220,g_south,y_40/${cardEnc}`;

    comps = [
  {type:'header', parameters:[{type:'image', image:{link: img}}]},
  {type:'body', parameters:[
    {type:'text', text: guest.name || 'Mgeni'},
    {type:'text', text: event.title || 'Harusi'},
    {type:'text', text: event.venue || event.location || 'Kibo Complex Tegeta'},
    {type:'text', text: event.time || event.date || 'Saa 12:00 Jioni'},
    {type:'text', text: event.map || event.locationUrl || 'https://maps.app.goo.gl/placeholder'},
    {type:'text', text: event.phone || '0692081628'}
  ]}
];
    } else if (type === 'kumbusho') {
      name = T.kumbusho;
      comps = [{ type: 'body', parameters: [txt(guest.name), txt(dr.body), txt(dr.map || '-'), txt(dr.close)] }];
    } else if (type === 'asante') {
      name = T.asante;
      comps = [{ type: 'body', parameters: [txt(guest.name), txt(dr.body), txt(dr.close)] }];
    } else throw new Error('Aina ya ujumbe haijulikani');

    const lang = 'en';

const j = await wa({
  to,
  type: 'template',
  template: {
    name,
    language: { code: lang },
    components: comps
  }
});
    res.json({
      ok: true,
      id: j.messages && j.messages[0] && j.messages[0].id
    });

  } catch (e) {
    console.error('SEND API ERROR:', e);

    res.status(500).json({
      error: e.message || 'Hitilafu ya server',
      code: e.code || null
    });
  }
};
