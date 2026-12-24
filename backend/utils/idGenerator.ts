/**
 * ID and Token Generator Utilities for WAITWISE
 */

/**
 * ID and Token Generator Utilities for WAITWISE
 */

export interface TrackingPayloadData {
  token: string;
  name: string;
  department: string;
  age?: number;
  createdAt?: number;
}

/**
 * Encodes minimal, non-sensitive demo patient metadata into a URL-safe tracking ID.
 * Excludes full phone numbers, addresses, and clinical diagnoses for privacy.
 */
export function encodeTrackingPayload(data: TrackingPayloadData): string {
  const salt = Math.random().toString(36).substring(2, 6);
  const payload = {
    s: salt,
    t: data.token,
    n: data.name,
    d: data.department,
    a: typeof data.age === 'number' ? data.age : 30,
    c: typeof data.createdAt === 'number' ? data.createdAt : Date.now(),
  };

  const json = JSON.stringify(payload);
  const utf8Bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < utf8Bytes.length; i++) {
    binary += String.fromCharCode(utf8Bytes[i]);
  }

  const base64 = btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  return `trk_${base64}`;
}

/**
 * Decodes a self-contained tracking ID into patient demo metadata.
 * Returns null if the tracking ID is invalid or cannot be decoded.
 */
export function decodeTrackingPayload(trackingId: string): {
  token: string;
  name: string;
  department: string;
  age: number;
  createdAt: number;
} | null {
  if (!trackingId || !trackingId.startsWith('trk_')) {
    return null;
  }

  try {
    const base64url = trackingId.substring(4);
    if (!base64url || base64url.length < 16) {
      return null;
    }

    let base64 = base64url.replace(/-/g, '+').replace(/_/g, '/');
    while (base64.length % 4) {
      base64 += '=';
    }

    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    const json = new TextDecoder().decode(bytes);
    const data = JSON.parse(json);

    if (
      data &&
      typeof data.t === 'string' &&
      typeof data.n === 'string' &&
      typeof data.d === 'string'
    ) {
      return {
        token: data.t,
        name: data.n,
        department: data.d,
        age: typeof data.a === 'number' ? data.a : 30,
        createdAt: typeof data.c === 'number' ? data.c : Date.now(),
      };
    }

    return null;
  } catch {
    return null;
  }
}

export function generateTrackingId(patientData?: TrackingPayloadData): string {
  if (patientData) {
    return encodeTrackingPayload(patientData);
  }

  // 12-character url-safe pseudo-random string
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let result = 'trk_';
  for (let i = 0; i < 10; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 7)}`;
}

export function formatTokenNumber(num: number, prefix = 'A'): string {
  const padded = num.toString().padStart(3, '0');
  return `${prefix}${padded}`;
}

export function parseTokenNumber(token: string): number {
  const numStr = token.replace(/^[A-Z]+/, '');
  const parsed = parseInt(numStr, 10);
  return isNaN(parsed) ? 0 : parsed;
}

