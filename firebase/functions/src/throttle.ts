import { createHash } from 'node:crypto';
import { FieldValue, Timestamp, type Firestore } from 'firebase-admin/firestore';

/**
 * Hourly limits on the no-sign-in function, in throttle/{doc}:
 *
 *   - lookup: letter codes that matched nothing. A code is one of about a
 *     billion, so even the overall limit can't find someone else's letter.
 *   - submit: new letters, so nobody can flood HR's list.
 *
 * Each is counted twice: per internet address, so one script trying codes is
 * stopped without stopping everyone else, and for everyone together, so many
 * addresses at once still hit a ceiling. An office shares one address, which
 * is why the per-address limit is still far above what people typing codes
 * wrong ever reach. Addresses are kept only as a hash, for an hour or two.
 */
export const HOURLY: Readonly<Record<Kind, { perAddress: number; everyone: number }>> = {
  lookup: { perAddress: 60, everyone: 1000 },
  submit: { perAddress: 30, everyone: 500 },
};

export type Kind = 'lookup' | 'submit';

const REFUSALS: Readonly<Record<Kind, string>> = {
  lookup: 'Too many wrong letter codes were tried in the last hour. Try again later, or ask HR.',
  submit: 'Too many letters were sent in the last hour. Try again later, or ask HR.',
};

/** yyyy-mm-ddThh in UTC: one counter per hour. */
const hourOf = (now: Date) => now.toISOString().slice(0, 13);

/** The address as a short hash, never the address itself. */
function addressKey(address: string): string {
  return createHash('sha256').update(address).digest('hex').slice(0, 16);
}

function docsOf(fs: Firestore, kind: Kind, address: string | null, now: Date) {
  const col = fs.collection('throttle');
  const hour = hourOf(now);
  return {
    everyone: col.doc(`${kind}-${hour}`),
    address: address ? col.doc(`${kind}-${hour}-${addressKey(address)}`) : null,
  };
}

/** Why this kind of call from this address is refused right now, or null. */
export async function throttled(fs: Firestore, kind: Kind, address: string | null, now: Date): Promise<string | null> {
  const docs = docsOf(fs, kind, address, now);
  const [everyone, mine] = await Promise.all([docs.everyone.get(), docs.address?.get()]);
  const over = (snap: typeof everyone | undefined, limit: number) => {
    const count = snap?.get('count');
    return typeof count === 'number' && count >= limit;
  };
  return over(everyone, HOURLY[kind].everyone) || over(mine, HOURLY[kind].perAddress) ? REFUSALS[kind] : null;
}

/** Counts one call. `expireAt` lets a Firestore TTL policy delete old hours, if one is set up. */
export async function count(fs: Firestore, kind: Kind, address: string | null, now: Date): Promise<void> {
  const docs = docsOf(fs, kind, address, now);
  const data = { count: FieldValue.increment(1), expireAt: Timestamp.fromMillis(now.getTime() + 2 * 86_400_000) };
  await Promise.all([docs.everyone.set(data, { merge: true }), docs.address?.set(data, { merge: true })]);
}
