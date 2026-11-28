const encoder = new TextEncoder();
const decoder = new TextDecoder();
function encode(bytes) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
}
function decode(text) {
  return Uint8Array.from(atob(text.replaceAll('-','+').replaceAll('_','/')), c=>c.charCodeAt(0));
}
export class ApiError extends Error {
  constructor(status,message) { super(message); this.status=status; }
}
export function assert(ok,status,message) { if (!ok) throw new ApiError(status,message); }
function key(secret) {
  if (!secret) throw new Error('Missing signing secret');
  return crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
}
export async function sign(data,secret,seconds) {
  const payload=encode(encoder.encode(JSON.stringify({...data,exp:Date.now()+seconds*1000})));
  const signature=await crypto.subtle.sign('HMAC',await key(secret),encoder.encode(payload));
  return payload+'.'+encode(signature);
}
export async function verify(token,secret) {
  if (!token || token.length>4096) return null;
  const signingKey=await key(secret);
  try {
    const [payload,signature,...rest]=token.split('.');
    if (rest.length || !await crypto.subtle.verify('HMAC',signingKey,decode(signature),encoder.encode(payload))) return null;
    const data=JSON.parse(decoder.decode(decode(payload)));
    return data.exp>Date.now()?data:null;
  } catch { return null; }
}
const iterations=100000;
async function derive(password,salt) {
  const material=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveBits']);
  return encode(await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations,hash:'SHA-256'},material,256));
}
export async function passwordHash(password) {
  const salt=crypto.getRandomValues(new Uint8Array(16));
  return encode(salt)+'.'+await derive(password,salt);
}
export async function matches(password,hash) {
  const [salt,value]=hash.split('.');
  return constantEqual(await derive(password,decode(salt)),value);
}
export function constantEqual(a,b) {
  if (a.length!==b.length) return false;
  let diff=0;
  for (let i=0;i<a.length;i++) diff|=a.charCodeAt(i)^b.charCodeAt(i);
  return diff===0;
}
export function sessionCookie(value,age) {
  return 'cau_session='+value+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+age;
}
export async function identity(request,env) {
  const token=request.headers.get('Cookie')?.match(/(?:^|;\s*)cau_session=([^;]+)/)?.[1];
  const data=await verify(token,env.SIGNING_SECRET);
  return data?.kind==='session'?data:null;
}

