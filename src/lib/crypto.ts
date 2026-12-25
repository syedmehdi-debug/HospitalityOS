import crypto from 'crypto';

// Derive 32-byte AES-256-GCM key from FIELD_ENCRYPTION_KEY env or ephemeral CSPRNG fallback
const RAW_KEY = process.env['FIELD_ENCRYPTION_KEY']?.trim();
const ENCRYPTION_KEY =
  RAW_KEY && RAW_KEY.length === 64
    ? Buffer.from(RAW_KEY, 'hex')
    : RAW_KEY
      ? crypto.createHash('sha256').update(RAW_KEY).digest()
      : crypto.randomBytes(32);

export function encryptSensitiveField(plaintext: string | null | undefined): string | null {
  if (!plaintext || !plaintext.trim()) return null;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', ENCRYPTION_KEY, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext.trim(), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptSensitiveField(payload: string | null | undefined): string | null {
  if (!payload) return null;
  const parts = payload.split(':');
  if (parts.length !== 3) return null;
  try {
    const [ivHex, tagHex, dataHex] = parts;
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      ENCRYPTION_KEY,
      Buffer.from(ivHex, 'hex')
    );
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataHex, 'hex')),
      decipher.final(),
    ]);
    return decrypted.toString('utf8');
  } catch {
    return null;
  }
}

export function maskSecret(value: string | null | undefined): string {
  if (!value) return '—';
  return `••••${value.slice(-4)}`;
}
