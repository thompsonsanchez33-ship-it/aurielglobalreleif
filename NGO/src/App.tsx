/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import {
  COUNTRY_MISSIONS,
  CRYPTO_ASSETS,
  GLOBAL_METRICS,
  INITIAL_DONOR_REVIEWS,
} from './data/ngoData';
import type {
  CryptoWallet,
  DonationRecord,
  DonorReviewRecord,
  PayPalConfig,
} from './types/appTypes';
import { HumanitarianGlobe3D } from './components/HumanitarianGlobe3D';
import { OperationsSection } from './components/OperationsSection';
import { DocumentaryTheatre } from './components/DocumentaryTheatre';
import { DonationPortal } from './components/DonationPortal';
import { DonorReviews } from './components/DonorReviews';
import { BrandLogo3D } from './components/BrandLogo3D';

const AdminConsole = lazy(() =>
  import('./components/AdminConsole').then((m) => ({ default: m.AdminConsole }))
);

const FALLBACK_PAYPAL: PayPalConfig = {
  paypalTag: 'AureliaGlobalRelief',
  paypalEmail: 'treasury@aureliaglobalrelief.org',
  merchantName: 'Aurelia Global Relief Foundation',
  currency: 'USD',
  enabled: true,
  updatedAt: '',
};

const FALLBACK_WALLETS: CryptoWallet[] = CRYPTO_ASSETS.map((c, idx) => ({
  id: `wallet-${c.symbol.toLowerCase()}-${idx}`,
  symbol: c.symbol,
  name: c.name,
  network: c.network,
  address: c.address,
  usdPrice: c.usdPrice,
  confirmationTime: c.confirmationTime,
  note: c.note,
  enabled: true,
  updatedAt: '',
}));

const FALLBACK_REVIEWS: DonorReviewRecord[] = INITIAL_DONOR_REVIEWS.map((r) => ({
  ...r,
  status: 'published',
  createdAt: '',
}));

export default function App() {
  const [viewMode, setViewMode] = useState<'public' | 'admin'>('public');
  const [selectedGlobeMissionId, setSelectedGlobeMissionId] = useState<string | null>(null);
  const [donationMissionId, setDonationMissionId] = useState<string>('sudan');
  const [docChapterIndex, setDocChapterIndex] = useState<number>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  const [paypalConfig, setPaypalConfig] = useState<PayPalConfig>(FALLBACK_PAYPAL);
  const [cryptoWallets, setCryptoWallets] = useState<CryptoWallet[]>(FALLBACK_WALLETS);
  const [reviews, setReviews] = useState<DonorReviewRecord[]>(FALLBACK_REVIEWS);

  const [reviewComposerOpen, setReviewComposerOpen] = useState<boolean>(false);
  const [prefillReview, setPrefillReview] = useState<{
    donorName: string;
    paymentMethod: 'PayPal' | 'Crypto';
    paymentDetail: string;
    amountUsd: number;
    regionFunded: string;
  } | null>(null);

  const syncPublicData = useCallback(async () => {
    try {
      const [payRes, revRes] = await Promise.all([
        fetch('/api/config/payments'),
        fetch('/api/reviews'),
      ]);
      if (payRes.ok) {
        const payData = await payRes.json();
        if (payData.paypalConfig) setPaypalConfig(payData.paypalConfig);
        if (Array.isArray(payData.cryptoWallets)) setCryptoWallets(payData.cryptoWallets);
      }
      if (revRes.ok) {
        const revData = await revRes.json();
        if (Array.isArray(revData.reviews)) setReviews(revData.reviews);
      }
    } catch {
      // Retain initial defaults if server is starting up
    }
  }, []);

  useEffect(() => {
    syncPublicData();
  }, [syncPublicData]);

  const scrollToSection = (sectionId: string) => {
    setMobileMenuOpen(false);
    if (viewMode !== 'public') {
      setViewMode('public');
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
      return;
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleInspectOnGlobe = (missionId: string) => {
    setSelectedGlobeMissionId(missionId);
    scrollToSection('atlas');
  };

  const handleDonateForMission = (missionId: string) => {
    setDonationMissionId(missionId);
    scrollToSection('donate');
  };

  const handleDonateByCountryName = (countryName: string) => {
    const match = COUNTRY_MISSIONS.find((m) => m.country === countryName);
    setDonationMissionId(match ? match.id : 'global');
    scrollToSection('donate');
  };

  const handleWatchDocumentary = (chapterIndex = 0) => {
    setDocChapterIndex(chapterIndex);
    scrollToSection('documentary');
  };

  const handleDonationComplete = (_donation: DonationRecord) => {
    // Grant certificate rendered inside DonationPortal and logged on server
  };

  const handleRequestReviewFromDonation = (donation: DonationRecord) => {
    setPrefillReview({
      donorName: donation.donorName,
      paymentMethod: donation.paymentMethod,
      paymentDetail: donation.paymentDetail,
      amountUsd: donation.amountUsd,
      regionFunded: `${donation.missionTitle} · ${donation.aidArm}`,
    });
    setReviewComposerOpen(true);
    scrollToSection('reviews');
  };

  const handleSubmitPublicReview = async (payload: {
    name: string;
    role: string;
    organization: string;
    paymentMethod: 'PayPal' | 'Crypto';
    amountUsd: number;
    regionFunded: string;
    rating: number;
    quote: string;
  }) => {
    const res = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.review) {
        setReviews((prev) => [data.review, ...prev]);
      }
      setPrefillReview(null);
    }
  };

  if (viewMode === 'admin') {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen bg-[#080A0D] text-[#F4F1EA] flex items-center justify-center text-sm text-[#9CA3AF]">
            Loading Administrator Console...
          </div>
        }
      >
        <AdminConsole
          onExitAdmin={() => {
            setViewMode('public');
            syncPublicData();
          }}
          onDataUpdated={syncPublicData}
        />
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen bg-[#080A0D] text-[#F4F1EA] flex flex-col">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 h-[72px] bg-[#080A0D]/95 border-b border-white/10">
        <div className="max-w-7xl mx-auto h-full px-6 lg:px-10 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Lockup with 3D Emblem */}
          <a
            href="#atlas"
            className="flex items-center gap-2.5 font-serif text-xl sm:text-2xl font-semibold tracking-tight text-[#F4F1EA] whitespace-nowrap shrink-0"
          >
            <BrandLogo3D size="sm" />
            <span>Aurelia Global Relief</span>
          </a>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#B4BCC8]"
          >
            <a
              href="#atlas"
              className="hover:text-[#F4F1EA] transition-colors whitespace-nowrap shrink-0"
            >
              3D Atlas
            </a>
            <a
              href="#operations"
              className="hover:text-[#F4F1EA] transition-colors whitespace-nowrap shrink-0"
            >
              Operations
            </a>
            <a
              href="#documentary"
              className="hover:text-[#F4F1EA] transition-colors whitespace-nowrap shrink-0"
            >
              Documentary
            </a>
            <a
              href="#reviews"
              className="hover:text-[#F4F1EA] transition-colors whitespace-nowrap shrink-0"
            >
              Reviews
            </a>
            <button
              type="button"
              onClick={() => setViewMode('admin')}
              className="hover:text-[#D4AF37] transition-colors whitespace-nowrap shrink-0"
            >
              Admin
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action + Mobile Menu Trigger */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => scrollToSection('donate')}
              className="px-4 py-2 bg-[#D4AF37] hover:bg-[#E5C76B] text-[#080A0D] text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              Fund a Mission
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              className="md:hidden p-2 text-[#C4C8D0] hover:text-[#F4F1EA]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-[#0D1117] border-b border-white/10 px-6 py-4 flex flex-col gap-3 text-sm">
            <a href="#atlas" onClick={() => setMobileMenuOpen(false)} className="text-[#E5E7EB]">
              3D Atlas
            </a>
            <a href="#operations" onClick={() => setMobileMenuOpen(false)} className="text-[#E5E7EB]">
              Operations
            </a>
            <a href="#documentary" onClick={() => setMobileMenuOpen(false)} className="text-[#E5E7EB]">
              Documentary
            </a>
            <a href="#donate" onClick={() => setMobileMenuOpen(false)} className="text-[#E5E7EB]">
              Donate
            </a>
            <a href="#reviews" onClick={() => setMobileMenuOpen(false)} className="text-[#E5E7EB]">
              Reviews
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setViewMode('admin');
              }}
              className="text-left text-[#D4AF37] font-medium"
            >
              Admin Console
            </button>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* Interactive 3D Humanitarian Globe Hero */}
        <HumanitarianGlobe3D
          selectedMissionId={selectedGlobeMissionId}
          onSelectMission={setSelectedGlobeMissionId}
          onDonateForMission={handleDonateForMission}
          onWatchDocumentary={handleWatchDocumentary}
        />

        {/* Full-Width 4-Column Verified Global Ledger Strip */}
        <section
          aria-label="Audited Global Impact Figures"
          className="bg-[#0B0E14] border-b border-white/10"
        >
          <div className="max-w-7xl mx-auto px-6 lg:px-10 py-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {GLOBAL_METRICS.map((metric) => (
              <div key={metric.label}>
                <p className="text-xs text-[#9CA3AF]">{metric.label}</p>
                <p className="font-serif text-3xl lg:text-4xl font-semibold tabular-nums text-[#D4AF37] mt-1">
                  {metric.value}
                </p>
                <p className="text-xs text-[#8892A0] mt-1 leading-relaxed">{metric.context}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Active Countries & Multi-Sector Financial Relief Operations */}
        <OperationsSection
          onInspectOnGlobe={handleInspectOnGlobe}
          onDonateForMission={handleDonateForMission}
          onWatchDocumentary={handleWatchDocumentary}
        />

        {/* Interactive WHO & UNO Field Documentary Theatre */}
        <DocumentaryTheatre
          activeChapterIndex={docChapterIndex}
          onChapterChange={setDocChapterIndex}
          onDonateForCountry={handleDonateByCountryName}
        />

        {/* PayPal & Multi-Chain Crypto Donation Terminal */}
        <DonationPortal
          preselectedMissionId={donationMissionId}
          paypalConfig={paypalConfig}
          cryptoWallets={cryptoWallets}
          onDonationComplete={handleDonationComplete}
          onRequestReviewFromDonation={handleRequestReviewFromDonation}
        />

        {/* Verified Donor Reviews & Patron Ledger */}
        <DonorReviews
          reviews={reviews}
          onSubmitPublicReview={handleSubmitPublicReview}
          composerOpen={reviewComposerOpen}
          onToggleComposer={setReviewComposerOpen}
          prefillFromDonation={prefillReview}
        />
      </main>

      {/* Quiet Institutional Footer */}
      <footer className="bg-[#07090C] border-t border-white/10 py-14 px-6 lg:px-10">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-10 pb-10 border-b border-white/10">
          <div>
            <div className="flex items-center gap-3.5">
              <BrandLogo3D size="md" />
              <p className="font-serif text-2xl font-semibold text-[#F4F1EA]">
                Aurelia Global Relief
              </p>
            </div>
            <p className="text-xs text-[#9CA3AF] mt-3 leading-relaxed max-w-sm">
              Independent humanitarian foundation deploying direct financial grants, surgical medical infrastructure, nutrition corridors, and climate-resilient shelters in operational collaboration with WHO and UNO agencies.
            </p>
          </div>
          <div className="text-xs space-y-2 text-[#A9B1BD]">
            <p className="text-[#F4F1EA] font-semibold uppercase tracking-wider mb-3">
              Institutional Bureaus
            </p>
            <p>Geneva Operational HQ · Rue de Lausanne 84, 1202 Genève</p>
            <p>New York UN Liaison · 1 United Nations Plaza, Suite 1400</p>
            <p>Nairobi East Africa Logistics Hub · Gigiri Diplomatic Zone</p>
          </div>
          <div className="text-xs space-y-2 text-[#A9B1BD]">
            <p className="text-[#F4F1EA] font-semibold uppercase tracking-wider mb-3">
              Audits &amp; Humanitarian Accords
            </p>
            <p>WHO Emergency Medical Teams (EMT) Operational Partner</p>
            <p>UN OCHA Country-Based Pooled Fund Accredited</p>
            <p>ZEWO Swiss Non-Profit Seal · US 501(c)(3) Exempt Status</p>
          </div>
        </div>
        <div className="max-w-7xl mx-auto pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8892A0]">
          <p>© 2026 Aurelia Global Relief Foundation. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <a href="#atlas" className="hover:text-[#F4F1EA] transition-colors">
              3D Atlas
            </a>
            <a href="#documentary" className="hover:text-[#F4F1EA] transition-colors">
              WHO &amp; UNO Documentary
            </a>
            <a href="#donate" className="hover:text-[#F4F1EA] transition-colors">
              PayPal &amp; Crypto Portal
            </a>
            <button
              type="button"
              onClick={() => setViewMode('admin')}
              className="text-[#D4AF37] hover:text-[#E5C76B] transition-colors"
            >
              Admin Console
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
