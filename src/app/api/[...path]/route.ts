/**
 * `/api/v1/*` relay to the EQUIP API with the signed edge geo headers (see `lib/api-relay.ts`).
 * Runs close to the API (Railway, Singapore). Never cached.
 */
import { relay } from '@/lib/api-relay';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const preferredRegion = 'sin1';

const handle = (req: Request): Promise<Response> =>
  relay(req, {
    upstream: process.env.API_UPSTREAM_ORIGIN,
    secret: process.env.EDGE_HEADER_HMAC_SECRET,
    trustPlatformGeo: process.env.VERCEL === '1',
  });

export { handle as GET, handle as POST, handle as PUT, handle as DELETE };
