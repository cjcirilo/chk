
export type CardBrand = 'visa' | 'mastercard' | 'amex' | 'discover' | 'unknown';

export interface CardDetails {
  number: string;
  expiry: string;
  cvv: string;
  holderName: string;
}

export interface BinInfo {
  bankName: string;
  country: string;
  cardType: 'Credit' | 'Debit' | 'Prepaid' | 'Unknown';
  level: string; // e.g., Platinum, Gold, Classic
  riskLevel: 'Low' | 'Medium' | 'High';
  isFlagged: boolean;
}

export interface ValidationResult {
  isValid: boolean;
  luhnValid: boolean;
  brand: CardBrand;
  errors: {
    number?: string;
    expiry?: string;
    cvv?: string;
  };
}

export interface SecurityInsight {
  title: string;
  content: string;
  level: 'info' | 'warning' | 'success';
}

export interface TransactionStatus {
  status: 'idle' | 'processing' | 'success' | 'failed';
  message: string;
  authCode?: string;
  networkLog?: string;
  declineReason?: string;
}

export interface TransactionHistoryItem {
  id: string;
  timestamp: number;
  brand: CardBrand;
  cardNumber: string; // Truncado para segurança
  amount: string;
  status: 'success' | 'failed';
  networkLog: string;
  declineReason?: string;
}
