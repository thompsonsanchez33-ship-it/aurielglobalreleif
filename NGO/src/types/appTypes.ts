export interface PayPalConfig {
  paypalTag: string;
  paypalEmail: string;
  merchantName: string;
  currency: 'USD' | 'EUR' | 'GBP';
  enabled: boolean;
  updatedAt: string;
}

export interface CryptoWallet {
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

export interface DonorReviewRecord {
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

export interface DonationRecord {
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

export interface PublicPaymentConfig {
  paypalConfig: PayPalConfig;
  cryptoWallets: CryptoWallet[];
}
