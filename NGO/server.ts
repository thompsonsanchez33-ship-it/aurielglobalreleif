import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';

dotenv.config();

interface PayPalConfig {
  paypalTag: string;
  paypalEmail: string;
  merchantName: string;
  currency: 'USD' | 'EUR' | 'GBP';
  enabled: boolean;
  updatedAt: string;
}

interface CryptoWallet {
  id: string;
  symbol: string;
  name: string;
  network: string;
  address: string;
  usdPrice: number;
  confirmationTime: string;
  note: string;
  enabled: boolean;
  updatedAt: string;
}

interface DonorReviewRecord {
  id: string;
  name: string;
  role: string;
  organization: string;
  location: string;
  paymentMethod: 'PayPal' | 'Crypto';
  paymentDetail: string;
  amountUsd: number;
  regionFunded: string;
  date: string;
  rating: number;
  quote: string;
  status: 'published' | 'hidden';
  createdAt: string;
}

interface DonationRecord {
  id: string;
  certificateId: string;
  donorName: string;
  donorEmail: string;
  dedicationNote: string;
  amountUsd: number;
  frequency: 'one-time' | 'monthly';
  missionId: string;
  missionTitle: string;
  aidArm: string;
  paymentMethod: 'PayPal' | 'Crypto';
  paymentDetail: string;
  recipientTarget: string;
  cryptoSymbol?: string;
  cryptoAmount?: string;
  txReference: string;
  paypalCheckoutUrl?: string;
  status: 'Verified' | 'Settled' | 'Pending';
  timestamp: string;
  createdAt: string;
}

interface StoreData {
  adminUsername: string;
  adminSalt: string;
  adminHash: string;
  paypalConfig: PayPalConfig;
  cryptoWallets: CryptoWallet[];
  reviews: DonorReviewRecord[];
  donations: DonationRecord[];
}

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'ngo-store.json');

// Session signing secret in memory fallback if SESSION_SECRET is not set
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const REVOKED_TOKEN_IDS = new Set<string>();

// Default salted scrypt digest for initial admin credential (no plaintext password in code)
const DEFAULT_ADMIN_USERNAME = 'Aurelie-2026-IMF';
const DEFAULT_ADMIN_SALT = '06c82aae1c502a1e2971a6d256104c67';
const DEFAULT_ADMIN_HASH =
  '49767f4093f0f8e0eb7a1126a2fdf230b490861be3f2b96c5080751ef2ef5440d0f36824f7116df5cc1f7b284349257539e177eca14596d6d822b4b7c9604e8b';

const MISSION_TITLES: Record<string, string> = {
  global: 'Global Rapid Emergency Reserve',
  sudan: 'Sudan',
  gaza: 'Palestine (Gaza)',
  ukraine: 'Ukraine',
  yemen: 'Yemen',
  somalia: 'Somalia',
  congo: 'DR Congo',
  syria: 'Syria',
  afghanistan: 'Afghanistan',
};

function sanitizeText(val: unknown, maxLen = 500): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

function sanitizePayPalTag(raw: string): string {
  let cleaned = raw.trim();
  cleaned = cleaned.replace(/^https?:\/\/(www\.)?paypal\.me\//i, '');
  cleaned = cleaned.replace(/^@+/, '');
  cleaned = cleaned.replace(/[^a-zA-Z0-9._-]/g, '');
  return cleaned.slice(0, 64);
}

function createInitialStore(): StoreData {
  const now = new Date().toISOString();
  return {
    adminUsername: DEFAULT_ADMIN_USERNAME,
    adminSalt: DEFAULT_ADMIN_SALT,
    adminHash: DEFAULT_ADMIN_HASH,
    paypalConfig: {
      paypalTag: 'AureliaGlobalRelief',
      paypalEmail: 'treasury@aureliaglobalrelief.org',
      merchantName: 'Aurelia Global Relief Foundation',
      currency: 'USD',
      enabled: true,
      updatedAt: now,
    },
    cryptoWallets: [
      {
        id: 'wallet-btc',
        symbol: 'BTC',
        name: 'Bitcoin',
        network: 'Bitcoin Mainnet',
        address: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
        usdPrice: 96400,
        confirmationTime: '~10 minutes',
        note: 'Institutional cold-vault settlement converted instantaneously for cross-border relief liquidity.',
        enabled: true,
        updatedAt: now,
      },
      {
        id: 'wallet-eth',
        symbol: 'ETH',
        name: 'Ethereum',
        network: 'Ethereum Mainnet',
        address: '0x9A42F8C10b3E66D491a7B208C1F58E30D94A22B7',
        usdPrice: 3420,
        confirmationTime: '~15 seconds',
        note: 'Smart-contract verified humanitarian treasury wallet audited quarterly in Geneva.',
        enabled: true,
        updatedAt: now,
      },
      {
        id: 'wallet-usdt',
        symbol: 'USDT',
        name: 'Tether',
        network: 'TRON (TRC-20)',
        address: 'TQn9Y2khEsLJW1ChVWFMSMeRDow5KcbLSE',
        usdPrice: 1,
        confirmationTime: '~3 seconds',
        note: 'Direct regional liquidity rail utilized across Middle East & East Africa vendor corridors.',
        enabled: true,
        updatedAt: now,
      },
      {
        id: 'wallet-usdc',
        symbol: 'USDC',
        name: 'USD Coin',
        network: 'Ethereum / Base (ERC-20)',
        address: '0x71C9A4E8b2F30D91C5E482b8890D1F42A3E98C12',
        usdPrice: 1,
        confirmationTime: '~12 seconds',
        note: 'Zero-volatility 1:1 USD humanitarian settlement directly into UN-audited field treasury.',
        enabled: true,
        updatedAt: now,
      },
      {
        id: 'wallet-sol',
        symbol: 'SOL',
        name: 'Solana',
        network: 'Solana Mainnet',
        address: 'Aur7L9vK3mP2xQ8nR5wZ1tY4bC6dF9gH2jK8mN3pQ5vX',
        usdPrice: 215,
        confirmationTime: '~0.4 seconds',
        note: 'Sub-second low-fee relief settlement ideal for rapid crisis response disbursements.',
        enabled: true,
        updatedAt: now,
      },
    ],
    reviews: [
      {
        id: 'rev-1',
        name: 'Dr. Julian Vance',
        role: 'Chief of Trauma Surgery',
        organization: 'Zurich University Hospital',
        location: 'Zurich, Switzerland',
        paymentMethod: 'PayPal',
        paymentDetail: 'PayPal Recurring · $2,500/mo',
        amountUsd: 2500,
        regionFunded: 'Palestine (Gaza) · Medical & WHO',
        date: 'November 2026',
        rating: 5,
        quote:
          'Before supporting Aurelia Global Relief, our surgical charity struggled to confirm whether donated funds reached actual operating theaters. Within 18 days of our PayPal grant, we received serialized WHO airway kit manifests and field audit logs from Deir al-Balah.',
        status: 'published',
        createdAt: now,
      },
      {
        id: 'rev-2',
        name: 'Elena Rostova-Kerr',
        role: 'Managing Partner',
        organization: 'Northstar Sovereign Endowment',
        location: 'London, United Kingdom',
        paymentMethod: 'Crypto',
        paymentDetail: 'USDC (Base) · $25,000 Grant',
        amountUsd: 25000,
        regionFunded: 'Ukraine · Winter & Shelter',
        date: 'October 2026',
        rating: 5,
        quote:
          'Traditional wire transfers took 11 days to clear during the Kharkiv blackouts. Settling $25,000 in USDC through Aurelia’s on-chain treasury took twelve seconds and funded two hospital backup micro-grids before the first November frost.',
        status: 'published',
        createdAt: now,
      },
      {
        id: 'rev-3',
        name: 'Marcus T. Okonkwo',
        role: 'Director of Infrastructure',
        organization: 'Meridian Clean Energy Group',
        location: 'Toronto, Canada',
        paymentMethod: 'Crypto',
        paymentDetail: 'BTC Settlement · $8,400',
        amountUsd: 8400,
        regionFunded: 'Yemen · Food & Nutrition',
        date: 'September 2026',
        rating: 5,
        quote:
          'What convinced me was the joint WHO and UNICEF engineering accountability. My Bitcoin contribution co-financed a solar desalination pump in Taiz, and the documentary archive plus quarterly telemetry proved every dollar reached hardware in the field.',
        status: 'published',
        createdAt: now,
      },
      {
        id: 'rev-4',
        name: 'Claire Beaumont',
        role: 'Philanthropic Advisor',
        organization: 'Fondation Léman',
        location: 'Geneva, Switzerland',
        paymentMethod: 'PayPal',
        paymentDetail: 'PayPal Verified · $5,000',
        amountUsd: 5000,
        regionFunded: 'Sudan · Financial Relief',
        date: 'December 2026',
        rating: 5,
        quote:
          'Aurelia’s direct household cash-arm model in Darfur respects human dignity. Instead of rigid overhead, mothers received direct mobile stipends alongside UN WFP food corridors, and our Geneva team verified the 96.4% deployment ratio independently.',
        status: 'published',
        createdAt: now,
      },
      {
        id: 'rev-5',
        name: 'Kenji Takahashi',
        role: 'Principal Protocol Architect',
        organization: 'Kuroda Labs',
        location: 'Tokyo, Japan',
        paymentMethod: 'Crypto',
        paymentDetail: 'ETH · $4,200 Grant',
        amountUsd: 4200,
        regionFunded: 'Somalia · Food & Nutrition',
        date: 'August 2026',
        rating: 5,
        quote:
          'Most NGOs treat crypto donors as an afterthought. Aurelia provided an instant verifiable grant certificate, transparent wallet custody, and clear impact reporting from Baidoa’s solar drip-irrigation clinics.',
        status: 'published',
        createdAt: now,
      },
      {
        id: 'rev-6',
        name: 'Amara Diallo',
        role: 'Pediatrician & Monthly Patron',
        organization: 'Clinique Saint-Louis',
        location: 'Paris, France',
        paymentMethod: 'PayPal',
        paymentDetail: 'PayPal Monthly · $150/mo',
        amountUsd: 150,
        regionFunded: 'DR Congo · Winter & Shelter',
        date: 'October 2026',
        rating: 5,
        quote:
          'Even at $150 a month via PayPal, Aurelia treats every donor like an institutional partner. Knowing my contribution pays local Congolese builders to raise weatherproof family homes and solar classrooms makes this the most trustworthy NGO I have ever backed.',
        status: 'published',
        createdAt: now,
      },
    ],
    donations: [
      {
        id: 'don-seed-1',
        certificateId: 'AUR-PP-849201',
        donorName: 'Claire Beaumont',
        donorEmail: 'c.beaumont@fondationleman.ch',
        dedicationNote: 'Darfur household stipend allocation',
        amountUsd: 5000,
        frequency: 'one-time',
        missionId: 'sudan',
        missionTitle: 'Sudan',
        aidArm: 'Direct Financial Cash Grant',
        paymentMethod: 'PayPal',
        paymentDetail: 'PayPal Verified · $5,000',
        recipientTarget: 'paypal.me/AureliaGlobalRelief (treasury@aureliaglobalrelief.org)',
        txReference: 'PAYPAL-9F83K20M',
        paypalCheckoutUrl: 'https://www.paypal.me/AureliaGlobalRelief/5000',
        status: 'Settled',
        timestamp: 'December 8, 2026',
        createdAt: now,
      },
      {
        id: 'don-seed-2',
        certificateId: 'AUR-OC-592014',
        donorName: 'Elena Rostova-Kerr',
        donorEmail: 'elena@northstarendowment.uk',
        dedicationNote: 'Kharkiv pediatric ICU micro-grid power',
        amountUsd: 25000,
        frequency: 'one-time',
        missionId: 'ukraine',
        missionTitle: 'Ukraine',
        aidArm: 'Emergency Solar & Shelter Unit',
        paymentMethod: 'Crypto',
        paymentDetail: 'USDC (Ethereum) · $25,000',
        recipientTarget: '0x71C9A4E8b2F30D91C5E482b8890D1F42A3E98C12',
        cryptoSymbol: 'USDC',
        cryptoAmount: '25000.00',
        txReference: '0x8b4c91f2a3e71d09c44120ab7f5c1189e0a12b4e',
        status: 'Settled',
        timestamp: 'December 6, 2026',
        createdAt: now,
      },
    ],
  };
}

function loadStore(): StoreData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const initial = createInitialStore();
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    return JSON.parse(raw) as StoreData;
  } catch {
    const fallback = createInitialStore();
    fs.writeFileSync(STORE_PATH, JSON.stringify(fallback, null, 2), 'utf8');
    return fallback;
  }
}

function saveStore(store: StoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

let store: StoreData = loadStore();

// Constant-time string comparison helper
function safeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyPassword(password: string, salt: string, expectedHashHex: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function signAdminToken(username: string): { token: string; expiresAt: number } {
  const jti = crypto.randomBytes(16).toString('hex');
  const expiresAt = Date.now() + 1000 * 60 * 60 * 8; // 8 hours
  const payload = Buffer.from(JSON.stringify({ sub: username, jti, exp: expiresAt })).toString(
    'base64url'
  );
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return { token: `${payload}.${sig}`, expiresAt };
}

function verifyAdminToken(token: string): { sub: string; jti: string; exp: number } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  if (!safeEqualString(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub: string;
      jti: string;
      exp: number;
    };
    if (!parsed.sub || !parsed.jti || !parsed.exp) return null;
    if (Date.now() > parsed.exp) return null;
    if (REVOKED_TOKEN_IDS.has(parsed.jti)) return null;
    return parsed;
  } catch {
    return null;
  }
}

// Simple login rate limiter per IP
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const decoded = verifyAdminToken(token);
  if (!decoded) {
    res.status(401).json({ error: 'Invalid or expired admin session.' });
    return;
  }
  (req as Request & { adminUser?: { username: string; jti: string } }).adminUser = {
    username: decoded.sub,
    jti: decoded.jti,
  };
  next();
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // ------------------------------------------------------------------
  // Public API Routes
  // ------------------------------------------------------------------

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'Aurelia Global Relief',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/config/payments', (_req: Request, res: Response) => {
    res.json({
      paypalConfig: store.paypalConfig,
      cryptoWallets: store.cryptoWallets.filter((w) => w.enabled),
    });
  });

  app.get('/api/reviews', (_req: Request, res: Response) => {
    const published = store.reviews.filter((r) => r.status === 'published');
    res.json({ reviews: published });
  });

  app.post('/api/reviews', (req: Request, res: Response) => {
    const body = req.body || {};
    const name = sanitizeText(body.name, 80);
    const quote = sanitizeText(body.quote, 900);
    const role = sanitizeText(body.role, 80) || 'Verified Humanitarian Patron';
    const organization = sanitizeText(body.organization, 90) || 'Private Philanthropist';
    const location = sanitizeText(body.location, 80) || 'Global Donor';
    const paymentMethod = body.paymentMethod === 'Crypto' ? 'Crypto' : 'PayPal';
    const regionFunded = sanitizeText(body.regionFunded, 100) || 'Sudan · Financial Relief';
    const amountUsd = Math.max(10, Math.min(100_000_000, Number(body.amountUsd) || 100));
    const rating = Math.max(1, Math.min(5, Math.round(Number(body.rating) || 5)));

    if (!name || !quote) {
      res.status(400).json({ error: 'Donor name and review message are required.' });
      return;
    }

    const newReview: DonorReviewRecord = {
      id: `rev-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      name,
      role,
      organization,
      location,
      paymentMethod,
      paymentDetail: `${paymentMethod} Verified · $${amountUsd.toLocaleString()}`,
      amountUsd,
      regionFunded,
      date: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      rating,
      quote,
      status: 'published',
      createdAt: new Date().toISOString(),
    };

    store.reviews.unshift(newReview);
    saveStore(store);
    res.status(201).json({ review: newReview });
  });

  app.post('/api/donations', (req: Request, res: Response) => {
    const body = req.body || {};
    const paymentMethod = body.paymentMethod === 'Crypto' ? 'Crypto' : 'PayPal';
    const frequency = body.frequency === 'monthly' ? 'monthly' : 'one-time';
    const amountUsd = Number(body.amountUsd);
    const missionId = sanitizeText(body.missionId, 40) || 'global';
    const missionTitle = MISSION_TITLES[missionId] || 'Global Rapid Emergency Reserve';
    const aidArm = sanitizeText(body.aidArm, 80) || 'Direct Financial Cash Grant';
    const dedicationNote = sanitizeText(body.dedicationNote, 240);

    if (!Number.isFinite(amountUsd) || amountUsd < 10 || amountUsd > 50_000_000) {
      res.status(400).json({ error: 'Contribution amount must be between $10 and $50,000,000.' });
      return;
    }

    let donorName = sanitizeText(body.donorName, 80);
    let donorEmail = sanitizeText(body.donorEmail, 120);

    if (paymentMethod === 'PayPal') {
      if (!store.paypalConfig.enabled) {
        res.status(400).json({ error: 'PayPal receiving rail is currently paused by administration.' });
        return;
      }
      if (!donorName || !donorEmail.includes('@')) {
        res.status(400).json({ error: 'Full name and a valid email address are required for PayPal donations.' });
        return;
      }

      const activeTag = sanitizePayPalTag(store.paypalConfig.paypalTag);
      const activeEmail = store.paypalConfig.paypalEmail;
      if (!activeTag && !activeEmail) {
        res.status(400).json({ error: 'PayPal recipient details are not configured yet.' });
        return;
      }

      const certId = `AUR-PP-${Math.floor(100000 + Math.random() * 899999)}`;
      const txRef = `PAYPAL-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
      const checkoutUrl = activeTag
        ? `https://www.paypal.me/${encodeURIComponent(activeTag)}/${amountUsd.toFixed(2)}`
        : `https://www.paypal.com/donate/?business=${encodeURIComponent(activeEmail)}&amount=${amountUsd.toFixed(2)}&currency_code=${store.paypalConfig.currency}`;

      const donation: DonationRecord = {
        id: `don-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
        certificateId: certId,
        donorName,
        donorEmail,
        dedicationNote,
        amountUsd,
        frequency,
        missionId,
        missionTitle,
        aidArm,
        paymentMethod: 'PayPal',
        paymentDetail:
          frequency === 'monthly'
            ? `PayPal Monthly · $${amountUsd.toLocaleString()}/mo`
            : `PayPal Verified · $${amountUsd.toLocaleString()}`,
        recipientTarget: activeTag
          ? `paypal.me/${activeTag} (${activeEmail})`
          : activeEmail,
        txReference: txRef,
        paypalCheckoutUrl: checkoutUrl,
        status: 'Verified',
        timestamp: new Date().toLocaleDateString('en-US', {
          month: 'long',
          day: 'numeric',
          year: 'numeric',
        }),
        createdAt: new Date().toISOString(),
      };

      store.donations.unshift(donation);
      saveStore(store);
      res.status(201).json({ donation });
      return;
    }

    // Crypto settlement validation against active server-configured wallet
    const walletId = sanitizeText(body.walletId, 64);
    const symbol = sanitizeText(body.cryptoSymbol, 16).toUpperCase();
    const matchedWallet = store.cryptoWallets.find(
      (w) => w.enabled && (w.id === walletId || w.symbol.toUpperCase() === symbol)
    );

    if (!matchedWallet) {
      res.status(400).json({ error: 'Selected cryptocurrency wallet is unavailable or disabled.' });
      return;
    }

    if (!donorName) donorName = 'Anonymous On-Chain Patron';
    if (!donorEmail) donorEmail = 'on-chain@aureliarelief.org';

    const cryptoAmount =
      matchedWallet.usdPrice >= 100
        ? (amountUsd / matchedWallet.usdPrice).toFixed(5)
        : (amountUsd / matchedWallet.usdPrice).toFixed(2);

    const txInput = sanitizeText(body.txReference, 140);
    const certId = `AUR-OC-${Math.floor(100000 + Math.random() * 899999)}`;
    const resolvedTx =
      txInput || `0x${crypto.randomBytes(16).toString('hex')}`;

    const donation: DonationRecord = {
      id: `don-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      certificateId: certId,
      donorName,
      donorEmail,
      dedicationNote,
      amountUsd,
      frequency,
      missionId,
      missionTitle,
      aidArm,
      paymentMethod: 'Crypto',
      paymentDetail: `${matchedWallet.symbol} (${matchedWallet.network.split(' ')[0]}) · $${amountUsd.toLocaleString()}`,
      recipientTarget: matchedWallet.address,
      cryptoSymbol: matchedWallet.symbol,
      cryptoAmount,
      txReference: resolvedTx,
      status: txInput ? 'Settled' : 'Verified',
      timestamp: new Date().toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      }),
      createdAt: new Date().toISOString(),
    };

    store.donations.unshift(donation);
    saveStore(store);
    res.status(201).json({ donation });
  });

  // ------------------------------------------------------------------
  // Admin Authentication Routes
  // ------------------------------------------------------------------

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    const now = Date.now();
    const record = loginAttempts.get(ip);
    if (record && now < record.resetAt && record.count >= 15) {
      res.status(429).json({ error: 'Too many login attempts. Please wait 15 minutes.' });
      return;
    }

    const body = req.body || {};
    const username = sanitizeText(body.username, 80);
    const password = typeof body.password === 'string' ? body.password : '';

    if (!username || !password) {
      res.status(400).json({ error: 'Username and password are required.' });
      return;
    }

    const envUser = process.env.ADMIN_USERNAME;
    const envPass = process.env.ADMIN_PASSWORD;

    let valid = false;
    if (envUser && envPass) {
      valid = safeEqualString(username, envUser) && safeEqualString(password, envPass);
    } else {
      valid =
        safeEqualString(username, store.adminUsername) &&
        verifyPassword(password, store.adminSalt, store.adminHash);
    }

    if (!valid) {
      const current = loginAttempts.get(ip);
      if (!current || now >= current.resetAt) {
        loginAttempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
      } else {
        current.count += 1;
      }
      res.status(401).json({ error: 'Invalid administrator credentials.' });
      return;
    }

    loginAttempts.delete(ip);
    const { token, expiresAt } = signAdminToken(username);
    res.json({ token, username, expiresAt });
  });

  app.get('/api/admin/session', requireAdmin, (req: Request, res: Response) => {
    const adminUser = (req as Request & { adminUser?: { username: string } }).adminUser;
    res.json({ authenticated: true, username: adminUser?.username });
  });

  app.post('/api/admin/logout', requireAdmin, (req: Request, res: Response) => {
    const adminUser = (req as Request & { adminUser?: { jti: string } }).adminUser;
    if (adminUser?.jti) {
      REVOKED_TOKEN_IDS.add(adminUser.jti);
    }
    res.json({ success: true });
  });

  // ------------------------------------------------------------------
  // Protected Admin Management Routes
  // ------------------------------------------------------------------

  app.get('/api/admin/dashboard', requireAdmin, (_req: Request, res: Response) => {
    const totalRaisedUsd = store.donations.reduce((sum, d) => sum + d.amountUsd, 0);
    const paypalTotalUsd = store.donations
      .filter((d) => d.paymentMethod === 'PayPal')
      .reduce((sum, d) => sum + d.amountUsd, 0);
    const cryptoTotalUsd = store.donations
      .filter((d) => d.paymentMethod === 'Crypto')
      .reduce((sum, d) => sum + d.amountUsd, 0);

    res.json({
      paypalConfig: store.paypalConfig,
      cryptoWallets: store.cryptoWallets,
      reviews: store.reviews,
      donations: store.donations,
      stats: {
        totalRaisedUsd,
        paypalTotalUsd,
        cryptoTotalUsd,
        totalDonations: store.donations.length,
        publishedReviews: store.reviews.filter((r) => r.status === 'published').length,
        totalReviews: store.reviews.length,
        activeWallets: store.cryptoWallets.filter((w) => w.enabled).length,
      },
    });
  });

  app.put('/api/admin/paypal', requireAdmin, (req: Request, res: Response) => {
    const body = req.body || {};
    const paypalTag = sanitizePayPalTag(String(body.paypalTag || ''));
    const paypalEmail = sanitizeText(body.paypalEmail, 120);
    const merchantName = sanitizeText(body.merchantName, 120) || 'Aurelia Global Relief Foundation';
    const currency =
      body.currency === 'EUR' || body.currency === 'GBP' ? body.currency : 'USD';
    const enabled = Boolean(body.enabled);

    if (!paypalTag && !paypalEmail) {
      res.status(400).json({ error: 'Provide either a PayPal.me tag or a PayPal merchant email.' });
      return;
    }
    if (paypalEmail && !paypalEmail.includes('@')) {
      res.status(400).json({ error: 'Please enter a valid PayPal email address.' });
      return;
    }

    store.paypalConfig = {
      paypalTag,
      paypalEmail,
      merchantName,
      currency,
      enabled,
      updatedAt: new Date().toISOString(),
    };
    saveStore(store);
    res.json({ paypalConfig: store.paypalConfig });
  });

  app.put('/api/admin/crypto', requireAdmin, (req: Request, res: Response) => {
    const body = req.body || {};
    if (!Array.isArray(body.wallets)) {
      res.status(400).json({ error: 'Invalid wallet payload.' });
      return;
    }

    const updated: CryptoWallet[] = [];
    for (const item of body.wallets) {
      const symbol = sanitizeText(item.symbol, 12).toUpperCase();
      const name = sanitizeText(item.name, 40) || symbol;
      const network = sanitizeText(item.network, 60) || `${symbol} Mainnet`;
      const address = sanitizeText(item.address, 140);
      const usdPrice = Number(item.usdPrice);
      const confirmationTime = sanitizeText(item.confirmationTime, 40) || '~15 seconds';
      const note = sanitizeText(item.note, 220);
      const enabled = Boolean(item.enabled);

      if (!symbol || !address) {
        res.status(400).json({ error: `Wallet symbol and address are required (${symbol || 'unknown'}).` });
        return;
      }
      if (!Number.isFinite(usdPrice) || usdPrice <= 0) {
        res.status(400).json({ error: `USD reference rate must be positive for ${symbol}.` });
        return;
      }

      updated.push({
        id: sanitizeText(item.id, 40) || `wallet-${symbol.toLowerCase()}-${Date.now()}`,
        symbol,
        name,
        network,
        address,
        usdPrice,
        confirmationTime,
        note,
        enabled,
        updatedAt: new Date().toISOString(),
      });
    }

    store.cryptoWallets = updated;
    saveStore(store);
    res.json({ cryptoWallets: store.cryptoWallets });
  });

  app.post('/api/admin/crypto', requireAdmin, (req: Request, res: Response) => {
    const body = req.body || {};
    const symbol = sanitizeText(body.symbol, 12).toUpperCase();
    const name = sanitizeText(body.name, 40) || symbol;
    const network = sanitizeText(body.network, 60) || `${symbol} Mainnet`;
    const address = sanitizeText(body.address, 140);
    const usdPrice = Number(body.usdPrice);
    const confirmationTime = sanitizeText(body.confirmationTime, 40) || '~15 seconds';
    const note =
      sanitizeText(body.note, 220) ||
      'Verified humanitarian treasury settlement address.';

    if (!symbol || !address) {
      res.status(400).json({ error: 'Crypto symbol and wallet address are required.' });
      return;
    }
    if (!Number.isFinite(usdPrice) || usdPrice <= 0) {
      res.status(400).json({ error: 'USD price must be a positive number.' });
      return;
    }

    const wallet: CryptoWallet = {
      id: `wallet-${symbol.toLowerCase()}-${Date.now()}`,
      symbol,
      name,
      network,
      address,
      usdPrice,
      confirmationTime,
      note,
      enabled: true,
      updatedAt: new Date().toISOString(),
    };

    store.cryptoWallets.push(wallet);
    saveStore(store);
    res.status(201).json({ wallet, cryptoWallets: store.cryptoWallets });
  });

  app.delete('/api/admin/crypto/:id', requireAdmin, (req: Request, res: Response) => {
    const id = sanitizeText(req.params.id, 64);
    const before = store.cryptoWallets.length;
    store.cryptoWallets = store.cryptoWallets.filter((w) => w.id !== id);
    if (store.cryptoWallets.length === before) {
      res.status(404).json({ error: 'Wallet not found.' });
      return;
    }
    saveStore(store);
    res.json({ cryptoWallets: store.cryptoWallets });
  });

  app.post('/api/admin/reviews', requireAdmin, (req: Request, res: Response) => {
    const body = req.body || {};
    const name = sanitizeText(body.name, 80);
    const quote = sanitizeText(body.quote, 900);
    const role = sanitizeText(body.role, 80) || 'Verified Humanitarian Patron';
    const organization = sanitizeText(body.organization, 90) || 'Private Philanthropist';
    const location = sanitizeText(body.location, 80) || 'Global Donor';
    const paymentMethod = body.paymentMethod === 'Crypto' ? 'Crypto' : 'PayPal';
    const paymentDetail =
      sanitizeText(body.paymentDetail, 80) ||
      `${paymentMethod} Verified · $${(Number(body.amountUsd) || 500).toLocaleString()}`;
    const amountUsd = Math.max(10, Math.min(100_000_000, Number(body.amountUsd) || 500));
    const regionFunded = sanitizeText(body.regionFunded, 100) || 'Sudan · Financial Relief';
    const rating = Math.max(1, Math.min(5, Math.round(Number(body.rating) || 5)));
    const status = body.status === 'hidden' ? 'hidden' : 'published';

    if (!name || !quote) {
      res.status(400).json({ error: 'Donor name and review quote are required.' });
      return;
    }

    const review: DonorReviewRecord = {
      id: `rev-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      name,
      role,
      organization,
      location,
      paymentMethod,
      paymentDetail,
      amountUsd,
      regionFunded,
      date:
        sanitizeText(body.date, 40) ||
        new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      rating,
      quote,
      status,
      createdAt: new Date().toISOString(),
    };

    store.reviews.unshift(review);
    saveStore(store);
    res.status(201).json({ review, reviews: store.reviews });
  });

  app.patch('/api/admin/reviews/:id', requireAdmin, (req: Request, res: Response) => {
    const id = sanitizeText(req.params.id, 64);
    const target = store.reviews.find((r) => r.id === id);
    if (!target) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }

    const body = req.body || {};
    if (body.status === 'published' || body.status === 'hidden') {
      target.status = body.status;
    }
    if (typeof body.name === 'string' && body.name.trim()) {
      target.name = sanitizeText(body.name, 80);
    }
    if (typeof body.quote === 'string' && body.quote.trim()) {
      target.quote = sanitizeText(body.quote, 900);
    }
    if (typeof body.role === 'string') {
      target.role = sanitizeText(body.role, 80) || target.role;
    }
    if (typeof body.organization === 'string') {
      target.organization = sanitizeText(body.organization, 90) || target.organization;
    }
    if (body.rating !== undefined) {
      target.rating = Math.max(1, Math.min(5, Math.round(Number(body.rating) || target.rating)));
    }

    saveStore(store);
    res.json({ review: target, reviews: store.reviews });
  });

  app.delete('/api/admin/reviews/:id', requireAdmin, (req: Request, res: Response) => {
    const id = sanitizeText(req.params.id, 64);
    const before = store.reviews.length;
    store.reviews = store.reviews.filter((r) => r.id !== id);
    if (store.reviews.length === before) {
      res.status(404).json({ error: 'Review not found.' });
      return;
    }
    saveStore(store);
    res.json({ reviews: store.reviews });
  });

  app.patch('/api/admin/donations/:id', requireAdmin, (req: Request, res: Response) => {
    const id = sanitizeText(req.params.id, 64);
    const target = store.donations.find((d) => d.id === id);
    if (!target) {
      res.status(404).json({ error: 'Donation record not found.' });
      return;
    }
    const status = req.body?.status;
    if (status === 'Verified' || status === 'Settled' || status === 'Pending') {
      target.status = status;
    }
    saveStore(store);
    res.json({ donation: target, donations: store.donations });
  });

  app.post('/api/admin/password', requireAdmin, (req: Request, res: Response) => {
    const newPass = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (newPass.length < 8) {
      res.status(400).json({ error: 'New password must be at least 8 characters.' });
      return;
    }
    const newSalt = crypto.randomBytes(16).toString('hex');
    const newHash = crypto.scryptSync(newPass, newSalt, 64).toString('hex');
    store.adminSalt = newSalt;
    store.adminHash = newHash;
    saveStore(store);
    res.json({ success: true });
  });

  app.all('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // ------------------------------------------------------------------
  // Vite Middleware (Dev) or Static Assets (Production)
  // ------------------------------------------------------------------

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { dotfiles: 'ignore' }));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Aurelia Global Relief server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
