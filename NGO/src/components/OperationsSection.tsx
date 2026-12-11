import React, { useState } from 'react';
import { Globe, Play, ArrowUpRight, ShieldCheck } from 'lucide-react';
import { AidCategory, COUNTRY_MISSIONS, CountryMission } from '../data/ngoData';

interface OperationsSectionProps {
  onInspectOnGlobe: (missionId: string) => void;
  onDonateForMission: (missionId: string) => void;
  onWatchDocumentary: (chapterIndex: number) => void;
}

const CATEGORIES: ('All' | AidCategory)[] = [
  'All',
  'Financial Relief',
  'Medical & WHO',
  'Food & Nutrition',
  'Winter & Shelter',
];

const MissionImageWithFallback: React.FC<{ mission: CountryMission }> = ({ mission }) => {
  const [failed, setFailed] = useState(false);

  if (!mission.imageUrl || failed) {
    return (
      <div className="aspect-video w-full bg-[#111620] border-b border-white/10 p-6 flex flex-col justify-between">
        <div className="flex items-center justify-between text-xs text-[#D4AF37]">
          <span>{mission.country}</span>
          <span className="font-mono tabular-nums">
            {mission.lat.toFixed(1)}°, {mission.lng.toFixed(1)}°
          </span>
        </div>
        <div>
          <p className="font-serif text-2xl text-[#F4F1EA] leading-snug">
            {mission.partnerAgencies}
          </p>
          <p className="text-xs text-[#9CA3AF] mt-2 leading-relaxed">
            {mission.financialArmDetail}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative aspect-video w-full overflow-hidden bg-[#111620] border-b border-white/10">
      <img
        src={mission.imageUrl}
        alt={mission.imageAlt || `${mission.country} humanitarian field operation`}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0C0F14] via-[#0C0F14]/25 to-transparent" />
      <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs text-[#E5E7EB]">
        <span className="font-medium">{mission.region}</span>
        <span className="font-mono tabular-nums text-[#D4AF37]">
          {mission.civiliansAssisted} assisted
        </span>
      </div>
    </div>
  );
};

export const OperationsSection: React.FC<OperationsSectionProps> = ({
  onInspectOnGlobe,
  onDonateForMission,
  onWatchDocumentary,
}) => {
  const [activeCategory, setActiveCategory] = useState<'All' | AidCategory>('All');

  const filteredMissions =
    activeCategory === 'All'
      ? COUNTRY_MISSIONS
      : COUNTRY_MISSIONS.filter((m) => m.categories.includes(activeCategory));

  return (
    <section id="operations" className="py-20 lg:py-28 px-6 lg:px-10 max-w-7xl mx-auto">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-10 border-b border-white/10">
        <div className="max-w-2xl">
          <p className="text-xs tracking-[0.18em] uppercase text-[#D4AF37] font-medium">
            Active Field Corridors · Audited Joint Operations
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#F4F1EA] mt-3 text-balance">
            Financial Arms &amp; Multi-Sector Relief in Conflict Zones
          </h2>
          <p className="mt-4 text-sm sm:text-base text-[#A9B1BD] leading-relaxed">
            From direct mobile cash transfers that keep local markets alive to surgical hospitals and solar water plants built alongside WHO and UNO agencies.
          </p>
        </div>

        {/* Interactive Filter Tabs (Segmented Buttons) */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#111620] border border-white/10 rounded-lg self-start lg:self-auto">
          {CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setActiveCategory(category)}
              className={`px-3 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeCategory === category
                  ? 'bg-[#D4AF37] text-[#080A0D]'
                  : 'text-[#A9B1BD] hover:text-[#F4F1EA]'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-8">
        {filteredMissions.map((mission) => {
          const pct = Math.min(
            100,
            Math.round((mission.fundingRaisedUsd / mission.fundingGoalUsd) * 100)
          );
          return (
            <article
              key={mission.id}
              className="group card-3d-surface rounded-xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <MissionImageWithFallback mission={mission} />

                <div className="p-6 lg:p-7">
                  {/* Zero-Pill Metadata Line */}
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#9CA3AF]">
                    <span className="text-[#D4AF37] font-medium">{mission.country}</span>
                    <span aria-hidden="true">·</span>
                    <span>{mission.crisisType}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#93C5FD]">{mission.partnerAgencies}</span>
                  </div>

                  <h3 className="font-serif text-2xl font-semibold text-[#F4F1EA] mt-2.5">
                    {mission.headline}
                  </h3>
                  <p className="mt-3 text-sm text-[#B4BCC8] leading-relaxed">
                    {mission.summary}
                  </p>

                  {/* Financial Arm Highlight */}
                  <div className="mt-5 pt-4 border-t border-white/10">
                    <div className="flex items-center gap-2 text-xs font-medium text-[#D4AF37] mb-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>Direct Financial &amp; Material Arm</span>
                    </div>
                    <p className="text-xs text-[#9CA3AF] leading-relaxed">
                      {mission.financialArmDetail}
                    </p>
                  </div>

                  {/* Verified Outcomes */}
                  <ul className="mt-4 space-y-1.5 text-xs text-[#C8CFD9]">
                    {mission.fieldOutcomes.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span className="text-[#D4AF37] select-none">—</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="px-6 lg:px-7 pb-6 pt-4 border-t border-white/10 bg-[#0A0D12]/60">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="text-[#9CA3AF]">
                    Deployed:{' '}
                    <strong className="font-mono tabular-nums text-[#F4F1EA]">
                      ${(mission.fundingRaisedUsd / 1_000_000).toFixed(1)}M
                    </strong>{' '}
                    of ${(mission.fundingGoalUsd / 1_000_000).toFixed(1)}M
                  </span>
                  <span className="font-mono tabular-nums text-[#D4AF37]">{pct}% Funded</span>
                </div>
                <div className="w-full h-1.5 bg-[#1B222E] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#D4AF37] rounded-full transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onDonateForMission(mission.id)}
                    className="px-4 py-2 bg-[#D4AF37] hover:bg-[#E5C76B] text-[#080A0D] text-xs font-semibold rounded transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <span>Fund Mission</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onInspectOnGlobe(mission.id)}
                    className="px-3.5 py-2 bg-[#161C26] hover:bg-[#1F2735] text-[#E5E7EB] border border-white/10 text-xs font-medium rounded transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Globe className="w-3.5 h-3.5 text-[#93C5FD]" />
                    <span>3D View</span>
                  </button>
                  {mission.documentaryChapterIndex !== undefined && (
                    <button
                      type="button"
                      onClick={() => onWatchDocumentary(mission.documentaryChapterIndex!)}
                      className="px-3.5 py-2 bg-[#161C26] hover:bg-[#1F2735] text-[#E5E7EB] border border-white/10 text-xs font-medium rounded transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Play className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>Field Film</span>
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
