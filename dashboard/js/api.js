// Talks to the database as the signed-in person, over plain fetch: sign-in, functions and photos. What someone may do is decided
// there (gym_role), never here.
const { url, key } = window.CLIMBPALS ?? {};
const STORE = 'climbpals-gym-session';

let session = read();
const listeners = new Set();
function read() { try { return JSON.parse(localStorage.getItem(STORE)); } catch { return null; } }
function keep(s) {
  const was = session?.user?.id;
  session = s;
  if (s) localStorage.setItem(STORE, JSON.stringify(s)); else localStorage.removeItem(STORE);
  if (s?.user?.id !== was) listeners.forEach((f) => f(s));   // a renewed sign-in is still the same person
}
// Signed in or out in another tab.
addEventListener('storage', (e) => { if (e.key === STORE) { const was = session?.user?.id; session = read(); if (session?.user?.id !== was) listeners.forEach((f) => f(session)); } });
export const onSession = (f) => listeners.add(f);
export const me = () => session?.user ?? null;

const took = (r) => ({ access: r.access_token, refresh: r.refresh_token, until: Date.now() + r.expires_in * 1000, user: { id: r.user.id, email: r.user.email } });
async function call(path, { method = 'POST', body, token, headers } = {}) {
  let res;
  try {
    res = await fetch(url + path, { method, headers: { apikey: key, Authorization: `Bearer ${token ?? key}`, ...(body && !(body instanceof Blob) ? { 'Content-Type': 'application/json' } : {}), ...headers },
      body: body instanceof Blob ? body : body ? JSON.stringify(body) : undefined });
  } catch { return { error: { offline: true, message: 'offline' } }; }
  const data = await res.json().catch(() => null);
  return res.ok ? { data } : { error: { status: res.status, code: data?.error_code ?? data?.code, message: data?.msg ?? data?.message ?? '' } };
}

/** A code by email. Whether an email has an account is never said. */
export async function sendCode(email, first = false) {
  const { error } = await call('/auth/v1/otp', { body: { email: email.trim(), create_user: first } });   // `first`: from our "your gym is ready" email, when there may be no account yet
  if (!error || error.code === 'otp_disabled' || error.code === 'user_not_found') return null;
  return error.offline ? OFFLINE : error.status === 429 ? 'Wait a minute before asking for another code.' : 'That didn’t work. Check the email and try again.';
}
export const checkCode = (email, token) => enter('/auth/v1/verify', { type: 'email', email: email.trim(), token: token.replace(/\D/g, '') }, 'That code isn’t right, or it’s too old.');
export const checkPassword = (email, password) => enter('/auth/v1/token?grant_type=password', { email: email.trim(), password }, 'That email and password don’t match.');
async function enter(path, body, wrong) {
  const { data, error } = await call(path, { body });
  if (error) return error.offline ? OFFLINE : error.status === 429 ? 'Too many tries. Wait a minute.' : wrong;
  keep(took(data));
  return null;
}
export async function signOut() {
  const t = session?.access;
  keep(null);
  if (t) await call('/auth/v1/logout?scope=local', { token: t });
}

const OFFLINE = 'Check your connection and try again.';
// One refresh at a time, in every tab: a refresh token works once.
let refreshing;
const locked = (f) => (navigator.locks ? navigator.locks.request(STORE, f) : f());
function fresh() {
  if (!session) return null;
  if (session.until - Date.now() > 60e3) return session.access;
  return refreshing ??= locked(async () => {
    const now = read();
    if (!now) { keep(null); return null; }
    if (now.until - Date.now() > 60e3) { session = now; return now.access; }
    const { data, error } = await call('/auth/v1/token?grant_type=refresh_token', { body: { refresh_token: now.refresh } });
    if (data) { keep(took(data)); return session.access; }
    if (error.offline || error.status >= 500 || error.status === 429) return now.access;
    keep(null);
    return null;
  }).finally(() => { refreshing = null; });
}

const SAYS = {
  draft_changed: 'This wall was changed on another phone or computer. Load the page again to see it.',
  climb_gone: 'This climb is gone. Load the page again.', gym_unavailable: 'This gym isn’t on ClimbPals.', gym_has_owner: 'Someone already runs this page. Sign in with the gym’s account, or write to climbpalsapp@gmail.com.', already_yours: 'You’re already on this gym’s team.',
  claim_invalid: 'Add your job and a work email.', claim_gone: 'This request is answered already. Load the page again.', time_taken: 'There’s another call at that time.', time_missing: 'Pick a time first.', hours_invalid: 'Each time needs an end after its start.',
  username_taken: 'That username is taken.', name_reserved: 'That name can’t be used here. Use your gym’s name.', birthday_invalid: 'That birthday doesn’t look right.', birthday_required: 'Add your birthday.', slow_down: 'That’s a lot in one day. Try again tomorrow.', too_few_away: 'Fewer than 5 people have been away for a month. Send it to everyone, or post it without notifying.', notified_enough: 'You’ve notified everyone today. You can still post without notifying.',
  not_gym_staff: 'This account can’t do that here.', post_invalid: 'Add a title of 2 to 80 characters.', event_time: 'Pick a start in the future, and an end after it.', wall_exists: 'You already have a wall with that name.',
  wall_missing: 'That wall is gone. Load the page again.', wall_has_history: 'People have logged climbs here, so the wall stays. Reset it to take its climbs down.', too_many_walls: 'You can have up to 60 walls.',
  area_invalid: 'Give that part a name of up to 30 characters.', too_many_areas: 'A gym can have up to 12 parts.',
  shape_invalid: 'That size can’t be right.', holds_invalid: 'The 3D view didn’t save.',
  colors_invalid: 'Every colour needs a grade, easiest first.',
  climbs_invalid: 'Every climb needs a grade and a colour.', too_many_climbs: 'You can have up to 1,000 climbs up at once.', photo_missing: 'The picture didn’t upload. Pick it again.', instagram_invalid: 'That Instagram name doesn’t look right.',
  website_invalid: 'That website doesn’t look right.', too_long: 'That’s too long.', name_invalid: 'Give it a name of up to 40 characters.', person_missing: 'No one on ClimbPals has that username.', last_owner: 'A gym needs an owner. Make someone else the owner first.',
  team_full: 'A team can have up to 50 people.', setup_required: 'Finish setting up your account in the ClimbPals app first.',
};
export const says = (e) => (e?.offline ? OFFLINE : SAYS[e?.message] ?? 'That didn’t work. Try again.');

/** Calls a database function. Gives back what it returns, or throws something with words to show (`says`). */
export async function rpc(name, args = {}) {
  const token = await fresh();
  if (!token) throw Object.assign(new Error('signed out'), { says: 'Sign in again.' });
  const { data, error } = await call(`/rest/v1/rpc/${name}`, { token, body: args });
  if (error?.status === 401) keep(null);
  if (error) throw Object.assign(new Error(error.message), { says: says(error), offline: error.offline });
  return data;
}

/** Takes a picture away for good. What used it is gone already, so a miss is only a file left over. */
export const dropPhoto = async (k) => { if (k) await call(`/storage/v1/object/gym-photos/${k}`, { method: 'DELETE', token: await fresh() }); };
export const photoUrl = (k) => (k ? `${url}/storage/v1/object/public/gym-photos/${k}` : null);
export const avatarUrl = (k) => (k ? `${url}/storage/v1/object/public/avatars/${k}` : null);
/** Logos show in a circle. One that's wide, tall or see-through gets a ground of its own and fits inside it whole; a full square one stays as it is. */
function inCircle(cv) {
  const c = cv.getContext('2d'), { width: w, height: h } = cv, px = c.getImageData(0, 0, w, h).data, at = (x, y) => px.subarray((y * w + x) * 4, (y * w + x) * 4 + 4);
  const corner = at(0, 0), clear = corner[3] < 250, square = Math.abs(w - h) <= Math.max(w, h) * 0.04;
  if (!clear && square) return;
  let light = 0, n = 0;
  if (clear) for (let i = 0; i < px.length; i += 64) if (px[i + 3] > 128) { light += px[i] * .3 + px[i + 1] * .59 + px[i + 2] * .11; n++; }
  const art = document.createElement('canvas'); art.width = w; art.height = h; art.getContext('2d').drawImage(cv, 0, 0);
  const side = 512, k = square ? side * .78 / w : side * .94 / Math.hypot(w, h);
  cv.width = cv.height = side;
  c.fillStyle = clear ? (n && light / n > 170 ? '#141416' : '#fff') : `rgb(${corner[0]},${corner[1]},${corner[2]})`; c.fillRect(0, 0, side, side);
  c.drawImage(art, (side - w * k) / 2, (side - h * k) / 2, w * k, h * k);
}
/** Makes a picture small enough and without its hidden details (where it was taken), then uploads it. */
export async function upload(gym, file, name) {
  const logo = name === 'logo', side = logo ? 512 : 1600;
  let pic;
  try { pic = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { throw Object.assign(new Error('photo'), { says: 'That picture can’t be opened here. Use a JPEG or PNG.' }); }
  const k = Math.min(1, side / Math.max(pic.width, pic.height)), cv = document.createElement('canvas');
  cv.width = Math.round(pic.width * k); cv.height = Math.round(pic.height * k);
  cv.getContext('2d').drawImage(pic, 0, 0, cv.width, cv.height); pic.close();
  if (logo) inCircle(cv);
  const type = logo ? 'image/png' : 'image/jpeg', blob = await new Promise((r) => cv.toBlob(r, type, 0.86));
  const path = `${gym}/${name}-${Date.now()}.${logo ? 'png' : 'jpg'}`;
  const { error } = await call(`/storage/v1/object/gym-photos/${path}`, { token: await fresh(), body: blob, headers: { 'Content-Type': type, 'cache-control': 'max-age=31536000' } });
  if (error) throw Object.assign(new Error('photo'), { says: error.offline ? OFFLINE : 'The picture didn’t upload. Try again.' });
  return path;
}
