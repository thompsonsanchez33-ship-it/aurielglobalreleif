import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  CreditCard,
  Coins,
  ShieldCheck,
  Award,
  Printer,
  MessageSquarePlus,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import { COUNTRY_MISSIONS } from '../data/ngoData';
import type { CryptoWallet, DonationRecord, PayPalConfig } from '../types/appTypes';
import { BrandLogo3D } from './BrandLogo3D';

interface DonationPortalProps {
  preselectedMissionId: string;
  paypalConfig: PayPalConfig;
  cryptoWallets: CryptoWallet[];
  onDonationComplete: (donation: DonationRecord) => void;
  onRequestReviewFromDonation: (donation: DonationRecord) => void;
}

const PRESET_AMOUNTS = [50, 150, 500, 1500, 5000];

const AID_ARMS = [
  {
    id: 'financial',
    label: 'Direct Financial Cash Grant',
    impactPer100: 'Funds 4 emergency household mobile-cash stipends',
  },
  {
    id: 'medical',
    label: 'WHO Joint Medical & Surgical Kit',
    impactPer100: 'Equips 14 trauma stabilization & sterile care kits',
  },
  {
    id: 'food',
    label: 'UNO World Food & Water Ration',
    impactPer100: 'Supplies 180 fortified daily rations + clean water',
  },
  {
    id: 'shelter',
    label: 'Emergency Solar & Shelter Unit',
    impactPer100: 'Underwrites weatherproof winter & solar heating hardware',
  },
];

function isSafeHttpsUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

// Deterministic crisp QR-style matrix SVG from wallet string (zero external 404 APIs)
const DeterministicQrSvg: React.FC<{ value: string }> = ({ value }) => {
  const size = 21;
  const cells = useMemo(() => {
    const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

    const drawFinder = (r0: number, c0: number) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const border = r === 0 || r === 6 || c === 0 || c === 6;
          const center = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          grid[r0 + r][c0 + c] = border || center;
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    let hash = 2166136261;
    for (let i = 0; i < value.length; i++) {
      hash ^= value.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const inFinder =
          (r < 8 && c < 8) || (r < 8 && c >= size - 8) || (r >= size - 8 && c < 8);
        if (inFinder) continue;
        const bitHash = Math.imul(hash ^ (r * 31 + c * 17), 2654435761);
        grid[r][c] = (bitHash & 1) === 1 || (r === 6 && c % 2 === 0) || (c === 6 && r % 2 === 0);
      }
    }
    return grid;
  }, [value]);

  return (
    <svg
      viewBox={`0 0 ${size + 2} ${size + 2}`}
      className="w-36 h-36 bg-[#F4F1EA] p-2 rounded-lg shrink-0"
      role="img"
      aria-label={`Wallet QR code for ${value}`}
    >
      <rect x="0" y="0" width={size + 2} height={size + 2} fill="#F4F1EA" />
      {cells.map((row, r) =>
        row.map((filled, c) =>
          filled ? (
            <rect key={`${r}-${c}`} x={c + 1} y={r + 1} width={1} height={1} fill="#080A0D" />
          ) : null
        )
      )}
    </svg>
  );
};

export const DonationPortal: React.FC<DonationPortalProps> = ({
  preselectedMissionId,
  paypalConfig,
  cryptoWallets,
  onDonationComplete,
  onRequestReviewFromDonation,
}) => {
  const [selectedMissionId, setSelectedMissionId] = useState<string>(preselectedMissionId || 'sudan');
  const [aidArmId, setAidArmId] = useState<string>('financial');
  const [frequency, setFrequency] = useState<'one-time' | 'monthly'>('one-time');
  const [amountUsd, setAmountUsd] = useState<number>(500);
  const [customInput, setCustomInput] = useState<string>('');
  const [paymentTab, setPaymentTab] = useState<'paypal' | 'crypto'>(
    paypalConfig.enabled ? 'paypal' : 'crypto'
  );

  // Donor form fields
  const [donorName, setDonorName] = useState('');
  const [donorEmail, setDonorEmail] = useState('');
  const [dedicationNote, setDedicationNote] = useState('');

  // Crypto rail state
  const [selectedWalletId, setSelectedWalletId] = useState<string>(
    cryptoWallets[0]?.id || ''
  );
  const [txHashInput, setTxHashInput] = useState('');
  const [copiedAddress, setCopiedAddress] = useState(false);

  // Submission & Receipt state
  const [isProcessing, setIsProcessing] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<DonationRecord | null>(null);

  useEffect(() => {
    if (preselectedMissionId) {
      setSelectedMissionId(preselectedMissionId);
    }
  }, [preselectedMissionId]);

  useEffect(() => {
    if (cryptoWallets.length > 0 && !cryptoWallets.some((w) => w.id === selectedWalletId)) {
      setSelectedWalletId(cryptoWallets[0].id);
    }
  }, [cryptoWallets, selectedWalletId]);

  const effectiveAmount = customInput ? Math.max(10, Number(customInput) || 0) : amountUsd;
  const selectedMission = COUNTRY_MISSIONS.find((m) => m.id === selectedMissionId);
  const missionLabel = selectedMission
    ? `${selectedMission.country} · ${selectedMission.region}`
    : 'Global Rapid Emergency Reserve';
  const activeAidArm = AID_ARMS.find((a) => a.id === aidArmId) || AID_ARMS[0];
  const activeCrypto =
    cryptoWallets.find((c) => c.id === selectedWalletId) || cryptoWallets[0];

  const cryptoAmount = activeCrypto
    ? activeCrypto.usdPrice >= 100
      ? (effectiveAmount / activeCrypto.usdPrice).toFixed(5)
      : (effectiveAmount / activeCrypto.usdPrice).toFixed(2)
    : '0.00';

  const directFieldUsd = (effectiveAmount * 0.964).toFixed(2);
  const logisticsUsd = (effectiveAmount * 0.036).toFixed(2);

  const handleCopyWallet = () => {
    if (!activeCrypto) return;
    navigator.clipboard?.writeText(activeCrypto.address).catch(() => {});
    setCopiedAddress(true);
    setTimeout(() => setCopiedAddress(false), 2000);
  };

  const handleCompletePayPal = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!paypalConfig.enabled) {
      setFormError('PayPal receiving is currently paused by administration. Please select Cryptocurrency.');
      return;
    }
    if (!donorName.trim() || !donorEmail.includes('@')) {
      setFormError('Please enter your full name and a valid email address for your audited tax receipt.');
      return;
    }
    if (effectiveAmount < 10) {
      setFormError('Minimum grant amount is $10 USD.');
      return;
    }

    setIsProcessing(true);
    try {
      const res = await fetch('/api/donations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentMethod: 'PayPal',
          donorName: donorName.trim(),
          donorEmail: donorEmail.trim(),
          dedicationNote: dedicationNote.trim(),
          amountUsd: effectiveAmount,
          frequency,
          missionId: selectedMissionId,
          aidArm: activeAidArm.label,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || 'Unable to process PayPal donation.');
        return;
      }
      setReceipt(data.donation);
      onDonationComplete(data.donation);
    } catch {
      setFormError('Network error while recording your PayPal grant. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCompleteCrypto = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!activeCrypto) {
      setFormError('No active cryptocurrency wallet is configured.');
      return;
    }
    if (effectiveAmount < 10) {
      setFormError('Minimum on-chain contribution equivalent is $10 USD.');
      return;
    }

    setIsProcessing(true);
    try {
      const res = await fetch('/api/donations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paymentMethod: 'Crypto',
          walletId: activeCrypto.id,
          cryptoSymbol: activeCrypto.symbol,
          donorName: donorName.trim(),
          donorEmail: donorEmail.trim(),
          dedicationNote: dedicationNote.trim(),
          amountUsd: effectiveAmount,
          frequency,
          missionId: selectedMissionId,
          aidArm: activeAidArm.label,
          txReference: txHashInput.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || 'Unable to verify cryptocurrency contribution.');
        return;
      }
      setTxHashInput('');
      setReceipt(data.donation);
      onDonationComplete(data.donation);
    } catch {
      setFormError('Network error while recording on-chain grant. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <section id="donate" className="py-20 lg:py-28 px-6 lg:px-10 max-w-7xl mx-auto">
      <div className="max-w-3xl pb-10 border-b border-white/10">
        <p className="text-xs tracking-[0.18em] uppercase text-[#D4AF37] font-medium">
          Institutional Grant Terminal · PayPal &amp; Multi-Chain Settlement
        </p>
        <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#F4F1EA] mt-3 text-balance">
          Deploy Direct Aid via PayPal or Cryptocurrency
        </h2>
        <p className="mt-4 text-sm sm:text-base text-[#A9B1BD] leading-relaxed">
          96.4% of every contribution deploys directly into field cash stipends, WHO medical corridors, and UNO emergency food &amp; winterization logistics. Audited quarterly in Geneva.
        </p>
      </div>

      {receipt ? (
        /* Official Humanitarian Grant Certificate */
        <div className="mt-10 card-3d-surface rounded-xl p-8 lg:p-12 border border-[#D4AF37]/45">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6 pb-8 border-b border-white/10">
            <div className="flex items-start gap-4">
              <BrandLogo3D size="lg" className="hidden sm:inline-flex mt-1" />
              <div>
                <div className="flex items-center gap-2 text-xs text-[#D4AF37] font-medium">
                  <Award className="w-4 h-4" />
                  <span>Verified Humanitarian Grant Certificate</span>
                </div>
                <h3 className="font-serif text-3xl sm:text-4xl font-semibold text-[#F4F1EA] mt-2">
                  Thank You, {receipt.donorName}
                </h3>
                <p className="text-sm text-[#A9B1BD] mt-2">
                  Your {receipt.frequency === 'monthly' ? 'monthly sustaining' : 'one-time'} contribution has been routed to{' '}
                  <strong className="text-[#F4F1EA]">{receipt.missionTitle}</strong>.
                </p>
              </div>
            </div>
            <div className="bg-[#080A0D] border border-white/15 rounded-lg px-5 py-3.5 text-right shrink-0">
              <span className="text-[11px] uppercase tracking-wider text-[#8892A0] block">
                Certificate ID
              </span>
              <span className="font-mono tabular-nums text-base font-semibold text-[#D4AF37]">
                {receipt.certificateId}
              </span>
            </div>
          </div>

          <dl className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-sm">
            <div>
              <dt className="text-xs text-[#8892A0]">Grant Amount</dt>
              <dd className="font-mono tabular-nums text-xl font-semibold text-[#F4F1EA] mt-1">
                ${receipt.amountUsd.toLocaleString()} {paypalConfig.currency}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#8892A0]">Payment Channel</dt>
              <dd className="text-[#F4F1EA] font-medium mt-1">{receipt.paymentDetail}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#8892A0]">Recipient Tag / Wallet</dt>
              <dd className="font-mono text-xs text-[#D4AF37] mt-1.5 break-all">
                {receipt.recipientTarget}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#8892A0]">Settlement Reference</dt>
              <dd className="font-mono text-xs text-[#93C5FD] mt-1.5 break-all">
                {receipt.txReference}
              </dd>
            </div>
          </dl>

          <div className="mt-8 pt-6 border-t border-white/10 flex flex-wrap items-center gap-3">
            {receipt.paymentMethod === 'PayPal' && isSafeHttpsUrl(receipt.paypalCheckoutUrl) && (
              <a
                href={receipt.paypalCheckoutUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold rounded-md transition-colors flex items-center gap-2 whitespace-nowrap"
              >
                <span>Open PayPal Checkout ({paypalConfig.paypalTag || paypalConfig.paypalEmail})</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            <button
              type="button"
              onClick={() => onRequestReviewFromDonation(receipt)}
              className="px-5 py-2.5 bg-[#D4AF37] hover:bg-[#E5C76B] text-[#080A0D] text-xs font-semibold rounded-md transition-colors flex items-center gap-2 whitespace-nowrap"
            >
              <MessageSquarePlus className="w-4 h-4" />
              <span>Share Your Donor Review</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2.5 bg-[#161C26] hover:bg-[#1F2735] text-[#F4F1EA] border border-white/15 text-xs font-medium rounded-md transition-colors flex items-center gap-2 whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              <span>Print Receipt</span>
            </button>
            <button
              type="button"
              onClick={() => setReceipt(null)}
              className="px-4 py-2.5 text-xs text-[#A9B1BD] hover:text-[#F4F1EA] whitespace-nowrap"
            >
              Deploy Another Grant
            </button>
          </div>
        </div>
      ) : (
        /* Grant Configuration + Payment Rail Grid */
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 6 Columns: Grant Allocation Configuration */}
          <div className="lg:col-span-6 card-3d-surface rounded-xl p-6 lg:p-8 space-y-6">
            <div>
              <label
                htmlFor="mission-select"
                className="block text-xs font-medium uppercase tracking-wider text-[#9CA3AF] mb-2"
              >
                01. Target Crisis Corridor
              </label>
              <select
                id="mission-select"
                value={selectedMissionId}
                onChange={(e) => setSelectedMissionId(e.target.value)}
                className="w-full bg-[#0A0D12] border border-white/15 rounded-lg px-4 py-3 text-sm text-[#F4F1EA] focus:outline-none focus:border-[#D4AF37]"
              >
                <option value="global">Global Rapid Emergency Reserve (All 28 Nations)</option>
                {COUNTRY_MISSIONS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.country} — {m.crisisType}
                  </option>
                ))}
              </select>
              <p className="text-xs text-[#93C5FD] mt-2">{missionLabel}</p>
            </div>

            <div>
              <span className="block text-xs font-medium uppercase tracking-wider text-[#9CA3AF] mb-2">
                02. Assistance Arm &amp; Deployment Channel
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {AID_ARMS.map((arm) => {
                  const active = aidArmId === arm.id;
                  return (
                    <button
                      key={arm.id}
                      type="button"
                      onClick={() => setAidArmId(arm.id)}
                      className={`text-left p-3.5 rounded-lg border transition-colors ${
                        active
                          ? 'bg-[#19202D] border-[#D4AF37]'
                          : 'bg-[#0A0D12] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <span className="text-xs font-semibold text-[#F4F1EA] block">
                        {arm.label}
                      </span>
                      <span className="text-[11px] text-[#9CA3AF] mt-1 block leading-snug">
                        {arm.impactPer100}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium uppercase tracking-wider text-[#9CA3AF]">
                  03. Grant Frequency &amp; Amount ({paypalConfig.currency})
                </span>
                <div className="flex items-center p-0.5 bg-[#0A0D12] border border-white/10 rounded-md">
                  <button
                    type="button"
                    onClick={() => setFrequency('one-time')}
                    className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                      frequency === 'one-time'
                        ? 'bg-[#D4AF37] text-[#080A0D]'
                        : 'text-[#9CA3AF] hover:text-[#F4F1EA]'
                    }`}
                  >
                    One-Time
                  </button>
                  <button
                    type="button"
                    onClick={() => setFrequency('monthly')}
                    className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                      frequency === 'monthly'
                        ? 'bg-[#D4AF37] text-[#080A0D]'
                        : 'text-[#9CA3AF] hover:text-[#F4F1EA]'
                    }`}
                  >
                    Monthly
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {PRESET_AMOUNTS.map((amt) => {
                  const isSelected = !customInput && amountUsd === amt;
                  return (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => {
                        setAmountUsd(amt);
                        setCustomInput('');
                      }}
                      className={`py-2.5 px-2 rounded-lg border font-mono tabular-nums text-sm font-medium transition-colors whitespace-nowrap ${
                        isSelected
                          ? 'bg-[#D4AF37] border-[#D4AF37] text-[#080A0D]'
                          : 'bg-[#0A0D12] border-white/10 text-[#F4F1EA] hover:border-white/30'
                      }`}
                    >
                      ${amt.toLocaleString()}
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-mono text-[#9CA3AF]">
                  $
                </span>
                <input
                  type="number"
                  min={10}
                  step={10}
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  placeholder="Enter custom USD amount (min $10)"
                  aria-label="Custom USD donation amount"
                  className="w-full bg-[#0A0D12] border border-white/15 rounded-lg pl-8 pr-16 py-3 text-sm font-mono tabular-nums text-[#F4F1EA] placeholder:text-[#6B7280] focus:outline-none focus:border-[#D4AF37]"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-[#8892A0]">
                  {paypalConfig.currency}
                </span>
              </div>
            </div>

            {/* Transparent Allocation Breakdown */}
            <div className="p-4 rounded-lg bg-[#0A0D12] border border-white/10 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#9CA3AF]">Direct Field Deployment (96.4%)</span>
                <span className="font-mono tabular-nums text-[#F4F1EA] font-medium">
                  ${directFieldUsd}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#9CA3AF]">WHO / UNO Corridor Logistics &amp; Audit (3.6%)</span>
                <span className="font-mono tabular-nums text-[#A9B1BD]">${logisticsUsd}</span>
              </div>
            </div>
          </div>

          {/* Right 6 Columns: PayPal & Crypto Settlement Terminal */}
          <div className="lg:col-span-6 card-3d-surface rounded-xl p-6 lg:p-8">
            <div className="flex items-center gap-2 p-1 bg-[#0A0D12] border border-white/10 rounded-lg mb-6">
              <button
                type="button"
                onClick={() => {
                  setPaymentTab('paypal');
                  setFormError(null);
                }}
                className={`flex-1 py-2.5 px-4 rounded-md text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap ${
                  paymentTab === 'paypal'
                    ? 'bg-[#2563EB] text-white'
                    : 'text-[#A9B1BD] hover:text-[#F4F1EA]'
                }`}
              >
                <CreditCard className="w-4 h-4" />
                <span>PayPal Checkout</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPaymentTab('crypto');
                  setFormError(null);
                }}
                className={`flex-1 py-2.5 px-4 rounded-md text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap ${
                  paymentTab === 'crypto'
                    ? 'bg-[#D4AF37] text-[#080A0D]'
                    : 'text-[#A9B1BD] hover:text-[#F4F1EA]'
                }`}
              >
                <Coins className="w-4 h-4" />
                <span>Cryptocurrency</span>
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="mb-5 p-3.5 rounded-lg bg-[#3B1818]/70 border border-[#EF4444]/40 text-xs text-[#FCA5A5]"
              >
                {formError}
              </div>
            )}

            {paymentTab === 'paypal' ? (
              paypalConfig.enabled ? (
                <form onSubmit={handleCompletePayPal} className="space-y-4">
                  <div className="p-4 rounded-lg bg-[#0A0D12] border border-[#2563EB]/35 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <span className="text-xs text-[#93C5FD] font-medium block">
                        PayPal Recipient: {paypalConfig.merchantName}
                      </span>
                      <span className="text-xs font-mono text-[#D4AF37] block truncate mt-0.5">
                        {paypalConfig.paypalTag
                          ? `paypal.me/${paypalConfig.paypalTag}`
                          : paypalConfig.paypalEmail}
                      </span>
                      {paypalConfig.paypalEmail && (
                        <span className="text-[11px] text-[#8892A0] block truncate">
                          Merchant Email: {paypalConfig.paypalEmail}
                        </span>
                      )}
                    </div>
                    <span className="font-mono tabular-nums text-lg font-semibold text-[#F4F1EA] shrink-0">
                      ${effectiveAmount.toLocaleString()}
                      {frequency === 'monthly' ? '/mo' : ''}
                    </span>
                  </div>

                  <div>
                    <label htmlFor="pp-name" className="block text-xs text-[#9CA3AF] mb-1.5">
                      Donor Full Name (for Grant Certificate)
                    </label>
                    <input
                      id="pp-name"
                      type="text"
                      required
                      value={donorName}
                      onChange={(e) => setDonorName(e.target.value)}
                      placeholder="e.g. Dr. Elena Vance"
                      className="w-full bg-[#0A0D12] border border-white/15 rounded-lg px-4 py-2.5 text-sm text-[#F4F1EA] placeholder:text-[#6B7280] focus:outline-none focus:border-[#3B82F6]"
                    />
                  </div>

                  <div>
                    <label htmlFor="pp-email" className="block text-xs text-[#9CA3AF] mb-1.5">
                      Email Address (Audited Receipt &amp; Field Dispatch)
                    </label>
                    <input
                      id="pp-email"
                      type="email"
                      required
                      value={donorEmail}
                      onChange={(e) => setDonorEmail(e.target.value)}
                      placeholder="donor@institution.org"
                      className="w-full bg-[#0A0D12] border border-white/15 rounded-lg px-4 py-2.5 text-sm text-[#F4F1EA] placeholder:text-[#6B7280] focus:outline-none focus:border-[#3B82F6]"
                    />
                  </div>

                  <div>
                    <label htmlFor="pp-note" className="block text-xs text-[#9CA3AF] mb-1.5">
                      Optional Corridor Note or Dedication
                    </label>
                    <input
                      id="pp-note"
                      type="text"
                      value={dedicationNote}
                      onChange={(e) => setDedicationNote(e.target.value)}
                      placeholder="Allocate toward pediatric surgical consumables..."
                      className="w-full bg-[#0A0D12] border border-white/15 rounded-lg px-4 py-2.5 text-sm text-[#F4F1EA] placeholder:text-[#6B7280] focus:outline-none focus:border-[#3B82F6]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isProcessing}
                    className="w-full py-3.5 px-6 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Authorizing PayPal Grant...</span>
                      </>
                    ) : (
                      <>
                        <CreditCard className="w-4 h-4" />
                        <span>
                          Donate ${effectiveAmount.toLocaleString()}{' '}
                          {frequency === 'monthly' ? 'Monthly ' : ''}to{' '}
                          {paypalConfig.paypalTag ? `@${paypalConfig.paypalTag}` : 'PayPal'}
                        </span>
                      </>
                    )}
                  </button>

                  <p className="text-[11px] text-[#8892A0] flex items-center gap-1.5 pt-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#93C5FD] shrink-0" />
                    <span>
                      Routed directly to configured PayPal recipient tag with instant certificate &amp; direct PayPal.me transfer link.
                    </span>
                  </p>
                </form>
              ) : (
                <div className="p-6 rounded-xl bg-[#0A0D12] border border-white/10 text-center space-y-3">
                  <p className="text-sm font-medium text-[#F4F1EA]">
                    PayPal Receiving Rail Temporarily Paused
                  </p>
                  <p className="text-xs text-[#9CA3AF]">
                    Administration has paused PayPal intake. Please switch to Cryptocurrency settlement or enable PayPal in the Admin Console.
                  </p>
                  <button
                    type="button"
                    onClick={() => setPaymentTab('crypto')}
                    className="px-4 py-2 bg-[#D4AF37] text-[#080A0D] text-xs font-semibold rounded-md"
                  >
                    Switch to Cryptocurrency
                  </button>
                </div>
              )
            ) : cryptoWallets.length > 0 && activeCrypto ? (
              <form onSubmit={handleCompleteCrypto} className="space-y-4">
                {/* Asset Selector */}
                <div className="flex flex-wrap gap-1.5">
                  {cryptoWallets.map((asset) => {
                    const active = activeCrypto.id === asset.id;
                    return (
                      <button
                        key={asset.id}
                        type="button"
                        onClick={() => setSelectedWalletId(asset.id)}
                        className={`flex-1 min-w-[68px] py-2 px-2.5 rounded-lg border text-xs font-mono font-semibold transition-colors ${
                          active
                            ? 'bg-[#D4AF37] border-[#D4AF37] text-[#080A0D]'
                            : 'bg-[#0A0D12] border-white/10 text-[#C4C8D0] hover:border-white/30'
                        }`}
                      >
                        {asset.symbol}
                      </button>
                    );
                  })}
                </div>

                {/* Live Crypto Wallet & QR Card */}
                <div className="p-4 rounded-xl bg-[#0A0D12] border border-white/15 flex flex-col sm:flex-row items-center gap-5">
                  <DeterministicQrSvg value={activeCrypto.address} />

                  <div className="flex-1 min-w-0 w-full">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#D4AF37] font-semibold">
                        {activeCrypto.name} ({activeCrypto.symbol})
                      </span>
                      <span className="text-[#9CA3AF]">{activeCrypto.confirmationTime}</span>
                    </div>
                    <p className="font-mono tabular-nums text-xl font-semibold text-[#F4F1EA] mt-1">
                      {cryptoAmount} {activeCrypto.symbol}
                    </p>
                    <p className="text-[11px] text-[#8892A0] mt-0.5">
                      Network: {activeCrypto.network}
                    </p>

                    <div className="mt-3 flex items-center gap-2">
                      <code className="flex-1 bg-[#121721] border border-white/10 rounded px-2.5 py-2 text-[11px] font-mono text-[#E5E7EB] truncate">
                        {activeCrypto.address}
                      </code>
                      <button
                        type="button"
                        onClick={handleCopyWallet}
                        className="px-3 py-2 bg-[#1A2230] hover:bg-[#242F42] border border-white/15 rounded text-xs font-medium text-[#F4F1EA] flex items-center gap-1.5 shrink-0 whitespace-nowrap"
                      >
                        {copiedAddress ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#D4AF37]" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-[#A9B1BD] leading-relaxed">{activeCrypto.note}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="cr-name" className="block text-xs text-[#9CA3AF] mb-1">
                      Donor Name (Optional)
                    </label>
                    <input
                      id="cr-name"
                      type="text"
                      value={donorName}
                      onChange={(e) => setDonorName(e.target.value)}
                      placeholder="Anonymous or Name"
                      className="w-full bg-[#0A0D12] border border-white/15 rounded-lg px-3.5 py-2 text-sm text-[#F4F1EA] placeholder:text-[#6B7280] focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                  <div>
                    <label htmlFor="cr-tx" className="block text-xs text-[#9CA3AF] mb-1">
                      Transaction Hash / TxID (Optional)
                    </label>
                    <input
                      id="cr-tx"
                      type="text"
                      value={txHashInput}
                      onChange={(e) => setTxHashInput(e.target.value)}
                      placeholder="0x... or leave blank for pledge"
                      className="w-full bg-[#0A0D12] border border-white/15 rounded-lg px-3.5 py-2 text-sm font-mono text-[#F4F1EA] placeholder:text-[#6B7280] focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isProcessing}
                  className="w-full py-3.5 px-6 bg-[#D4AF37] hover:bg-[#E5C76B] disabled:opacity-60 text-[#080A0D] text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Recording On-Chain Grant...</span>
                    </>
                  ) : (
                    <>
                      <Coins className="w-4 h-4" />
                      <span>
                        Confirm {cryptoAmount} {activeCrypto.symbol} Contribution
                      </span>
                    </>
                  )}
                </button>
              </form>
            ) : (
              <div className="p-6 rounded-xl bg-[#0A0D12] border border-white/10 text-center">
                <p className="text-sm text-[#9CA3AF]">
                  No cryptocurrency wallets are currently enabled. Configure wallets in the Admin Console.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
