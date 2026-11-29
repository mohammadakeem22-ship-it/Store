import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { createServer as createViteServer } from 'vite';

const PORT = 3000;
const ADMIN_EMAIL = 'mohammadakeem22@gmail.com';
const DATA_DIR = path.resolve(process.cwd(), '.data');
const PASSCODE_FILE = path.join(DATA_DIR, 'admin-passcode.hash.json');
const WORKERS_FILE = path.join(DATA_DIR, 'worker-links.json');
const CATALOG_CACHE_FILE = path.join(DATA_DIR, 'catalog-cache.json');
const UNLOCK_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

// Load Firebase projectId from firebase-applet-config.json
function getFirebaseProjectId(): string {
  const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  const raw = fs.readFileSync(cfgPath, 'utf-8');
  const parsed = JSON.parse(raw) as { projectId?: string };
  if (!parsed.projectId) {
    throw new Error('Missing projectId in firebase-applet-config.json');
  }
  return parsed.projectId;
}

const FIREBASE_PROJECT_ID = getFirebaseProjectId();
const FIREBASE_JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
);

const SESSION_SIGNING_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? Buffer.from(process.env.SESSION_SECRET, 'utf-8')
    : crypto.randomBytes(32);

interface StoredPasscodeRecord {
  salt: string;
  hash: string;
  source: 'env' | 'custom';
  updatedAt: string;
}

function hashPasscode(passcode: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function verifyPasscodeHash(candidate: string, record: StoredPasscodeRecord): boolean {
  const { hash } = hashPasscode(candidate, record.salt);
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(record.hash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function getOrInitializePasscodeRecord(): StoredPasscodeRecord {
  ensureDataDir();
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();

  if (fs.existsSync(PASSCODE_FILE)) {
    try {
      const existing = JSON.parse(fs.readFileSync(PASSCODE_FILE, 'utf-8')) as StoredPasscodeRecord;
      if (existing.salt && existing.hash) {
        if (envPasscode && existing.source === 'env' && !verifyPasscodeHash(envPasscode, existing)) {
          const updated = {
            ...hashPasscode(envPasscode),
            source: 'env' as const,
            updatedAt: new Date().toISOString(),
          };
          fs.writeFileSync(PASSCODE_FILE, JSON.stringify(updated, null, 2), { mode: 0o600 });
          return updated;
        }
        return existing;
      }
    } catch {
      // Re-initialize if file is malformed
    }
  }

  const initial = envPasscode || '123321';
  const record: StoredPasscodeRecord = {
    ...hashPasscode(initial),
    source: envPasscode ? 'env' : 'custom',
    updatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(PASSCODE_FILE, JSON.stringify(record, null, 2), { mode: 0o600 });
  return record;
}

function saveCustomPasscode(newPasscode: string): void {
  ensureDataDir();
  const record: StoredPasscodeRecord = {
    ...hashPasscode(newPasscode),
    source: 'custom',
    updatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(PASSCODE_FILE, JSON.stringify(record, null, 2), { mode: 0o600 });
}

interface StoredWorkerLink {
  workerId: string;
  displayName: string;
  stationLabel: string;
  contactInfo: string;
  active: boolean;
  tokenHash: string;
  updatedAt: string;
}

interface CatalogCachePayload {
  categories: unknown[];
  products: unknown[];
  updatedAt: string;
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf-8').digest('hex');
}

function loadWorkerLinks(): Record<string, StoredWorkerLink> {
  ensureDataDir();
  if (!fs.existsSync(WORKERS_FILE)) return {};
  try {
    const raw = JSON.parse(fs.readFileSync(WORKERS_FILE, 'utf-8')) as Record<string, StoredWorkerLink>;
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}

function saveWorkerLinks(map: Record<string, StoredWorkerLink>): void {
  ensureDataDir();
  fs.writeFileSync(WORKERS_FILE, JSON.stringify(map, null, 2), { mode: 0o600 });
}

let catalogMemoryCache: CatalogCachePayload | null = null;

function loadCatalogCache(): CatalogCachePayload {
  if (catalogMemoryCache) return catalogMemoryCache;
  ensureDataDir();
  if (fs.existsSync(CATALOG_CACHE_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(CATALOG_CACHE_FILE, 'utf-8')) as CatalogCachePayload;
      if (Array.isArray(parsed.categories) && Array.isArray(parsed.products)) {
        catalogMemoryCache = parsed;
        return parsed;
      }
    } catch {
      // Ignore malformed cache
    }
  }
  return { categories: [], products: [], updatedAt: '' };
}

function saveCatalogCache(payload: CatalogCachePayload): void {
  catalogMemoryCache = payload;
  ensureDataDir();
  fs.writeFileSync(CATALOG_CACHE_FILE, JSON.stringify(payload), { mode: 0o600 });
}

function findWorkerByToken(rawToken: string): StoredWorkerLink | null {
  if (!rawToken || rawToken.length < 16 || rawToken.length > 128) return null;
  const candidateHash = Buffer.from(sha256Hex(rawToken), 'hex');
  const workers = loadWorkerLinks();

  let matched: StoredWorkerLink | null = null;
  for (const record of Object.values(workers)) {
    if (!record.tokenHash || record.tokenHash.length !== 64) continue;
    const storedBuf = Buffer.from(record.tokenHash, 'hex');
    if (storedBuf.length === candidateHash.length && crypto.timingSafeEqual(storedBuf, candidateHash)) {
      matched = record;
    }
  }
  return matched;
}

interface UnlockTokenPayload {
  uid: string;
  email: string;
  exp: number;
}

function signUnlockToken(uid: string, email: string): string {
  const payload: UnlockTokenPayload = {
    uid,
    email,
    exp: Date.now() + UNLOCK_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SIGNING_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyUnlockToken(token: string, expectedUid: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_SECRET)
    .update(encoded)
    .digest('base64url');
  const a = Buffer.from(sig, 'utf-8');
  const b = Buffer.from(expectedSig, 'utf-8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as UnlockTokenPayload;
    if (payload.uid !== expectedUid) return false;
    if (typeof payload.exp !== 'number' || Date.now() > payload.exp) return false;
    return true;
  } catch {
    return false;
  }
}

// Simple in-memory rate limiter for passcode verification
const verifyAttempts = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = verifyAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    verifyAttempts.set(key, { count: 1, resetAt: now + 5 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 8) {
    return false;
  }
  entry.count += 1;
  return true;
}

const googleSearchAttempts = new Map<string, { count: number; resetAt: number }>();

function checkSearchRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = googleSearchAttempts.get(key);
  if (!entry || now > entry.resetAt) {
    googleSearchAttempts.set(key, { count: 1, resetAt: now + 5 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 45) {
    return false;
  }
  entry.count += 1;
  return true;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const ALLOWED_IMAGE_HOSTS = new Set([
  'images.openfoodfacts.org',
  'static.openfoodfacts.org',
  'upload.wikimedia.org',
  'thumb.wikimedia.org',
]);

function isAllowedImageUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;
    if (!ALLOWED_IMAGE_HOSTS.has(parsed.hostname.toLowerCase())) return null;
    return parsed;
  } catch {
    return null;
  }
}

interface FoundProductImage {
  imageUrl: string;
  title: string;
  source: string;
}

const OUTBOUND_HEADERS = {
  'User-Agent': 'SmartStorePriceManager/1.0 (https://localhost)',
  Accept: 'application/json',
};

async function searchWikimediaCommons(queryText: string): Promise<FoundProductImage[]> {
  const url =
    `https://commons.wikimedia.org/w/api.php?action=query&generator=search` +
    `&gsrnamespace=6&gsrsearch=${encodeURIComponent(`filetype:bitmap ${queryText}`)}` +
    `&gsrlimit=6&prop=imageinfo&iiprop=url|mime&iiurlwidth=520&format=json`;

  const res = await fetch(url, {
    headers: OUTBOUND_HEADERS,
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) return [];
  const data = (await res.json()) as {
    query?: {
      pages?: Record<
        string,
        {
          title?: string;
          imageinfo?: Array<{ thumburl?: string; url?: string; mime?: string }>;
        }
      >;
    };
  };

  const results: FoundProductImage[] = [];
  for (const page of Object.values(data.query?.pages ?? {})) {
    const info = page.imageinfo?.[0];
    const candidate = info?.thumburl || info?.url || '';
    if (!candidate || !isAllowedImageUrl(candidate)) continue;
    const cleanTitle = (page.title || queryText)
      .replace(/^File:/i, '')
      .replace(/\.[a-z0-9]+$/i, '')
      .replace(/[_-]+/g, ' ')
      .slice(0, 64);
    results.push({
      imageUrl: candidate,
      title: cleanTitle,
      source: 'Google / Wikimedia',
    });
  }
  return results;
}

async function searchWikipediaImages(queryText: string): Promise<FoundProductImage[]> {
  const url =
    `https://en.wikipedia.org/w/api.php?action=query&generator=search` +
    `&gsrsearch=${encodeURIComponent(queryText)}&gsrlimit=4` +
    `&prop=pageimages&pithumbsize=520&format=json`;

  const res = await fetch(url, {
    headers: OUTBOUND_HEADERS,
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) return [];
  const data = (await res.json()) as {
    query?: {
      pages?: Record<
        string,
        {
          title?: string;
          thumbnail?: { source?: string };
        }
      >;
    };
  };

  const results: FoundProductImage[] = [];
  for (const page of Object.values(data.query?.pages ?? {})) {
    const src = page.thumbnail?.source || '';
    if (!src || !isAllowedImageUrl(src)) continue;
    results.push({
      imageUrl: src,
      title: (page.title || queryText).slice(0, 64),
      source: 'Google / Wikipedia',
    });
  }
  return results;
}

async function searchOpenFoodFacts(queryText: string): Promise<FoundProductImage[]> {
  const url =
    `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(queryText)}` +
    `&search_simple=1&action=process&json=1&page_size=6`;

  const res = await fetch(url, {
    headers: OUTBOUND_HEADERS,
    signal: AbortSignal.timeout(5500),
  });
  if (!res.ok) return [];
  const data = (await res.json()) as {
    products?: Array<{
      product_name?: string;
      image_front_url?: string;
      image_front_small_url?: string;
      image_url?: string;
    }>;
  };

  const results: FoundProductImage[] = [];
  for (const item of data.products ?? []) {
    const candidate = item.image_front_url || item.image_url || item.image_front_small_url || '';
    if (!candidate || !isAllowedImageUrl(candidate)) continue;
    results.push({
      imageUrl: candidate,
      title: (item.product_name || queryText).trim().slice(0, 64),
      source: 'Product Directory',
    });
  }
  return results;
}

async function refineSearchWithGoogleGrounding(
  productName: string,
  categoryName: string
): Promise<{ refinedQuery: string; googleSources: Array<{ title: string; uri: string }> }> {
  const ai = getGeminiClient();
  if (!ai) return { refinedQuery: '', googleSources: [] };

  try {
    const context = categoryName ? ` (${categoryName})` : '';
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Use Google Search to identify the exact retail grocery/household product "${productName}"${context}. Reply in 2 to 5 simple English words suitable for finding a clear photo of this item (for example, "okra green vegetable" or "whole wheat flour bag" or "detergent washing powder"). Reply with ONLY those search keywords.`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        tools: [{ googleSearch: {} }],
      },
    });

    const refinedQuery = (response.text ?? '')
      .replace(/["`*.\n\r]/g, ' ')
      .trim()
      .slice(0, 64);

    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
    const googleSources: Array<{ title: string; uri: string }> = [];
    for (const chunk of chunks) {
      if (chunk.web?.uri && chunk.web?.title) {
        googleSources.push({
          title: chunk.web.title.slice(0, 64),
          uri: chunk.web.uri,
        });
      }
    }

    return { refinedQuery, googleSources: googleSources.slice(0, 3) };
  } catch {
    return { refinedQuery: '', googleSources: [] };
  }
}

interface AuthenticatedRequest extends Request {
  firebaseUser?: {
    uid: string;
    email: string;
    emailVerified: boolean;
  };
}

async function requireVerifiedAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Invalid authentication token.' });
    return;
  }

  try {
    const { payload } = await jwtVerify(token, FIREBASE_JWKS, {
      issuer: `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`,
      audience: FIREBASE_PROJECT_ID,
    });

    const uid = typeof payload.sub === 'string' ? payload.sub : '';
    const email = typeof payload.email === 'string' ? payload.email : '';
    const emailVerified = payload.email_verified === true;

    if (!uid || !email || !emailVerified) {
      res.status(403).json({ error: 'Verified Google account required.' });
      return;
    }

    if (email.toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
      res.status(403).json({ error: 'Admin privileges required.' });
      return;
    }

    req.firebaseUser = { uid, email, emailVerified };
    next();
  } catch {
    res.status(401).json({ error: 'Expired or invalid Firebase ID token.' });
  }
}

async function startServer(): Promise<void> {
  // Initialize passcode hash record on boot
  getOrInitializePasscodeRecord();

  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post(
    '/api/admin/verify-passcode',
    requireVerifiedAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const user = req.firebaseUser!;
      if (!checkRateLimit(user.uid)) {
        res.status(429).json({ error: 'Too many incorrect attempts. Try again in 5 minutes.' });
        return;
      }

      const rawPasscode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
      if (!rawPasscode || rawPasscode.length > 32) {
        res.status(400).json({ error: 'Enter a valid passcode.' });
        return;
      }

      const record = getOrInitializePasscodeRecord();
      if (!verifyPasscodeHash(rawPasscode, record)) {
        res.status(403).json({ error: 'Incorrect admin passcode.' });
        return;
      }

      verifyAttempts.delete(user.uid);
      const unlockToken = signUnlockToken(user.uid, user.email);
      res.json({
        unlocked: true,
        unlockToken,
        expiresInMs: UNLOCK_TTL_MS,
      });
    }
  );

  app.post(
    '/api/admin/verify-unlock-token',
    requireVerifiedAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const user = req.firebaseUser!;
      const token = typeof req.headers['x-admin-unlock-token'] === 'string'
        ? req.headers['x-admin-unlock-token']
        : '';
      if (!token || !verifyUnlockToken(token, user.uid)) {
        res.status(403).json({ unlocked: false });
        return;
      }
      res.json({ unlocked: true });
    }
  );

  app.post(
    '/api/admin/change-passcode',
    requireVerifiedAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const user = req.firebaseUser!;
      const unlockToken = typeof req.headers['x-admin-unlock-token'] === 'string'
        ? req.headers['x-admin-unlock-token']
        : '';
      if (!unlockToken || !verifyUnlockToken(unlockToken, user.uid)) {
        res.status(403).json({ error: 'Unlock Admin Settings first before changing passcode.' });
        return;
      }

      const currentPasscode =
        typeof req.body?.currentPasscode === 'string' ? req.body.currentPasscode.trim() : '';
      const newPasscode =
        typeof req.body?.newPasscode === 'string' ? req.body.newPasscode.trim() : '';

      if (!currentPasscode || !newPasscode) {
        res.status(400).json({ error: 'Both current and new passcodes are required.' });
        return;
      }

      if (newPasscode.length < 4 || newPasscode.length > 20) {
        res.status(400).json({ error: 'New passcode must be between 4 and 20 characters.' });
        return;
      }

      const record = getOrInitializePasscodeRecord();
      if (!verifyPasscodeHash(currentPasscode, record)) {
        res.status(403).json({ error: 'Current passcode is incorrect.' });
        return;
      }

      saveCustomPasscode(newPasscode);
      const refreshedToken = signUnlockToken(user.uid, user.email);
      res.json({
        updated: true,
        unlockToken: refreshedToken,
      });
    }
  );

  app.post(
    '/api/google/find-product-images',
    requireVerifiedAdmin,
    async (req: AuthenticatedRequest, res: Response) => {
      const user = req.firebaseUser!;
      const unlockToken =
        typeof req.headers['x-admin-unlock-token'] === 'string'
          ? req.headers['x-admin-unlock-token']
          : '';
      if (!unlockToken || !verifyUnlockToken(unlockToken, user.uid)) {
        res.status(403).json({ error: 'Unlock Admin Settings to search for product images.' });
        return;
      }

      if (!checkSearchRateLimit(user.uid)) {
        res.status(429).json({ error: 'Search rate limit reached. Please wait a few minutes.' });
        return;
      }

      const productName =
        typeof req.body?.productName === 'string' ? req.body.productName.trim().slice(0, 120) : '';
      const categoryName =
        typeof req.body?.categoryName === 'string' ? req.body.categoryName.trim().slice(0, 60) : '';

      if (productName.length < 2) {
        res.status(400).json({ error: 'Enter at least 2 characters for the product name.' });
        return;
      }

      try {
        const [commonsRes, offRes, wikiRes] = await Promise.allSettled([
          searchWikimediaCommons(productName),
          searchOpenFoodFacts(productName),
          searchWikipediaImages(productName),
        ]);

        const combined: FoundProductImage[] = [];
        const seenUrls = new Set<string>();
        const pushUnique = (items: FoundProductImage[]) => {
          for (const item of items) {
            if (!seenUrls.has(item.imageUrl)) {
              seenUrls.add(item.imageUrl);
              combined.push(item);
            }
          }
        };

        if (offRes.status === 'fulfilled') pushUnique(offRes.value);
        if (commonsRes.status === 'fulfilled') pushUnique(commonsRes.value);
        if (wikiRes.status === 'fulfilled') pushUnique(wikiRes.value);

        let googleSources: Array<{ title: string; uri: string }> = [];
        let searchQueryUsed = productName;

        // If results are sparse or for local/regional product names, refine via Google Search grounding
        if (combined.length < 3) {
          const grounded = await refineSearchWithGoogleGrounding(productName, categoryName);
          googleSources = grounded.googleSources;
          if (
            grounded.refinedQuery &&
            grounded.refinedQuery.toLowerCase() !== productName.toLowerCase()
          ) {
            searchQueryUsed = grounded.refinedQuery;
            const [c2, o2, w2] = await Promise.allSettled([
              searchWikimediaCommons(grounded.refinedQuery),
              searchOpenFoodFacts(grounded.refinedQuery),
              searchWikipediaImages(grounded.refinedQuery),
            ]);
            if (o2.status === 'fulfilled') pushUnique(o2.value);
            if (c2.status === 'fulfilled') pushUnique(c2.value);
            if (w2.status === 'fulfilled') pushUnique(w2.value);
          }
        }

        res.json({
          images: combined.slice(0, 6),
          searchQueryUsed,
          googleSources,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to search for product photos.';
        res.status(502).json({ error: msg });
      }
    }
  );

  app.post(
    '/api/google/fetch-image',
    requireVerifiedAdmin,
    async (req: AuthenticatedRequest, res: Response) => {
      const user = req.firebaseUser!;
      const unlockToken =
        typeof req.headers['x-admin-unlock-token'] === 'string'
          ? req.headers['x-admin-unlock-token']
          : '';
      if (!unlockToken || !verifyUnlockToken(unlockToken, user.uid)) {
        res.status(403).json({ error: 'Unlock Admin Settings to select product images.' });
        return;
      }

      const rawUrl = typeof req.body?.imageUrl === 'string' ? req.body.imageUrl.trim() : '';
      const validUrl = isAllowedImageUrl(rawUrl);
      if (!validUrl) {
        res.status(400).json({ error: 'Invalid or unsupported image source URL.' });
        return;
      }

      try {
        const imgRes = await fetch(validUrl.toString(), {
          headers: {
            'User-Agent': OUTBOUND_HEADERS['User-Agent'],
            Accept: 'image/*',
          },
          redirect: 'manual',
          signal: AbortSignal.timeout(7000),
        });

        if (!imgRes.ok || (imgRes.status >= 300 && imgRes.status < 400)) {
          res.status(502).json({ error: 'Selected image could not be loaded from source.' });
          return;
        }

        const contentType = (imgRes.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
        if (!contentType.startsWith('image/')) {
          res.status(400).json({ error: 'Source did not return a valid image file.' });
          return;
        }

        const arrBuf = await imgRes.arrayBuffer();
        if (arrBuf.byteLength === 0 || arrBuf.byteLength > 4 * 1024 * 1024) {
          res.status(400).json({ error: 'Image size is invalid or exceeds 4 MB.' });
          return;
        }

        const base64 = Buffer.from(arrBuf).toString('base64');
        res.json({
          dataUrl: `data:${contentType};base64,${base64}`,
        });
      } catch {
        res.status(502).json({ error: 'Timed out fetching selected photo. Try another result.' });
      }
    }
  );

  // Sync latest Firestore catalog from verified admin session for special worker links
  app.post(
    '/api/admin/sync-catalog',
    requireVerifiedAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const categories = Array.isArray(req.body?.categories) ? req.body.categories.slice(0, 200) : [];
      const products = Array.isArray(req.body?.products) ? req.body.products.slice(0, 2000) : [];
      saveCatalogCache({
        categories,
        products,
        updatedAt: new Date().toISOString(),
      });
      res.json({ ok: true });
    }
  );

  // Generate or rotate a special unguessable worker access link
  app.post(
    '/api/admin/workers/generate-link',
    requireVerifiedAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const user = req.firebaseUser!;
      const unlockToken =
        typeof req.headers['x-admin-unlock-token'] === 'string'
          ? req.headers['x-admin-unlock-token']
          : '';
      if (!unlockToken || !verifyUnlockToken(unlockToken, user.uid)) {
        res.status(403).json({ error: 'Unlock Admin Settings to generate worker links.' });
        return;
      }

      const workerId =
        typeof req.body?.workerId === 'string' ? req.body.workerId.trim().slice(0, 64) : '';
      const displayName =
        typeof req.body?.displayName === 'string' ? req.body.displayName.trim().slice(0, 60) : '';
      const stationLabel =
        typeof req.body?.stationLabel === 'string' ? req.body.stationLabel.trim().slice(0, 60) : '';
      const contactInfo =
        typeof req.body?.contactInfo === 'string' ? req.body.contactInfo.trim().slice(0, 120) : '';
      const active = req.body?.active !== false;

      if (!workerId || !/^[a-zA-Z0-9_-]+$/.test(workerId) || !displayName || !stationLabel) {
        res.status(400).json({ error: 'Valid worker ID, name, and station role are required.' });
        return;
      }

      const rawToken = crypto.randomBytes(24).toString('base64url');
      const allWorkers = loadWorkerLinks();
      allWorkers[workerId] = {
        workerId,
        displayName,
        stationLabel,
        contactInfo,
        active,
        tokenHash: sha256Hex(rawToken),
        updatedAt: new Date().toISOString(),
      };
      saveWorkerLinks(allWorkers);

      res.json({ token: rawToken });
    }
  );

  // Enable / disable or update worker metadata on server link registry
  app.post(
    '/api/admin/workers/set-status',
    requireVerifiedAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const user = req.firebaseUser!;
      const unlockToken =
        typeof req.headers['x-admin-unlock-token'] === 'string'
          ? req.headers['x-admin-unlock-token']
          : '';
      if (!unlockToken || !verifyUnlockToken(unlockToken, user.uid)) {
        res.status(403).json({ error: 'Unlock Admin Settings to update worker status.' });
        return;
      }

      const workerId =
        typeof req.body?.workerId === 'string' ? req.body.workerId.trim().slice(0, 64) : '';
      if (!workerId || !/^[a-zA-Z0-9_-]+$/.test(workerId)) {
        res.status(400).json({ error: 'Invalid worker ID.' });
        return;
      }

      const allWorkers = loadWorkerLinks();
      const existing = allWorkers[workerId];
      if (existing) {
        if (typeof req.body?.displayName === 'string' && req.body.displayName.trim()) {
          existing.displayName = req.body.displayName.trim().slice(0, 60);
        }
        if (typeof req.body?.stationLabel === 'string' && req.body.stationLabel.trim()) {
          existing.stationLabel = req.body.stationLabel.trim().slice(0, 60);
        }
        if (typeof req.body?.contactInfo === 'string') {
          existing.contactInfo = req.body.contactInfo.trim().slice(0, 120);
        }
        if (typeof req.body?.active === 'boolean') {
          existing.active = req.body.active;
        }
        existing.updatedAt = new Date().toISOString();
        allWorkers[workerId] = existing;
        saveWorkerLinks(allWorkers);
      }

      res.json({ ok: true });
    }
  );

  // Revoke and remove worker link
  app.delete(
    '/api/admin/workers/:workerId',
    requireVerifiedAdmin,
    (req: AuthenticatedRequest, res: Response) => {
      const user = req.firebaseUser!;
      const unlockToken =
        typeof req.headers['x-admin-unlock-token'] === 'string'
          ? req.headers['x-admin-unlock-token']
          : '';
      if (!unlockToken || !verifyUnlockToken(unlockToken, user.uid)) {
        res.status(403).json({ error: 'Unlock Admin Settings to delete workers.' });
        return;
      }

      const workerId = String(req.params.workerId || '').trim().slice(0, 64);
      if (!workerId || !/^[a-zA-Z0-9_-]+$/.test(workerId)) {
        res.status(400).json({ error: 'Invalid worker ID.' });
        return;
      }

      const allWorkers = loadWorkerLinks();
      delete allWorkers[workerId];
      saveWorkerLinks(allWorkers);
      res.json({ ok: true });
    }
  );

  // Worker special-link catalog endpoint (NO Google sign-in, strictly verified via X-Worker-Token)
  app.get('/api/worker/catalog', (req: Request, res: Response) => {
    const rawToken =
      typeof req.headers['x-worker-token'] === 'string' ? req.headers['x-worker-token'].trim() : '';
    const worker = findWorkerByToken(rawToken);
    if (!worker) {
      res.status(401).json({ error: 'This worker link is invalid or has expired.' });
      return;
    }
    if (!worker.active) {
      res.status(403).json({ error: 'This worker link is currently paused by the store admin.' });
      return;
    }

    const cache = loadCatalogCache();
    res.json({
      worker: {
        id: worker.workerId,
        displayName: worker.displayName,
        stationLabel: worker.stationLabel,
      },
      categories: cache.categories,
      products: cache.products,
    });
  });

  const httpServer = http.createServer(app);
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    app.get('/@vite/client', (_req: Request, res: Response) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
const linkSheetsMap = new Map();
if (typeof document !== 'undefined') {
  document.querySelectorAll('style[data-vite-dev-id]').forEach((el) => {
    sheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
}
export function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style && style.parentNode) {
    style.parentNode.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
export class ErrorOverlay {}
`);
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Smart Store Price Manager running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
