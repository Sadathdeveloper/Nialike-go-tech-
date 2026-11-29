export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-pin, x-portal-key');
  if (req.method === 'OPTIONS') return res.status(200).end();
  try {
    const URL = process.env.SUPABASE_URL;
    const KEY = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY;
    if (!URL || !KEY) return res.status(200).json({ empty: true, error: 'ENV_MISSING' });
    const base = URL.replace(/\/$/, '') + '/rest/v1/portal_data';
    const headers = { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json', Prefer: 'return=representation' };
    const pin = String(req.headers['x-pin'] || '');
    let row = null;
    try {
      const r = await fetch(base + '?id=eq.1&select=data', { headers });
      const j = await r.json();
      if (Array.isArray(j) && j[0]) row = j[0];
    } catch (e) {}
    const data = row?.data || { users: [], events: [], guests: [], scans: [], orders: [] };
    if (req.method === 'GET') {
      if (!data.users?.length) return res.status(200).json({ empty: true, data, me: null });
      if (!pin) return res.status(401).json({ error: 'PIN inahitajika' });
      const me = data.users.find(u => String(u.pin) === pin);
      if (!me) return res.status(401).json({ error: 'PIN si sahihi' });
      return res.status(200).json({ empty: false, data, me: { id: me.id, name: me.name, role: me.role } });
    }
    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
      const ops = body.ops || [];
      const hasAdmin = (data.users || []).some(u => u.role === 'admin');
      if (hasAdmin && !pin) return res.status(401).json({ error: 'PIN inahitajika' });
      if (hasAdmin && !data.users.some(u => String(u.pin) === pin)) return res.status(401).json({ error: 'PIN si sahihi' });
      let newData = JSON.parse(JSON.stringify(data));
      for (const op of ops) {
        if (op.t === 'import' && op.data) newData = op.data;
        if (op.t === 'put' && op.c && op.v) {
          newData[op.c] = newData[op.c] || [];
          const i = newData[op.c].findIndex(x => x.id === op.v.id);
          if (i >= 0) newData[op.c][i] = op.v; else newData[op.c].push(op.v);
        }
        if (op.t === 'del' && op.c) newData[op.c] = (newData[op.c] || []).filter(x => x.id !== op.id);
        if (op.t === 'reset') newData = { users: newData.users, events: [], guests: [], scans: [], orders: [] };
        if (op.t === 'scan' && op.gid) {
          const g = (newData.guests || []).find(x => x.id === op.gid);
          if (g && g.status !== 'in') { g.status = 'in'; g.at = op.at; }
        }
        if (op.t === 'order' && op.v) newData.orders = [op.v, ...(newData.orders || [])];
      }
      const save = await fetch(base, { method: 'POST', headers: { ...headers, Prefer: 'resolution=merge-duplicates,return=representation' }, body: JSON.stringify({ id: 1, data: newData }) });
      if (!save.ok) return res.status(200).json({ error: 'Supabase save failed: ' + (await save.text()).slice(0,200) });
      return res.status(200).json({ ok: true });
    }
    return res.status(200).json({ error: 'Method haijulikani' });
  } catch (e) {
    return res.status(200).json({ empty: true, error: 'SERVER_ERROR: ' + e.message });
  }
}