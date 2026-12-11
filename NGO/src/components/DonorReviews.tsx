import React, { useState } from 'react';
import { Star, MessageSquarePlus, CheckCircle2, X, Loader2 } from 'lucide-react';
import { COUNTRY_MISSIONS } from '../data/ngoData';
import type { DonorReviewRecord } from '../types/appTypes';

interface DonorReviewsProps {
  reviews: DonorReviewRecord[];
  onSubmitPublicReview: (payload: {
    name: string;
    role: string;
    organization: string;
    paymentMethod: 'PayPal' | 'Crypto';
    amountUsd: number;
    regionFunded: string;
    rating: number;
    quote: string;
  }) => Promise<void>;
  composerOpen: boolean;
  onToggleComposer: (open: boolean) => void;
  prefillFromDonation?: {
    donorName: string;
    paymentMethod: 'PayPal' | 'Crypto';
    paymentDetail: string;
    amountUsd: number;
    regionFunded: string;
  } | null;
}

export const DonorReviews: React.FC<DonorReviewsProps> = ({
  reviews,
  onSubmitPublicReview,
  composerOpen,
  onToggleComposer,
  prefillFromDonation,
}) => {
  const [filterMethod, setFilterMethod] = useState<'All' | 'PayPal' | 'Crypto'>('All');

  const [name, setName] = useState(prefillFromDonation?.donorName || '');
  const [role, setRole] = useState('');
  const [organization, setOrganization] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'PayPal' | 'Crypto'>(
    prefillFromDonation?.paymentMethod || 'PayPal'
  );
  const [amountUsd, setAmountUsd] = useState<number>(prefillFromDonation?.amountUsd || 500);
  const [regionFunded, setRegionFunded] = useState<string>(
    prefillFromDonation?.regionFunded || 'Sudan · Financial Relief'
  );
  const [rating, setRating] = useState<number>(5);
  const [quote, setQuote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  React.useEffect(() => {
    if (prefillFromDonation) {
      setName(prefillFromDonation.donorName);
      setPaymentMethod(prefillFromDonation.paymentMethod);
      setAmountUsd(prefillFromDonation.amountUsd);
      setRegionFunded(prefillFromDonation.regionFunded);
    }
  }, [prefillFromDonation]);

  const publishedReviews = reviews.filter((r) => r.status === 'published');
  const filteredReviews =
    filterMethod === 'All'
      ? publishedReviews
      : publishedReviews.filter((r) => r.paymentMethod === filterMethod);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !quote.trim()) return;

    setSubmitting(true);
    try {
      await onSubmitPublicReview({
        name: name.trim(),
        role: role.trim() || 'Verified Humanitarian Patron',
        organization: organization.trim() || 'Private Philanthropist',
        paymentMethod,
        amountUsd: Number(amountUsd) || 100,
        regionFunded,
        rating,
        quote: quote.trim(),
      });
      setQuote('');
      setRole('');
      setOrganization('');
      onToggleComposer(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="reviews"
      className="py-20 lg:py-28 px-6 lg:px-10 bg-[#0B0E14] border-t border-white/10"
    >
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-10 border-b border-white/10">
          <div className="max-w-2xl">
            <p className="text-xs tracking-[0.18em] uppercase text-[#D4AF37] font-medium">
              Verified Patron Ledger · PayPal &amp; On-Chain Donors
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#F4F1EA] mt-3 text-balance">
              Voices from Our Global Donor Community
            </h2>
            <p className="mt-4 text-sm sm:text-base text-[#A9B1BD] leading-relaxed">
              4.98 / 5.0 audit transparency rating across 18,400+ PayPal and cryptocurrency donors funding surgical hospitals, direct household stipends, and UN-cleared relief corridors.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start lg:self-auto">
            <div className="flex items-center p-1 bg-[#111620] border border-white/10 rounded-lg">
              {(['All', 'PayPal', 'Crypto'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilterMethod(tab)}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    filterMethod === tab
                      ? 'bg-[#D4AF37] text-[#080A0D]'
                      : 'text-[#A9B1BD] hover:text-[#F4F1EA]'
                  }`}
                >
                  {tab === 'All' ? 'All Donors' : `${tab} Donors`}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onToggleComposer(!composerOpen)}
              className="px-4 py-2 bg-[#161D29] hover:bg-[#20293A] border border-white/15 text-[#F4F1EA] text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <MessageSquarePlus className="w-4 h-4 text-[#D4AF37]" />
              <span>Write Donor Review</span>
            </button>
          </div>
        </div>

        {/* Interactive Donor Review Composer */}
        {composerOpen && (
          <form
            onSubmit={handleSubmit}
            className="mt-8 p-6 lg:p-8 rounded-xl bg-[#10151E] border border-[#D4AF37]/40 space-y-5"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-2xl font-semibold text-[#F4F1EA]">
                Publish Verified Donor Review
              </h3>
              <button
                type="button"
                onClick={() => onToggleComposer(false)}
                aria-label="Close review composer"
                className="p-1.5 text-[#9CA3AF] hover:text-[#F4F1EA]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label htmlFor="rev-name" className="block text-xs text-[#9CA3AF] mb-1">
                  Full Name
                </label>
                <input
                  id="rev-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="w-full bg-[#080A0D] border border-white/15 rounded-lg px-3.5 py-2 text-sm text-[#F4F1EA] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
              <div>
                <label htmlFor="rev-role" className="block text-xs text-[#9CA3AF] mb-1">
                  Role / Profession
                </label>
                <input
                  id="rev-role"
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="e.g. Surgeon, Architect"
                  className="w-full bg-[#080A0D] border border-white/15 rounded-lg px-3.5 py-2 text-sm text-[#F4F1EA] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
              <div>
                <label htmlFor="rev-org" className="block text-xs text-[#9CA3AF] mb-1">
                  Organization / City
                </label>
                <input
                  id="rev-org"
                  type="text"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder="e.g. Geneva, CH"
                  className="w-full bg-[#080A0D] border border-white/15 rounded-lg px-3.5 py-2 text-sm text-[#F4F1EA] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
              <div>
                <label htmlFor="rev-channel" className="block text-xs text-[#9CA3AF] mb-1">
                  Donation Channel
                </label>
                <select
                  id="rev-channel"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as 'PayPal' | 'Crypto')}
                  className="w-full bg-[#080A0D] border border-white/15 rounded-lg px-3.5 py-2 text-sm text-[#F4F1EA] focus:outline-none focus:border-[#D4AF37]"
                >
                  <option value="PayPal">PayPal</option>
                  <option value="Crypto">Crypto (BTC / ETH / USDT / USDC / SOL)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="rev-region" className="block text-xs text-[#9CA3AF] mb-1">
                  Mission Funded
                </label>
                <select
                  id="rev-region"
                  value={regionFunded}
                  onChange={(e) => setRegionFunded(e.target.value)}
                  className="w-full bg-[#080A0D] border border-white/15 rounded-lg px-3.5 py-2 text-sm text-[#F4F1EA] focus:outline-none focus:border-[#D4AF37]"
                >
                  {COUNTRY_MISSIONS.map((m) => (
                    <option key={m.id} value={`${m.country} · ${m.categories[0]}`}>
                      {m.country} · {m.categories[0]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="rev-amt" className="block text-xs text-[#9CA3AF] mb-1">
                  Contribution (USD)
                </label>
                <input
                  id="rev-amt"
                  type="number"
                  min={10}
                  value={amountUsd}
                  onChange={(e) => setAmountUsd(Number(e.target.value))}
                  className="w-full bg-[#080A0D] border border-white/15 rounded-lg px-3.5 py-2 text-sm font-mono tabular-nums text-[#F4F1EA] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
              <div>
                <span className="block text-xs text-[#9CA3AF] mb-1">Rating</span>
                <div className="flex items-center gap-1.5 h-9">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`Rate ${star} stars`}
                      className="p-1"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          star <= rating ? 'text-[#D4AF37] fill-[#D4AF37]' : 'text-[#374151]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="rev-quote" className="block text-xs text-[#9CA3AF] mb-1">
                Your Experience &amp; Outcome Observation
              </label>
              <textarea
                id="rev-quote"
                required
                rows={3}
                value={quote}
                onChange={(e) => setQuote(e.target.value)}
                placeholder="Share why you chose Aurelia Global Relief, how your PayPal or crypto donation cleared, and what stood out in our field reporting..."
                className="w-full bg-[#080A0D] border border-white/15 rounded-lg px-4 py-2.5 text-sm text-[#F4F1EA] placeholder:text-[#6B7280] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 bg-[#D4AF37] hover:bg-[#E5C76B] disabled:opacity-60 text-[#080A0D] text-xs font-semibold rounded-lg transition-colors flex items-center gap-2"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Publish Review to Ledger</span>
              </button>
            </div>
          </form>
        )}

        {/* Reviews Grid */}
        {filteredReviews.length === 0 ? (
          <div className="mt-10 p-10 rounded-xl border border-white/10 text-center">
            <p className="text-sm text-[#9CA3AF]">No donor reviews match this filter yet.</p>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredReviews.map((review) => (
              <article
                key={review.id}
                className="card-3d-surface rounded-xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/10">
                    <div className="flex items-center gap-1" aria-label={`${review.rating} out of 5 stars`}>
                      {Array.from({ length: review.rating }).map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 text-[#D4AF37] fill-[#D4AF37]" />
                      ))}
                    </div>
                    <span className="text-[11px] font-mono tabular-nums text-[#93C5FD] flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{review.paymentDetail}</span>
                    </span>
                  </div>

                  <p className="mt-4 text-sm text-[#D6DBE4] leading-relaxed font-normal">
                    “{review.quote}”
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-white/10">
                  <p className="text-sm font-semibold text-[#F4F1EA]">{review.name}</p>
                  <p className="text-xs text-[#9CA3AF] mt-0.5">
                    {review.role} · {review.organization}
                  </p>
                  <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-[#8892A0]">
                    <span className="truncate">{review.regionFunded}</span>
                    <span className="shrink-0">{review.date}</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
