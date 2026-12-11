<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

$dataDir = dirname(__DIR__) . '/data';
$storePath = $dataDir . '/ngo-store.json';
$secretPath = $dataDir . '/.session-secret';

if (!is_dir($dataDir)) {
    @mkdir($dataDir, 0755, true);
}

// Default salted PBKDF2-SHA256 admin digest (no plaintext password stored)
const DEFAULT_ADMIN_USERNAME = 'Aurelie-2026-IMF';
const DEFAULT_ADMIN_SALT = 'a97b6daf3aab047246c5cd4437a3bc70';
const DEFAULT_ADMIN_HASH = 'b47923a62c245729b88c4b58284372190413ec8c3a6d7ddcc4934b1da72194c2';

function getSessionSecret(string $secretPath): string {
    $envSecret = getenv('SESSION_SECRET');
    if (is_string($envSecret) && strlen($envSecret) >= 32) {
        return $envSecret;
    }
    if (file_exists($secretPath)) {
        $saved = trim((string)file_get_contents($secretPath));
        if (strlen($saved) >= 32) {
            return $saved;
        }
    }
    $generated = bin2hex(random_bytes(32));
    @file_put_contents($secretPath, $generated, LOCK_EX);
    return $generated;
}

$sessionSecret = getSessionSecret($secretPath);

function respond(int $status, array $payload): void {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function sanitizeText($val, int $maxLen = 500): string {
    if (!is_string($val)) return '';
    $cleaned = preg_replace('/[\x00-\x1F\x7F]/u', '', $val) ?? '';
    return mb_substr(trim($cleaned), 0, $maxLen);
}

function sanitizePayPalTag(string $raw): string {
    $cleaned = trim($raw);
    $cleaned = preg_replace('#^https?://(www\.)?paypal\.me/#i', '', $cleaned) ?? $cleaned;
    $cleaned = ltrim($cleaned, '@');
    $cleaned = preg_replace('/[^a-zA-Z0-9._-]/', '', $cleaned) ?? '';
    return substr($cleaned, 0, 64);
}

function createInitialStore(): array {
    $now = gmdate('c');
    return [
        'adminUsername' => DEFAULT_ADMIN_USERNAME,
        'adminSalt' => DEFAULT_ADMIN_SALT,
        'adminHash' => DEFAULT_ADMIN_HASH,
        'revokedTokens' => [],
        'paypalConfig' => [
            'paypalTag' => 'AureliaGlobalRelief',
            'paypalEmail' => 'treasury@aureliaglobalrelief.org',
            'merchantName' => 'Aurelia Global Relief Foundation',
            'currency' => 'USD',
            'enabled' => true,
            'updatedAt' => $now,
        ],
        'cryptoWallets' => [
            [
                'id' => 'wallet-btc',
                'symbol' => 'BTC',
                'name' => 'Bitcoin',
                'network' => 'Bitcoin Mainnet',
                'address' => 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
                'usdPrice' => 96400,
                'confirmationTime' => '~10 minutes',
                'note' => 'Institutional cold-vault settlement converted instantaneously for cross-border relief liquidity.',
                'enabled' => true,
                'updatedAt' => $now,
            ],
            [
                'id' => 'wallet-eth',
                'symbol' => 'ETH',
                'name' => 'Ethereum',
                'network' => 'Ethereum Mainnet',
                'address' => '0x9A42F8C10b3E66D491a7B208C1F58E30D94A22B7',
                'usdPrice' => 3420,
                'confirmationTime' => '~15 seconds',
                'note' => 'Smart-contract verified humanitarian treasury wallet audited quarterly in Geneva.',
                'enabled' => true,
                'updatedAt' => $now,
            ],
            [
                'id' => 'wallet-usdt',
                'symbol' => 'USDT',
                'name' => 'Tether',
                'network' => 'TRON (TRC-20)',
                'address' => 'TQn9Y2khEsLJW1ChVWFMSMeRDow5KcbLSE',
                'usdPrice' => 1,
                'confirmationTime' => '~3 seconds',
                'note' => 'Direct regional liquidity rail utilized across Middle East & East Africa vendor corridors.',
                'enabled' => true,
                'updatedAt' => $now,
            ],
            [
                'id' => 'wallet-usdc',
                'symbol' => 'USDC',
                'name' => 'USD Coin',
                'network' => 'Ethereum / Base (ERC-20)',
                'address' => '0x71C9A4E8b2F30D91C5E482b8890D1F42A3E98C12',
                'usdPrice' => 1,
                'confirmationTime' => '~12 seconds',
                'note' => 'Zero-volatility 1:1 USD humanitarian settlement directly into UN-audited field treasury.',
                'enabled' => true,
                'updatedAt' => $now,
            ],
            [
                'id' => 'wallet-sol',
                'symbol' => 'SOL',
                'name' => 'Solana',
                'network' => 'Solana Mainnet',
                'address' => 'Aur7L9vK3mP2xQ8nR5wZ1tY4bC6dF9gH2jK8mN3pQ5vX',
                'usdPrice' => 215,
                'confirmationTime' => '~0.4 seconds',
                'note' => 'Sub-second low-fee relief settlement ideal for rapid crisis response disbursements.',
                'enabled' => true,
                'updatedAt' => $now,
            ],
        ],
        'reviews' => [
            [
                'id' => 'rev-1',
                'name' => 'Dr. Julian Vance',
                'role' => 'Chief of Trauma Surgery',
                'organization' => 'Zurich University Hospital',
                'location' => 'Zurich, Switzerland',
                'paymentMethod' => 'PayPal',
                'paymentDetail' => 'PayPal Recurring · $2,500/mo',
                'amountUsd' => 2500,
                'regionFunded' => 'Palestine (Gaza) · Medical & WHO',
                'date' => 'November 2026',
                'rating' => 5,
                'quote' => 'Before supporting Aurelia Global Relief, our surgical charity struggled to confirm whether donated funds reached actual operating theaters. Within 18 days of our PayPal grant, we received serialized WHO airway kit manifests and field audit logs from Deir al-Balah.',
                'status' => 'published',
                'createdAt' => $now,
            ],
            [
                'id' => 'rev-2',
                'name' => 'Elena Rostova-Kerr',
                'role' => 'Managing Partner',
                'organization' => 'Northstar Sovereign Endowment',
                'location' => 'London, United Kingdom',
                'paymentMethod' => 'Crypto',
                'paymentDetail' => 'USDC (Base) · $25,000 Grant',
                'amountUsd' => 25000,
                'regionFunded' => 'Ukraine · Winter & Shelter',
                'date' => 'October 2026',
                'rating' => 5,
                'quote' => 'Traditional wire transfers took 11 days to clear during the Kharkiv blackouts. Settling $25,000 in USDC through Aurelia’s on-chain treasury took twelve seconds and funded two hospital backup micro-grids before the first November frost.',
                'status' => 'published',
                'createdAt' => $now,
            ],
            [
                'id' => 'rev-3',
                'name' => 'Marcus T. Okonkwo',
                'role' => 'Director of Infrastructure',
                'organization' => 'Meridian Clean Energy Group',
                'location' => 'Toronto, Canada',
                'paymentMethod' => 'Crypto',
                'paymentDetail' => 'BTC Settlement · $8,400',
                'amountUsd' => 8400,
                'regionFunded' => 'Yemen · Food & Nutrition',
                'date' => 'September 2026',
                'rating' => 5,
                'quote' => 'What convinced me was the joint WHO and UNICEF engineering accountability. My Bitcoin contribution co-financed a solar desalination pump in Taiz, and the documentary archive plus quarterly telemetry proved every dollar reached hardware in the field.',
                'status' => 'published',
                'createdAt' => $now,
            ],
            [
                'id' => 'rev-4',
                'name' => 'Claire Beaumont',
                'role' => 'Philanthropic Advisor',
                'organization' => 'Fondation Léman',
                'location' => 'Geneva, Switzerland',
                'paymentMethod' => 'PayPal',
                'paymentDetail' => 'PayPal Verified · $5,000',
                'amountUsd' => 5000,
                'regionFunded' => 'Sudan · Financial Relief',
                'date' => 'December 2026',
                'rating' => 5,
                'quote' => 'Aurelia’s direct household cash-arm model in Darfur respects human dignity. Instead of rigid overhead, mothers received direct mobile stipends alongside UN WFP food corridors, and our Geneva team verified the 96.4% deployment ratio independently.',
                'status' => 'published',
                'createdAt' => $now,
            ],
            [
                'id' => 'rev-5',
                'name' => 'Kenji Takahashi',
                'role' => 'Principal Protocol Architect',
                'organization' => 'Kuroda Labs',
                'location' => 'Tokyo, Japan',
                'paymentMethod' => 'Crypto',
                'paymentDetail' => 'ETH · $4,200 Grant',
                'amountUsd' => 4200,
                'regionFunded' => 'Somalia · Food & Nutrition',
                'date' => 'August 2026',
                'rating' => 5,
                'quote' => 'Most NGOs treat crypto donors as an afterthought. Aurelia provided an instant verifiable grant certificate, transparent wallet custody, and clear impact reporting from Baidoa’s solar drip-irrigation clinics.',
                'status' => 'published',
                'createdAt' => $now,
            ],
            [
                'id' => 'rev-6',
                'name' => 'Amara Diallo',
                'role' => 'Pediatrician & Monthly Patron',
                'organization' => 'Clinique Saint-Louis',
                'location' => 'Paris, France',
                'paymentMethod' => 'PayPal',
                'paymentDetail' => 'PayPal Monthly · $150/mo',
                'amountUsd' => 150,
                'regionFunded' => 'DR Congo · Winter & Shelter',
                'date' => 'October 2026',
                'rating' => 5,
                'quote' => 'Even at $150 a month via PayPal, Aurelia treats every donor like an institutional partner. Knowing my contribution pays local Congolese builders to raise weatherproof family homes and solar classrooms makes this the most trustworthy NGO I have ever backed.',
                'status' => 'published',
                'createdAt' => $now,
            ],
        ],
        'donations' => [
            [
                'id' => 'don-seed-1',
                'certificateId' => 'AUR-PP-849201',
                'donorName' => 'Claire Beaumont',
                'donorEmail' => 'c.beaumont@fondationleman.ch',
                'dedicationNote' => 'Darfur household stipend allocation',
                'amountUsd' => 5000,
                'frequency' => 'one-time',
                'missionId' => 'sudan',
                'missionTitle' => 'Sudan',
                'aidArm' => 'Direct Financial Cash Grant',
                'paymentMethod' => 'PayPal',
                'paymentDetail' => 'PayPal Verified · $5,000',
                'recipientTarget' => 'paypal.me/AureliaGlobalRelief (treasury@aureliaglobalrelief.org)',
                'txReference' => 'PAYPAL-9F83K20M',
                'paypalCheckoutUrl' => 'https://www.paypal.me/AureliaGlobalRelief/5000',
                'status' => 'Settled',
                'timestamp' => 'December 8, 2026',
                'createdAt' => $now,
            ],
            [
                'id' => 'don-seed-2',
                'certificateId' => 'AUR-OC-592014',
                'donorName' => 'Elena Rostova-Kerr',
                'donorEmail' => 'elena@northstarendowment.uk',
                'dedicationNote' => 'Kharkiv pediatric ICU micro-grid power',
                'amountUsd' => 25000,
                'frequency' => 'one-time',
                'missionId' => 'ukraine',
                'missionTitle' => 'Ukraine',
                'aidArm' => 'Emergency Solar & Shelter Unit',
                'paymentMethod' => 'Crypto',
                'paymentDetail' => 'USDC (Ethereum) · $25,000',
                'recipientTarget' => '0x71C9A4E8b2F30D91C5E482b8890D1F42A3E98C12',
                'cryptoSymbol' => 'USDC',
                'cryptoAmount' => '25000.00',
                'txReference' => '0x8b4c91f2a3e71d09c44120ab7f5c1189e0a12b4e',
                'status' => 'Settled',
                'timestamp' => 'December 6, 2026',
                'createdAt' => $now,
            ],
        ],
    ];
}

function loadStore(string $storePath): array {
    if (!file_exists($storePath)) {
        $initial = createInitialStore();
        @file_put_contents($storePath, json_encode($initial, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES), LOCK_EX);
        return $initial;
    }
    $raw = @file_get_contents($storePath);
    $decoded = is_string($raw) ? json_decode($raw, true) : null;
    if (!is_array($decoded)) {
        $initial = createInitialStore();
        @file_put_contents($storePath, json_encode($initial, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES), LOCK_EX);
        return $initial;
    }
    return $decoded;
}

function saveStore(string $storePath, array $store): void {
    @file_put_contents($storePath, json_encode($store, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES), LOCK_EX);
}

function base64UrlEncode(string $data): string {
    return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
}

function base64UrlDecode(string $data): string {
    return base64_decode(strtr($data, '-_', '+/')) ?: '';
}

function signAdminToken(string $username, string $secret): array {
    $jti = bin2hex(random_bytes(16));
    $expiresAt = (time() + 28800) * 1000;
    $payload = base64UrlEncode((string)json_encode(['sub' => $username, 'jti' => $jti, 'exp' => $expiresAt]));
    $sig = base64UrlEncode(hash_hmac('sha256', $payload, $secret, true));
    return ['token' => $payload . '.' . $sig, 'expiresAt' => $expiresAt];
}

function getBearerToken(): ?string {
    $auth = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
    if (!$auth && function_exists('getallheaders')) {
        foreach (getallheaders() as $k => $v) {
            if (strtolower((string)$k) === 'authorization') {
                $auth = (string)$v;
                break;
            }
        }
    }
    if (stripos($auth, 'Bearer ') === 0) {
        return trim(substr($auth, 7));
    }
    return null;
}

function requireAdmin(array $store, string $secret): array {
    $token = getBearerToken();
    if (!$token) respond(401, ['error' => 'Admin authentication required.']);
    $parts = explode('.', $token);
    if (count($parts) !== 2) respond(401, ['error' => 'Invalid session token.']);
    [$payload, $sig] = $parts;
    $expectedSig = base64UrlEncode(hash_hmac('sha256', $payload, $secret, true));
    if (!hash_equals($expectedSig, $sig)) respond(401, ['error' => 'Invalid session signature.']);
    $decoded = json_decode(base64UrlDecode($payload), true);
    if (!is_array($decoded) || empty($decoded['sub']) || empty($decoded['jti']) || empty($decoded['exp'])) {
        respond(401, ['error' => 'Invalid token payload.']);
    }
    if ((time() * 1000) > (int)$decoded['exp']) {
        respond(401, ['error' => 'Admin session expired.']);
    }
    if (in_array($decoded['jti'], $store['revokedTokens'] ?? [], true)) {
        respond(401, ['error' => 'Admin session revoked.']);
    }
    return $decoded;
}

function getJsonBody(): array {
    $raw = file_get_contents('php://input');
    if (!$raw) return [];
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

$missionTitles = [
    'global' => 'Global Rapid Emergency Reserve',
    'sudan' => 'Sudan',
    'gaza' => 'Palestine (Gaza)',
    'ukraine' => 'Ukraine',
    'yemen' => 'Yemen',
    'somalia' => 'Somalia',
    'congo' => 'DR Congo',
    'syria' => 'Syria',
    'afghanistan' => 'Afghanistan',
];

$store = loadStore($storePath);
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$route = trim((string)($_GET['route'] ?? ''), '/');
if ($route === '') {
    $uriPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
    $route = trim((string)preg_replace('#^/api/?#', '', $uriPath), '/');
}

// Public routes
if ($method === 'GET' && $route === 'config/payments') {
    $activeWallets = array_values(array_filter($store['cryptoWallets'] ?? [], fn($w) => !empty($w['enabled'])));
    respond(200, [
        'paypalConfig' => $store['paypalConfig'],
        'cryptoWallets' => $activeWallets,
    ]);
}

if ($method === 'GET' && $route === 'reviews') {
    $published = array_values(array_filter($store['reviews'] ?? [], fn($r) => ($r['status'] ?? '') === 'published'));
    respond(200, ['reviews' => $published]);
}

if ($method === 'POST' && $route === 'reviews') {
    $body = getJsonBody();
    $name = sanitizeText($body['name'] ?? '', 80);
    $quote = sanitizeText($body['quote'] ?? '', 900);
    if ($name === '' || $quote === '') {
        respond(400, ['error' => 'Donor name and review message are required.']);
    }
    $paymentMethod = ($body['paymentMethod'] ?? '') === 'Crypto' ? 'Crypto' : 'PayPal';
    $amountUsd = max(10, min(100000000, (float)($body['amountUsd'] ?? 100)));
    $rating = max(1, min(5, (int)round((float)($body['rating'] ?? 5))));
    $newReview = [
        'id' => 'rev-' . time() . '-' . bin2hex(random_bytes(3)),
        'name' => $name,
        'role' => sanitizeText($body['role'] ?? '', 80) ?: 'Verified Humanitarian Patron',
        'organization' => sanitizeText($body['organization'] ?? '', 90) ?: 'Private Philanthropist',
        'location' => sanitizeText($body['location'] ?? '', 80) ?: 'Global Donor',
        'paymentMethod' => $paymentMethod,
        'paymentDetail' => $paymentMethod . ' Verified · $' . number_format($amountUsd),
        'amountUsd' => $amountUsd,
        'regionFunded' => sanitizeText($body['regionFunded'] ?? '', 100) ?: 'Sudan · Financial Relief',
        'date' => date('F Y'),
        'rating' => $rating,
        'quote' => $quote,
        'status' => 'published',
        'createdAt' => gmdate('c'),
    ];
    array_unshift($store['reviews'], $newReview);
    saveStore($storePath, $store);
    respond(201, ['review' => $newReview]);
}

if ($method === 'POST' && $route === 'donations') {
    $body = getJsonBody();
    $paymentMethod = ($body['paymentMethod'] ?? '') === 'Crypto' ? 'Crypto' : 'PayPal';
    $frequency = ($body['frequency'] ?? '') === 'monthly' ? 'monthly' : 'one-time';
    $amountUsd = (float)($body['amountUsd'] ?? 0);
    $missionId = sanitizeText($body['missionId'] ?? 'global', 40) ?: 'global';
    $missionTitle = $missionTitles[$missionId] ?? 'Global Rapid Emergency Reserve';
    $aidArm = sanitizeText($body['aidArm'] ?? '', 80) ?: 'Direct Financial Cash Grant';
    $dedicationNote = sanitizeText($body['dedicationNote'] ?? '', 240);

    if (!is_finite($amountUsd) || $amountUsd < 10 || $amountUsd > 50000000) {
        respond(400, ['error' => 'Contribution amount must be between $10 and $50,000,000.']);
    }

    $donorName = sanitizeText($body['donorName'] ?? '', 80);
    $donorEmail = sanitizeText($body['donorEmail'] ?? '', 120);

    if ($paymentMethod === 'PayPal') {
        $pp = $store['paypalConfig'];
        if (empty($pp['enabled'])) {
            respond(400, ['error' => 'PayPal receiving rail is currently paused by administration.']);
        }
        if ($donorName === '' || strpos($donorEmail, '@') === false) {
            respond(400, ['error' => 'Full name and a valid email address are required for PayPal donations.']);
        }
        $activeTag = sanitizePayPalTag((string)($pp['paypalTag'] ?? ''));
        $activeEmail = (string)($pp['paypalEmail'] ?? '');
        if ($activeTag === '' && $activeEmail === '') {
            respond(400, ['error' => 'PayPal recipient details are not configured yet.']);
        }
        $certId = 'AUR-PP-' . random_int(100000, 999999);
        $txRef = 'PAYPAL-' . strtoupper(bin2hex(random_bytes(4)));
        $checkoutUrl = $activeTag !== ''
            ? 'https://www.paypal.me/' . rawurlencode($activeTag) . '/' . number_format($amountUsd, 2, '.', '')
            : 'https://www.paypal.com/donate/?business=' . rawurlencode($activeEmail) . '&amount=' . number_format($amountUsd, 2, '.', '') . '&currency_code=' . ($pp['currency'] ?? 'USD');

        $donation = [
            'id' => 'don-' . time() . '-' . bin2hex(random_bytes(3)),
            'certificateId' => $certId,
            'donorName' => $donorName,
            'donorEmail' => $donorEmail,
            'dedicationNote' => $dedicationNote,
            'amountUsd' => $amountUsd,
            'frequency' => $frequency,
            'missionId' => $missionId,
            'missionTitle' => $missionTitle,
            'aidArm' => $aidArm,
            'paymentMethod' => 'PayPal',
            'paymentDetail' => $frequency === 'monthly'
                ? 'PayPal Monthly · $' . number_format($amountUsd) . '/mo'
                : 'PayPal Verified · $' . number_format($amountUsd),
            'recipientTarget' => $activeTag !== '' ? 'paypal.me/' . $activeTag . ' (' . $activeEmail . ')' : $activeEmail,
            'txReference' => $txRef,
            'paypalCheckoutUrl' => $checkoutUrl,
            'status' => 'Verified',
            'timestamp' => date('F j, Y'),
            'createdAt' => gmdate('c'),
        ];
        array_unshift($store['donations'], $donation);
        saveStore($storePath, $store);
        respond(201, ['donation' => $donation]);
    }

    $walletId = sanitizeText($body['walletId'] ?? '', 64);
    $symbol = strtoupper(sanitizeText($body['cryptoSymbol'] ?? '', 16));
    $matchedWallet = null;
    foreach ($store['cryptoWallets'] as $w) {
        if (!empty($w['enabled']) && ($w['id'] === $walletId || strtoupper($w['symbol']) === $symbol)) {
            $matchedWallet = $w;
            break;
        }
    }
    if (!$matchedWallet) {
        respond(400, ['error' => 'Selected cryptocurrency wallet is unavailable or disabled.']);
    }
    if ($donorName === '') $donorName = 'Anonymous On-Chain Patron';
    if ($donorEmail === '') $donorEmail = 'on-chain@aureliaglobalrelief.org';

    $usdPrice = (float)$matchedWallet['usdPrice'];
    $cryptoAmount = $usdPrice >= 100
        ? number_format($amountUsd / $usdPrice, 5, '.', '')
        : number_format($amountUsd / $usdPrice, 2, '.', '');
    $txInput = sanitizeText($body['txReference'] ?? '', 140);
    $certId = 'AUR-OC-' . random_int(100000, 999999);
    $resolvedTx = $txInput !== '' ? $txInput : '0x' . bin2hex(random_bytes(16));

    $donation = [
        'id' => 'don-' . time() . '-' . bin2hex(random_bytes(3)),
        'certificateId' => $certId,
        'donorName' => $donorName,
        'donorEmail' => $donorEmail,
        'dedicationNote' => $dedicationNote,
        'amountUsd' => $amountUsd,
        'frequency' => $frequency,
        'missionId' => $missionId,
        'missionTitle' => $missionTitle,
        'aidArm' => $aidArm,
        'paymentMethod' => 'Crypto',
        'paymentDetail' => $matchedWallet['symbol'] . ' (' . explode(' ', $matchedWallet['network'])[0] . ') · $' . number_format($amountUsd),
        'recipientTarget' => $matchedWallet['address'],
        'cryptoSymbol' => $matchedWallet['symbol'],
        'cryptoAmount' => $cryptoAmount,
        'txReference' => $resolvedTx,
        'status' => $txInput !== '' ? 'Settled' : 'Verified',
        'timestamp' => date('F j, Y'),
        'createdAt' => gmdate('c'),
    ];
    array_unshift($store['donations'], $donation);
    saveStore($storePath, $store);
    respond(201, ['donation' => $donation]);
}

// Admin authentication
if ($method === 'POST' && $route === 'admin/login') {
    $body = getJsonBody();
    $username = sanitizeText($body['username'] ?? '', 80);
    $password = is_string($body['password'] ?? null) ? $body['password'] : '';
    if ($username === '' || $password === '') {
        respond(400, ['error' => 'Username and password are required.']);
    }

    $storedUser = (string)($store['adminUsername'] ?? DEFAULT_ADMIN_USERNAME);
    $storedSalt = (string)($store['adminSalt'] ?? DEFAULT_ADMIN_SALT);
    $storedHash = (string)($store['adminHash'] ?? DEFAULT_ADMIN_HASH);

    $derived = hash_pbkdf2('sha256', $password, $storedSalt, 100000, 64, false);
    $valid = hash_equals($storedUser, $username) && hash_equals($storedHash, $derived);
    if (!$valid) {
        respond(401, ['error' => 'Invalid administrator credentials.']);
    }
    $tok = signAdminToken($username, $sessionSecret);
    respond(200, ['token' => $tok['token'], 'username' => $username, 'expiresAt' => $tok['expiresAt']]);
}

if ($method === 'GET' && $route === 'admin/session') {
    $decoded = requireAdmin($store, $sessionSecret);
    respond(200, ['authenticated' => true, 'username' => $decoded['sub']]);
}

if ($method === 'POST' && $route === 'admin/logout') {
    $decoded = requireAdmin($store, $sessionSecret);
    $store['revokedTokens'][] = $decoded['jti'];
    saveStore($storePath, $store);
    respond(200, ['success' => true]);
}

if ($method === 'GET' && $route === 'admin/dashboard') {
    requireAdmin($store, $sessionSecret);
    $donations = $store['donations'] ?? [];
    $reviews = $store['reviews'] ?? [];
    $wallets = $store['cryptoWallets'] ?? [];
    $totalRaised = array_sum(array_map(fn($d) => (float)($d['amountUsd'] ?? 0), $donations));
    $paypalTotal = array_sum(array_map(fn($d) => ($d['paymentMethod'] ?? '') === 'PayPal' ? (float)$d['amountUsd'] : 0, $donations));
    $cryptoTotal = array_sum(array_map(fn($d) => ($d['paymentMethod'] ?? '') === 'Crypto' ? (float)$d['amountUsd'] : 0, $donations));
    respond(200, [
        'paypalConfig' => $store['paypalConfig'],
        'cryptoWallets' => $wallets,
        'reviews' => $reviews,
        'donations' => $donations,
        'stats' => [
            'totalRaisedUsd' => $totalRaised,
            'paypalTotalUsd' => $paypalTotal,
            'cryptoTotalUsd' => $cryptoTotal,
            'totalDonations' => count($donations),
            'publishedReviews' => count(array_filter($reviews, fn($r) => ($r['status'] ?? '') === 'published')),
            'totalReviews' => count($reviews),
            'activeWallets' => count(array_filter($wallets, fn($w) => !empty($w['enabled']))),
        ],
    ]);
}

if ($method === 'PUT' && $route === 'admin/paypal') {
    requireAdmin($store, $sessionSecret);
    $body = getJsonBody();
    $tag = sanitizePayPalTag((string)($body['paypalTag'] ?? ''));
    $email = sanitizeText($body['paypalEmail'] ?? '', 120);
    $merchant = sanitizeText($body['merchantName'] ?? '', 120) ?: 'Aurelia Global Relief Foundation';
    $currency = in_array(($body['currency'] ?? 'USD'), ['USD', 'EUR', 'GBP'], true) ? $body['currency'] : 'USD';
    $enabled = !empty($body['enabled']);
    if ($tag === '' && $email === '') {
        respond(400, ['error' => 'Provide either a PayPal.me tag or a PayPal merchant email.']);
    }
    if ($email !== '' && strpos($email, '@') === false) {
        respond(400, ['error' => 'Please enter a valid PayPal email address.']);
    }
    $store['paypalConfig'] = [
        'paypalTag' => $tag,
        'paypalEmail' => $email,
        'merchantName' => $merchant,
        'currency' => $currency,
        'enabled' => $enabled,
        'updatedAt' => gmdate('c'),
    ];
    saveStore($storePath, $store);
    respond(200, ['paypalConfig' => $store['paypalConfig']]);
}

if ($method === 'PUT' && $route === 'admin/crypto') {
    requireAdmin($store, $sessionSecret);
    $body = getJsonBody();
    if (!is_array($body['wallets'] ?? null)) {
        respond(400, ['error' => 'Invalid wallet payload.']);
    }
    $updated = [];
    foreach ($body['wallets'] as $item) {
        $symbol = strtoupper(sanitizeText($item['symbol'] ?? '', 12));
        $address = sanitizeText($item['address'] ?? '', 140);
        $usdPrice = (float)($item['usdPrice'] ?? 0);
        if ($symbol === '' || $address === '' || $usdPrice <= 0) {
            respond(400, ['error' => 'Wallet symbol, address, and positive USD rate are required.']);
        }
        $updated[] = [
            'id' => sanitizeText($item['id'] ?? '', 40) ?: 'wallet-' . strtolower($symbol) . '-' . time(),
            'symbol' => $symbol,
            'name' => sanitizeText($item['name'] ?? '', 40) ?: $symbol,
            'network' => sanitizeText($item['network'] ?? '', 60) ?: $symbol . ' Mainnet',
            'address' => $address,
            'usdPrice' => $usdPrice,
            'confirmationTime' => sanitizeText($item['confirmationTime'] ?? '', 40) ?: '~15 seconds',
            'note' => sanitizeText($item['note'] ?? '', 220),
            'enabled' => !empty($item['enabled']),
            'updatedAt' => gmdate('c'),
        ];
    }
    $store['cryptoWallets'] = $updated;
    saveStore($storePath, $store);
    respond(200, ['cryptoWallets' => $updated]);
}

if ($method === 'POST' && $route === 'admin/crypto') {
    requireAdmin($store, $sessionSecret);
    $body = getJsonBody();
    $symbol = strtoupper(sanitizeText($body['symbol'] ?? '', 12));
    $address = sanitizeText($body['address'] ?? '', 140);
    $usdPrice = (float)($body['usdPrice'] ?? 0);
    if ($symbol === '' || $address === '' || $usdPrice <= 0) {
        respond(400, ['error' => 'Crypto symbol, wallet address, and positive USD price are required.']);
    }
    $wallet = [
        'id' => 'wallet-' . strtolower($symbol) . '-' . time(),
        'symbol' => $symbol,
        'name' => sanitizeText($body['name'] ?? '', 40) ?: $symbol,
        'network' => sanitizeText($body['network'] ?? '', 60) ?: $symbol . ' Mainnet',
        'address' => $address,
        'usdPrice' => $usdPrice,
        'confirmationTime' => sanitizeText($body['confirmationTime'] ?? '', 40) ?: '~15 seconds',
        'note' => sanitizeText($body['note'] ?? '', 220) ?: 'Verified humanitarian treasury settlement address.',
        'enabled' => true,
        'updatedAt' => gmdate('c'),
    ];
    $store['cryptoWallets'][] = $wallet;
    saveStore($storePath, $store);
    respond(201, ['wallet' => $wallet, 'cryptoWallets' => $store['cryptoWallets']]);
}

if ($method === 'DELETE' && preg_match('#^admin/crypto/([^/]+)$#', $route, $m)) {
    requireAdmin($store, $sessionSecret);
    $id = $m[1];
    $before = count($store['cryptoWallets']);
    $store['cryptoWallets'] = array_values(array_filter($store['cryptoWallets'], fn($w) => $w['id'] !== $id));
    if (count($store['cryptoWallets']) === $before) respond(404, ['error' => 'Wallet not found.']);
    saveStore($storePath, $store);
    respond(200, ['cryptoWallets' => $store['cryptoWallets']]);
}

if ($method === 'POST' && $route === 'admin/reviews') {
    requireAdmin($store, $sessionSecret);
    $body = getJsonBody();
    $name = sanitizeText($body['name'] ?? '', 80);
    $quote = sanitizeText($body['quote'] ?? '', 900);
    if ($name === '' || $quote === '') respond(400, ['error' => 'Donor name and review quote are required.']);
    $paymentMethod = ($body['paymentMethod'] ?? '') === 'Crypto' ? 'Crypto' : 'PayPal';
    $amountUsd = max(10, min(100000000, (float)($body['amountUsd'] ?? 500)));
    $review = [
        'id' => 'rev-' . time() . '-' . bin2hex(random_bytes(3)),
        'name' => $name,
        'role' => sanitizeText($body['role'] ?? '', 80) ?: 'Verified Humanitarian Patron',
        'organization' => sanitizeText($body['organization'] ?? '', 90) ?: 'Private Philanthropist',
        'location' => sanitizeText($body['location'] ?? '', 80) ?: 'Global Donor',
        'paymentMethod' => $paymentMethod,
        'paymentDetail' => sanitizeText($body['paymentDetail'] ?? '', 80) ?: $paymentMethod . ' Verified · $' . number_format($amountUsd),
        'amountUsd' => $amountUsd,
        'regionFunded' => sanitizeText($body['regionFunded'] ?? '', 100) ?: 'Sudan · Financial Relief',
        'date' => sanitizeText($body['date'] ?? '', 40) ?: date('F Y'),
        'rating' => max(1, min(5, (int)round((float)($body['rating'] ?? 5)))),
        'quote' => $quote,
        'status' => ($body['status'] ?? '') === 'hidden' ? 'hidden' : 'published',
        'createdAt' => gmdate('c'),
    ];
    array_unshift($store['reviews'], $review);
    saveStore($storePath, $store);
    respond(201, ['review' => $review, 'reviews' => $store['reviews']]);
}

if ($method === 'PATCH' && preg_match('#^admin/reviews/([^/]+)$#', $route, $m)) {
    requireAdmin($store, $sessionSecret);
    $id = $m[1];
    $body = getJsonBody();
    $found = null;
    foreach ($store['reviews'] as &$r) {
        if ($r['id'] === $id) {
            if (($body['status'] ?? '') === 'published' || ($body['status'] ?? '') === 'hidden') {
                $r['status'] = $body['status'];
            }
            if (!empty($body['name'])) $r['name'] = sanitizeText($body['name'], 80);
            if (!empty($body['quote'])) $r['quote'] = sanitizeText($body['quote'], 900);
            if (isset($body['role'])) $r['role'] = sanitizeText($body['role'], 80) ?: $r['role'];
            if (isset($body['organization'])) $r['organization'] = sanitizeText($body['organization'], 90) ?: $r['organization'];
            if (isset($body['rating'])) $r['rating'] = max(1, min(5, (int)round((float)$body['rating'])));
            $found = $r;
            break;
        }
    }
    unset($r);
    if (!$found) respond(404, ['error' => 'Review not found.']);
    saveStore($storePath, $store);
    respond(200, ['review' => $found, 'reviews' => $store['reviews']]);
}

if ($method === 'DELETE' && preg_match('#^admin/reviews/([^/]+)$#', $route, $m)) {
    requireAdmin($store, $sessionSecret);
    $id = $m[1];
    $before = count($store['reviews']);
    $store['reviews'] = array_values(array_filter($store['reviews'], fn($r) => $r['id'] !== $id));
    if (count($store['reviews']) === $before) respond(404, ['error' => 'Review not found.']);
    saveStore($storePath, $store);
    respond(200, ['reviews' => $store['reviews']]);
}

if ($method === 'PATCH' && preg_match('#^admin/donations/([^/]+)$#', $route, $m)) {
    requireAdmin($store, $sessionSecret);
    $id = $m[1];
    $body = getJsonBody();
    $found = null;
    foreach ($store['donations'] as &$d) {
        if ($d['id'] === $id) {
            if (in_array(($body['status'] ?? ''), ['Verified', 'Settled', 'Pending'], true)) {
                $d['status'] = $body['status'];
            }
            $found = $d;
            break;
        }
    }
    unset($d);
    if (!$found) respond(404, ['error' => 'Donation record not found.']);
    saveStore($storePath, $store);
    respond(200, ['donation' => $found, 'donations' => $store['donations']]);
}

if ($method === 'POST' && $route === 'admin/password') {
    requireAdmin($store, $sessionSecret);
    $body = getJsonBody();
    $newPass = is_string($body['newPassword'] ?? null) ? $body['newPassword'] : '';
    if (strlen($newPass) < 8) {
        respond(400, ['error' => 'New password must be at least 8 characters.']);
    }
    $newSalt = bin2hex(random_bytes(16));
    $newHash = hash_pbkdf2('sha256', $newPass, $newSalt, 100000, 64, false);
    $store['adminSalt'] = $newSalt;
    $store['adminHash'] = $newHash;
    saveStore($storePath, $store);
    respond(200, ['success' => true]);
}

respond(404, ['error' => 'API endpoint not found.']);
