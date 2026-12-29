const CREDS_KEY = 'ssmpl-2026-admin-creds-v1';
const SESSION_KEY = 'ssmpl-2026-admin-session-v1';
const LOCKOUT_KEY = 'ssmpl-2026-admin-lockout-v1';

export interface StoredAdminCreds {
  username: string;
  salt: string;
  passwordHash: string;
}

const DEFAULT_USERNAME = 'admin';
const DEFAULT_PASSWORD_PLAINTEXT = 'ssmpl2026';

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function randomSalt(): string {
  const arr = new Uint8Array(16);
  crypto.getRandomValues(arr);
  return bytesToHex(arr);
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  const enc = new TextEncoder();
  const data = enc.encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return bytesToHex(new Uint8Array(digest));
}

export async function ensureAdminCreds(): Promise<StoredAdminCreds> {
  try {
    const raw = localStorage.getItem(CREDS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoredAdminCreds;
      if (parsed.username && parsed.salt && parsed.passwordHash) return parsed;
    }
  } catch {
    // ignore storage errors
  }

  const salt = randomSalt();
  const passwordHash = await hashPassword(DEFAULT_PASSWORD_PLAINTEXT, salt);
  const initial: StoredAdminCreds = {
    username: DEFAULT_USERNAME,
    salt,
    passwordHash,
  };
  try {
    localStorage.setItem(CREDS_KEY, JSON.stringify(initial));
  } catch {
    // ignore
  }
  return initial;
}

export function getAdminLockoutState(): { attempts: number; lockedUntil: number } {
  try {
    const raw = localStorage.getItem(LOCKOUT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { attempts: number; lockedUntil: number };
      return {
        attempts: parsed.attempts ?? 0,
        lockedUntil: parsed.lockedUntil ?? 0,
      };
    }
  } catch {
    // ignore
  }
  return { attempts: 0, lockedUntil: 0 };
}

function setAdminLockoutState(attempts: number, lockedUntil: number) {
  try {
    localStorage.setItem(LOCKOUT_KEY, JSON.stringify({ attempts, lockedUntil }));
  } catch {
    // ignore
  }
}

export async function verifyAdminLogin(
  username: string,
  password: string
): Promise<{ ok: boolean; error?: string; lockedSeconds?: number }> {
  const lock = getAdminLockoutState();
  const now = Date.now();
  if (lock.lockedUntil > now) {
    const secs = Math.ceil((lock.lockedUntil - now) / 1000);
    return { ok: false, error: `Too many failed attempts. Try again in ${secs}s.`, lockedSeconds: secs };
  }

  const creds = await ensureAdminCreds();
  const cleanUser = username.trim().toLowerCase();
  const candidateHash = await hashPassword(password, creds.salt);

  if (cleanUser === creds.username.toLowerCase() && candidateHash === creds.passwordHash) {
    setAdminLockoutState(0, 0);
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({ username: creds.username, at: now }));
    } catch {
      // ignore
    }
    return { ok: true };
  }

  const nextAttempts = lock.attempts + 1;
  if (nextAttempts >= 5) {
    const lockedUntil = now + 30_000;
    setAdminLockoutState(0, lockedUntil);
    return { ok: false, error: 'Too many failed attempts. Locked for 30 seconds.', lockedSeconds: 30 };
  }
  setAdminLockoutState(nextAttempts, 0);
  return { ok: false, error: `Invalid username or password (${5 - nextAttempts} tries left).` };
}

export function isAdminAuthenticated(): boolean {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return Boolean(raw);
  } catch {
    return false;
  }
}

export function getAdminSessionUser(): string | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { username?: string };
    return parsed.username ?? null;
  } catch {
    return null;
  }
}

export function logoutAdmin(): void {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

export async function updateAdminCredentials(
  currentPassword: string,
  newUsername: string,
  newPassword: string
): Promise<{ ok: boolean; error?: string }> {
  const creds = await ensureAdminCreds();
  const checkHash = await hashPassword(currentPassword, creds.salt);
  if (checkHash !== creds.passwordHash) {
    return { ok: false, error: 'Current password is incorrect.' };
  }
  if (!newUsername.trim() || newUsername.trim().length < 3) {
    return { ok: false, error: 'Username must be at least 3 characters.' };
  }
  if (newPassword.length < 6) {
    return { ok: false, error: 'New password must be at least 6 characters.' };
  }
  const salt = randomSalt();
  const passwordHash = await hashPassword(newPassword, salt);
  const next: StoredAdminCreds = {
    username: newUsername.trim(),
    salt,
    passwordHash,
  };
  try {
    localStorage.setItem(CREDS_KEY, JSON.stringify(next));
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ username: next.username, at: Date.now() }));
  } catch {
    return { ok: false, error: 'Could not save credentials in browser storage.' };
  }
  return { ok: true };
}
