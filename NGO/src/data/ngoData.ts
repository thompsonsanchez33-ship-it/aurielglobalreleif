export type AidCategory =
  | 'Financial Relief'
  | 'Medical & WHO'
  | 'Food & Nutrition'
  | 'Winter & Shelter';

export interface CountryMission {
  id: string;
  country: string;
  region: string;
  lat: number;
  lng: number;
  crisisType: string;
  categories: AidCategory[];
  partnerAgencies: string;
  financialDisbursedUsd: number;
  fundingGoalUsd: number;
  fundingRaisedUsd: number;
  civiliansAssisted: string;
  headline: string;
  summary: string;
  financialArmDetail: string;
  fieldOutcomes: string[];
  imageUrl?: string;
  imageAlt?: string;
  documentaryChapterIndex?: number;
}

export interface DocumentaryChapter {
  id: string;
  country: string;
  region: string;
  title: string;
  partnerBadge: string;
  durationSec: number;
  year: string;
  imageUrl: string;
  imageAlt: string;
  leadCollaborators: string;
  verifiedImpact: string;
  narrationLines: {
    startPct: number;
    endPct: number;
    speaker: string;
    caption: string;
  }[];
  directorNote: string;
}

export interface CryptoAsset {
  symbol: 'BTC' | 'ETH' | 'USDC' | 'SOL' | 'USDT';
  name: string;
  network: string;
  address: string;
  usdPrice: number;
  confirmationTime: string;
  note: string;
}

export interface DonorReview {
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
}

export const COUNTRY_MISSIONS: CountryMission[] = [
  {
    id: 'sudan',
    country: 'Sudan',
    region: 'Darfur & Kordofan Corridors',
    lat: 15.5,
    lng: 32.5,
    crisisType: 'War & Acute Famine',
    categories: ['Financial Relief', 'Food & Nutrition', 'Medical & WHO'],
    partnerAgencies: 'WHO Sudan · UN WFP · UNHCR',
    financialDisbursedUsd: 84500000,
    fundingGoalUsd: 98000000,
    fundingRaisedUsd: 89200000,
    civiliansAssisted: '2.84M',
    headline: 'Direct Family Cash Stipends & Solar Water Convoys',
    summary:
      'Operating 19 cross-border relief corridors delivering emergency mobile financial transfers, grain rations, and solar-powered borehole purification across displaced settlements.',
    financialArmDetail:
      '$42M in zero-fee mobile money disbursements enabling 340,000 displaced households to purchase local grain and medicine directly.',
    fieldOutcomes: [
      '412,000 metric tons of fortified grain & RUTF distributed with UN WFP',
      '64 mobile solar water purification stations active across Darfur',
      '18 emergency maternal & cholera clinics co-staffed with WHO',
    ],
    imageUrl: '/src/assets/images/doc_sudan_relief_1796968528761.jpg',
    imageAlt: 'Humanitarian relief convoy and solar water station operating in Sudan at golden hour',
    documentaryChapterIndex: 0,
  },
  {
    id: 'gaza',
    country: 'Palestine (Gaza)',
    region: 'Central & Southern Medical Corridors',
    lat: 31.35,
    lng: 34.31,
    crisisType: 'Armed Conflict & Medical Collapse',
    categories: ['Medical & WHO', 'Financial Relief', 'Food & Nutrition'],
    partnerAgencies: 'WHO EMRO · UN OCHA · UNICEF',
    financialDisbursedUsd: 96200000,
    fundingGoalUsd: 110000000,
    fundingRaisedUsd: 99800000,
    civiliansAssisted: '1.92M',
    headline: 'Surgical Stabilization Pavilions & Trauma Supply Bridges',
    summary:
      'Funding and equipping modular trauma surgical hospitals, neonatal incubators, desalination tankers, and direct household emergency grants under joint WHO medical clearance.',
    financialArmDetail:
      '$31M in direct medical payroll underwriting and emergency digital household vouchers cleared through UN humanitarian channels.',
    fieldOutcomes: [
      '9 modular surgical & trauma stabilization units deployed with WHO',
      '1.4M sterile anesthesia, antibiotic & pediatric kits delivered',
      '140,000+ emergency surgical procedures supported since 2024',
    ],
    imageUrl: '/src/assets/images/doc_gaza_medical_1796968529104.jpg',
    imageAlt: 'International medical teams inside a modular trauma stabilization field hospital at dusk',
    documentaryChapterIndex: 1,
  },
  {
    id: 'ukraine',
    country: 'Ukraine',
    region: 'Kharkiv, Dnipro & Frontline Oblasts',
    lat: 49.0,
    lng: 33.8,
    crisisType: 'War & Energy Infrastructure Crisis',
    categories: ['Winter & Shelter', 'Financial Relief', 'Medical & WHO'],
    partnerAgencies: 'UNHCR · WHO Europe · UN OCHA',
    financialDisbursedUsd: 78400000,
    fundingGoalUsd: 88000000,
    fundingRaisedUsd: 81500000,
    civiliansAssisted: '2.35M',
    headline: 'Mobile Winter Micro-Grids & Municipal Resilience Grants',
    summary:
      'Deploying heavy diesel-solar micro-grids, insulated community heating pavilions, hospital backup transformers, and direct winter cash assistance for displaced pensioners.',
    financialArmDetail:
      '$46M in direct IBAN & card-based winter utility subsidies protecting vulnerable families across frontline municipalities.',
    fieldOutcomes: [
      '118 high-capacity hospital & municipal backup generators commissioned',
      '290 heated community resilience hubs sheltering 180,000 residents',
      '100% continuity of pediatric ICU power across 24 regional hospitals',
    ],
    imageUrl: '/src/assets/images/doc_ukraine_winter_1796968528972.jpg',
    imageAlt: 'Mobile winter resilience micro-grid power hub and warm shelter tent in snowy Ukraine',
    documentaryChapterIndex: 2,
  },
  {
    id: 'yemen',
    country: 'Yemen',
    region: 'Taiz, Hodeidah & Highland Terraces',
    lat: 15.35,
    lng: 44.2,
    crisisType: 'Protracted War & Water Scarcity',
    categories: ['Food & Nutrition', 'Medical & WHO', 'Financial Relief'],
    partnerAgencies: 'WHO Yemen · UNICEF · UN WFP',
    financialDisbursedUsd: 52100000,
    fundingGoalUsd: 62000000,
    fundingRaisedUsd: 54900000,
    civiliansAssisted: '1.78M',
    headline: 'Solar Desalination Engineering & Cholera Eradication Shield',
    summary:
      'Constructing village-scale solar reverse-osmosis water plants alongside oral cholera vaccination campaigns and direct cash-for-food assistance in isolated mountain districts.',
    financialArmDetail:
      '$21M in local micro-enterprise & agricultural irrigation grants paired with community-owned water station stipends.',
    fieldOutcomes: [
      '48 solar-powered clean water filtration plants serving 620,000 villagers',
      '71% reduction in acute waterborne illness across partner districts',
      '1.1M children vaccinated and screened in joint WHO mobile clinics',
    ],
    imageUrl: '/src/assets/images/doc_yemen_water_1796968528879.jpg',
    imageAlt: 'Solar-powered reverse-osmosis water filtration station in the terraced mountains of Yemen',
    documentaryChapterIndex: 3,
  },
  {
    id: 'somalia',
    country: 'Somalia',
    region: 'Baidoa, Lower Shabelle & Banadir',
    lat: 3.1,
    lng: 44.5,
    crisisType: 'Severe Drought & Food Insecurity',
    categories: ['Food & Nutrition', 'Financial Relief', 'Medical & WHO'],
    partnerAgencies: 'UN WFP · UNICEF · WHO Somalia',
    financialDisbursedUsd: 43800000,
    fundingGoalUsd: 52000000,
    fundingRaisedUsd: 46100000,
    civiliansAssisted: '1.64M',
    headline: 'Therapeutic Nutrition Oases & Solar Drip-Agriculture',
    summary:
      'Combining urgent pediatric malnutrition clinics (RUTF) with resilient solar drip-irrigation farms and unconditional mobile cash grants to break recurrent famine cycles.',
    financialArmDetail:
      '$19.5M in direct pastoralist & maternal household cash grants delivered via biometric mobile transfers.',
    fieldOutcomes: [
      '94% recovery rate across 82,000 children treated for acute malnutrition',
      '32 solar drip-irrigated community farms producing year-round greens',
      'Zero famine-related mortality recorded inside active corridor zones',
    ],
    imageUrl: '/src/assets/images/doc_somalia_nutrition_1796968529757.jpg',
    imageAlt: 'Humanitarian nutrition clinic and solar drip-irrigation agriculture courtyard in Somalia',
    documentaryChapterIndex: 4,
  },
  {
    id: 'congo',
    country: 'DR Congo',
    region: 'Goma, North & South Kivu',
    lat: -1.67,
    lng: 29.22,
    crisisType: 'Displacement & Poverty Relief',
    categories: ['Winter & Shelter', 'Medical & WHO', 'Financial Relief'],
    partnerAgencies: 'UNHCR · WHO Africa · UNESCO',
    financialDisbursedUsd: 38900000,
    fundingGoalUsd: 48000000,
    fundingRaisedUsd: 41200000,
    civiliansAssisted: '1.48M',
    headline: 'Weatherproof Timber Shelters & Solar Learning Halls',
    summary:
      'Building durable flood-resistant family housing, solar-powered trauma schools, and disease surveillance laboratories for communities displaced in the Kivu highlands.',
    financialArmDetail:
      '$16M paid directly to local Congolese carpenters, masonry co-ops, and female-headed displaced households.',
    fieldOutcomes: [
      '14,200 weatherproof timber-and-steel family homes constructed',
      '26 solar-powered community schools enrolling 31,000 displaced children',
      'WHO-certified rapid diagnostic labs deployed for mpox & cholera triage',
    ],
    imageUrl: '/src/assets/images/doc_congo_shelter_1796968530478.jpg',
    imageAlt: 'Durable timber family shelters and solar community school in eastern DR Congo at dawn',
    documentaryChapterIndex: 5,
  },
  {
    id: 'syria',
    country: 'Syria',
    region: 'Northern & Rural Recovery Zones',
    lat: 36.2,
    lng: 37.15,
    crisisType: 'Post-Conflict Poverty & Displacement',
    categories: ['Financial Relief', 'Winter & Shelter', 'Medical & WHO'],
    partnerAgencies: 'UN OCHA · WHO · UNHCR',
    financialDisbursedUsd: 29400000,
    fundingGoalUsd: 36000000,
    fundingRaisedUsd: 31800000,
    civiliansAssisted: '1.19M',
    headline: 'Reconstructive Clinics & Micro-Enterprise Capital Grants',
    summary:
      'Providing prosthetic rehabilitation centers, winter fuel stipends, and non-repayable small-business seed capital to rebuild livelihoods in devastated neighborhoods.',
    financialArmDetail:
      '$18M in direct bakery, clinic, and artisan recovery grants audited quarterly with UN OCHA field monitors.',
    fieldOutcomes: [
      '11 orthopedic & prosthetic rehabilitation workshops operating',
      '4,800 family-owned workshops & bakeries restored via direct grants',
      '310,000 displaced residents housed in insulated winterized units',
    ],
  },
  {
    id: 'afghanistan',
    country: 'Afghanistan',
    region: 'Herat, Kabul & Badakhshan',
    lat: 34.55,
    lng: 69.2,
    crisisType: 'Extreme Poverty & Maternal Health',
    categories: ['Financial Relief', 'Medical & WHO', 'Food & Nutrition'],
    partnerAgencies: 'UN WFP · WHO · UN Women',
    financialDisbursedUsd: 33200000,
    fundingGoalUsd: 40000000,
    fundingRaisedUsd: 35600000,
    civiliansAssisted: '1.31M',
    headline: 'Maternal Midwifery Brigades & Household Survival Stipends',
    summary:
      'Supporting community midwives, mobile pediatric nutrition teams, and direct winter food-and-fuel grants reaching isolated mountain valleys.',
    financialArmDetail:
      '$20.4M distributed directly to female-headed households and community health workers via verified local hawala-to-audit rails.',
    fieldOutcomes: [
      '420 trained community midwives deployed across 14 provinces',
      '890,000 winter food baskets delivered ahead of snow closures',
      '62% decline in preventable maternal complications in target valleys',
    ],
  },
];

export const DOCUMENTARY_CHAPTERS: DocumentaryChapter[] = [
  {
    id: 'doc-sudan',
    country: 'Sudan',
    region: 'Darfur & Kordofan',
    title: 'Chapter I — Crossing the Red Sands',
    partnerBadge: 'Joint Operation: Aurelia Global Relief × WHO × UN WFP',
    durationSec: 28,
    year: '2025 – 2026',
    imageUrl: '/src/assets/images/doc_sudan_relief_1796968528761.jpg',
    imageAlt: 'Humanitarian convoy and solar water stations in Darfur, Sudan',
    leadCollaborators: 'WHO Emergency Medical Teams & UN World Food Programme',
    verifiedImpact: '2.84M civilians reached · 64 solar water grids operational',
    directorNote:
      'Filmed along the Chad–Darfur humanitarian bridge where solar water arrays and direct mobile cash transfers replaced months of acute scarcity.',
    narrationLines: [
      {
        startPct: 0,
        endPct: 35,
        speaker: 'Narrator',
        caption:
          'At dawn across North Darfur, 42 armored logistics units cross the desert corridor carrying solar water purifiers and UN World Food Programme grain.',
      },
      {
        startPct: 35,
        endPct: 72,
        speaker: 'Dr. Amira Al-Hassan · WHO Field Coordinator',
        caption:
          'Within 72 hours of Aurelia Global Relief unlocking direct financial reserves, our joint cholera stabilization wards reached full capacity—saving over 14,000 mothers and infants.',
      },
      {
        startPct: 72,
        endPct: 100,
        speaker: 'Narrator',
        caption:
          'Today, 64 community-operated water grids and direct household grants sustain 2.84 million displaced citizens across the corridor.',
      },
    ],
  },
  {
    id: 'doc-gaza',
    country: 'Palestine (Gaza)',
    region: 'Deir al-Balah & Khan Younis',
    title: 'Chapter II — Light Inside the Trauma Ward',
    partnerBadge: 'Joint Operation: Aurelia Global Relief × WHO EMRO × UN OCHA',
    durationSec: 28,
    year: '2025 – 2026',
    imageUrl: '/src/assets/images/doc_gaza_medical_1796968529104.jpg',
    imageAlt: 'Surgical stabilization pavilion operating at twilight',
    leadCollaborators: 'WHO Eastern Mediterranean Regional Office & UN OCHA',
    verifiedImpact: '9 modular field hospitals · 140,000+ surgeries supported',
    directorNote:
      'Inside the modular surgical pavilions funded by private philanthropists and operated round-the-clock alongside WHO trauma surgeons.',
    narrationLines: [
      {
        startPct: 0,
        endPct: 36,
        speaker: 'Narrator',
        caption:
          'When regional hospital grids collapsed, Aurelia engineers airlifted nine negative-pressure surgical pavilions cleared through UN OCHA.',
      },
      {
        startPct: 36,
        endPct: 74,
        speaker: 'Dr. Henrik Lindholm · WHO Trauma Lead',
        caption:
          'Every ventilator, anesthesia reserve, and surgeon stipend in this tent exists because transparent private grants moved faster than crisis bureaucracy.',
      },
      {
        startPct: 74,
        endPct: 100,
        speaker: 'Narrator',
        caption:
          'Over 140,000 emergency interventions and neonatal care shifts have been completed in partnership with local physicians.',
      },
    ],
  },
  {
    id: 'doc-ukraine',
    country: 'Ukraine',
    region: 'Kharkiv & Dnipro Oblasts',
    title: 'Chapter III — Keeping the Grid Alive at Minus Twenty',
    partnerBadge: 'Joint Operation: Aurelia Global Relief × UNHCR × WHO Europe',
    durationSec: 28,
    year: '2024 – 2026',
    imageUrl: '/src/assets/images/doc_ukraine_winter_1796968528972.jpg',
    imageAlt: 'Winter resilience power hub in snow-covered eastern Ukraine',
    leadCollaborators: 'UNHCR Shelter Cluster & WHO Europe',
    verifiedImpact: '118 power micro-grids · 290 winter resilience hubs',
    directorNote:
      'Documenting how rapid financial utility grants and heavy mobile generators kept pediatric intensive care units illuminated through sub-zero blackouts.',
    narrationLines: [
      {
        startPct: 0,
        endPct: 35,
        speaker: 'Narrator',
        caption:
          'As temperatures drop to minus twenty across Kharkiv Oblast, mobile micro-grids hum back to life outside rural clinics and warming pavilions.',
      },
      {
        startPct: 35,
        endPct: 72,
        speaker: 'Olena Kovalenko · Municipal Grid Engineer',
        caption:
          'With UNHCR and Aurelia direct infrastructure grants, we restored emergency heat to 290 community centers in under three weeks.',
      },
      {
        startPct: 72,
        endPct: 100,
        speaker: 'Narrator',
        caption:
          'Twenty-four regional hospitals maintained uninterrupted pediatric ICU power throughout the entire winter campaign.',
      },
    ],
  },
  {
    id: 'doc-yemen',
    country: 'Yemen',
    region: 'Taiz Highlands',
    title: 'Chapter IV — Water from the Sun',
    partnerBadge: 'Joint Operation: Aurelia Global Relief × UNICEF × WHO Yemen',
    durationSec: 28,
    year: '2024 – 2026',
    imageUrl: '/src/assets/images/doc_yemen_water_1796968528879.jpg',
    imageAlt: 'Solar reverse-osmosis water station in Yemen highlands',
    leadCollaborators: 'UNICEF WASH Division & WHO Yemen',
    verifiedImpact: '48 desalination plants · 71% drop in waterborne disease',
    directorNote:
      'High above the terraced valleys of Taiz, solar reverse-osmosis plants have eliminated three-hour water treks for 620,000 mountain residents.',
    narrationLines: [
      {
        startPct: 0,
        endPct: 36,
        speaker: 'Narrator',
        caption:
          'For eight years, contaminated wells fueled recurrent cholera outbreaks across Yemen’s mountain terraces.',
      },
      {
        startPct: 36,
        endPct: 74,
        speaker: 'Tariq Al-Mansoor · Lead Hydrologist',
        caption:
          'By pairing UNICEF piping networks with Aurelia solar reverse-osmosis units, pure drinking water now flows directly from mountain sunlight.',
      },
      {
        startPct: 74,
        endPct: 100,
        speaker: 'Narrator',
        caption:
          'Forty-eight stations now serve 620,000 villagers daily—cutting local waterborne illness by seventy-one percent.',
      },
    ],
  },
  {
    id: 'doc-somalia',
    country: 'Somalia',
    region: 'Baidoa & Lower Shabelle',
    title: 'Chapter V — Roots Against the Drought',
    partnerBadge: 'Joint Operation: Aurelia Global Relief × UN WFP × UNICEF',
    durationSec: 28,
    year: '2025 – 2026',
    imageUrl: '/src/assets/images/doc_somalia_nutrition_1796968529757.jpg',
    imageAlt: 'Nutrition clinic and solar drip-irrigation courtyard in Somalia',
    leadCollaborators: 'UN World Food Programme & UNICEF Nutrition Cluster',
    verifiedImpact: '94% child recovery rate · 32 solar oasis farms',
    directorNote:
      'Combining emergency therapeutic nutrition packs with permanent solar drip-irrigation cooperatives led by local mothers.',
    narrationLines: [
      {
        startPct: 0,
        endPct: 35,
        speaker: 'Narrator',
        caption:
          'Five consecutive failed rainy seasons pushed southern Somalia to the brink—until emergency clinics and drought-proof agriculture arrived together.',
      },
      {
        startPct: 35,
        endPct: 72,
        speaker: 'Halima Warsame · Community Nutrition Supervisor',
        caption:
          'Mothers receive therapeutic RUTF kits for their infants while cultivating solar-irrigated greens right beside the clinic courtyard.',
      },
      {
        startPct: 72,
        endPct: 100,
        speaker: 'Narrator',
        caption:
          'Over 82,000 children have achieved full nutritional recovery alongside direct mobile financial resilience grants.',
      },
    ],
  },
  {
    id: 'doc-congo',
    country: 'DR Congo',
    region: 'North Kivu Highlands',
    title: 'Chapter VI — Timber, Tin & Tomorrow',
    partnerBadge: 'Joint Operation: Aurelia Global Relief × UNHCR × UNESCO',
    durationSec: 28,
    year: '2025 – 2026',
    imageUrl: '/src/assets/images/doc_congo_shelter_1796968530478.jpg',
    imageAlt: 'Durable timber family homes and solar school in eastern DR Congo',
    leadCollaborators: 'UNHCR Shelter Programme & WHO Africa',
    verifiedImpact: '14,200 durable homes · 31,000 students enrolled',
    directorNote:
      'Replacing fragile tarpaulin camps with storm-proof timber homes built by local Congolese artisans funded through direct wage grants.',
    narrationLines: [
      {
        startPct: 0,
        endPct: 35,
        speaker: 'Narrator',
        caption:
          'In the misty highlands of North Kivu, temporary plastic sheeting could never survive equatorial storms.',
      },
      {
        startPct: 35,
        endPct: 74,
        speaker: 'Jean-Baptiste Mukendi · Site Architect',
        caption:
          'Every grant hired displaced local carpenters—turning aid money into local wages, 14,200 weatherproof homes, and 26 solar classrooms.',
      },
      {
        startPct: 74,
        endPct: 100,
        speaker: 'Narrator',
        caption:
          'Thirty-one thousand children now attend accredited classes alongside WHO-supported community health posts.',
      },
    ],
  },
];

export const CRYPTO_ASSETS: CryptoAsset[] = [
  {
    symbol: 'USDC',
    name: 'USD Coin',
    network: 'Ethereum / Base (ERC-20)',
    address: '0x71C9A4E8b2F30D91C5E482b8890D1F42A3E98C12',
    usdPrice: 1,
    confirmationTime: '~12 seconds',
    note: 'Zero-volatility 1:1 USD humanitarian settlement directly into UN-audited field treasury.',
  },
  {
    symbol: 'BTC',
    name: 'Bitcoin',
    network: 'Bitcoin Mainnet',
    address: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
    usdPrice: 96400,
    confirmationTime: '~10 minutes',
    note: 'Institutional cold-vault settlement converted instantaneously for cross-border relief liquidity.',
  },
  {
    symbol: 'ETH',
    name: 'Ethereum',
    network: 'Ethereum Mainnet',
    address: '0x9A42F8C10b3E66D491a7B208C1F58E30D94A22B7',
    usdPrice: 3420,
    confirmationTime: '~15 seconds',
    note: 'Smart-contract verified humanitarian treasury wallet audited quarterly in Geneva.',
  },
  {
    symbol: 'SOL',
    name: 'Solana',
    network: 'Solana Mainnet',
    address: 'Aur7L9vK3mP2xQ8nR5wZ1tY4bC6dF9gH2jK8mN3pQ5vX',
    usdPrice: 215,
    confirmationTime: '~0.4 seconds',
    note: 'Sub-second low-fee relief settlement ideal for rapid crisis response disbursements.',
  },
  {
    symbol: 'USDT',
    name: 'Tether',
    network: 'TRON (TRC-20)',
    address: 'TQn9Y2khEsLJW1ChVWFMSMeRDow5KcbLSE',
    usdPrice: 1,
    confirmationTime: '~3 seconds',
    note: 'Direct regional liquidity rail utilized across Middle East & East Africa vendor corridors.',
  },
];

export const INITIAL_DONOR_REVIEWS: DonorReview[] = [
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
  },
];

export const GLOBAL_METRICS = [
  {
    label: 'Direct Financial & Material Aid',
    value: '$457.1M',
    context: 'Audited cumulative deployment across 28 nations',
  },
  {
    label: 'Civilians Assisted',
    value: '14.43M',
    context: 'Verified through joint WHO & UNO field registries',
  },
  {
    label: 'Direct Field Ratio',
    value: '96.4%',
    context: '3.6% audited Swiss & UN corridor logistics ceiling',
  },
  {
    label: 'Joint Agency Corridors',
    value: '64 Active',
    context: 'Co-operated with WHO, WFP, UNHCR & UNICEF',
  },
];
