// Online katman. Oda sahibi maçı yürütür ve görüntüsünü "presence" ile yayınlar,
// diğerleri aynı yolla yalnızca tuşlarını gönderir. Sunucu ya da kalıcı kayıt yoktur.
const Ag = (() => {
  let lobby = null, room = null, mine = false, off = [], ad = '';
  const api = { ready: false, isHost: () => mine, code: () => room && room.name.slice(2).toUpperCase(), onLobby() {}, onRoom() {}, onLost() {} };
  const me = () => { const p = room && room.peers().find(q => q.sameTab); return p ? p.peer : null; };
  const good = c => /^[A-Z0-9]{5}$/.test(c);
  api.me = me; api.good = good;
  api.init = async () => {
    try { lobby = window.claude && window.claude.use ? await window.claude.use('room') : null; } catch { lobby = null; }
    if (!lobby) return false; api.ready = true;
    lobby.onPeers(() => api.onLobby(api.rooms()), () => { api.ready = false; api.onLobby([]); if (room) { room = null; api.onLost(); } });
    return true;
  };
  api.rooms = () => { const m = new Map(); if (lobby) for (const p of lobby.peers()) { const r = p.presence.room; if (!p.sameTab && r && typeof r === 'object' && good(String(r.c))) m.set(r.c, { code: r.c, name: String(r.n || 'Oyuncu').slice(0, 14), n: Math.max(1, Math.min(6, r.k | 0)) }); } return [...m.values()].slice(0, 5); };
  async function enter(code, host) {
    await api.leave(); const r = await lobby.join('m-' + code.toLowerCase()); room = r; mine = host;
    if (host) r.presence({ h: 1 });
    off = [r.onPeers(() => room === r && api.onRoom(), () => { if (room === r) { room = null; api.onLost(); } })];
  }
  api.host = async () => { const A = 'ABCDEFGHJKLMNPRSTUVYZ23456789', q = crypto.getRandomValues(new Uint8Array(5)), c = [...q].map(v => A[v % A.length]).join(''); await enter(c, true); return c; };
  api.join = code => enter(code, false);
  api.leave = async () => { off.forEach(f => f()); off = []; const r = room; room = null; mine = false; ad = ''; if (lobby) lobby.presence({ room: null }).catch(() => {}); if (r) { try { await r.leave(); } catch {} } };
  api.advertise = (n, k) => lobby && room && ad !== (ad = api.code() + n + k) && lobby.presence({ room: { c: api.code(), n, k } }).catch(() => {});
  api.send = o => { if (room) room.presence(o).catch(() => {}); };
  api.peers = () => room ? room.peers().filter(p => p.kind !== 'agent') : [];
  api.hostPeer = () => api.peers().filter(p => p.presence.h === 1 && !p.sameTab).sort((a, b) => a.peer < b.peer ? -1 : 1)[0] || null;
  return api;
})();
