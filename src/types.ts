export interface Account {
  code: string;
  name: string;
  type: 'asset' | 'liability' | 'equity' | 'income' | 'expense' | 'memo';
  parent?: string;
}

export interface Transaction {
  id: string;
  transactionNumber: string;
  date: string;
  invoiceDate: string;
  description: string;
  additionalNotes: string;
  entries: TransactionEntry[];
  period: string;
}

export interface TransactionEntry {
  id: string;
  accountCode: string;
  debit: number;
  credit: number;
  currency: string;
  exchangeRate: number;
  tryEquivalent: {
    debit: number;
    credit: number;
  };
}

export interface TrialBalanceEntry {
  accountCode: string;
  accountName: string;
  openingDebit: number;
  openingCredit: number;
  periodDebit: number;
  periodCredit: number;
  closingDebit: number;
  closingCredit: number;
  tryOpeningDebit: number;
  tryOpeningCredit: number;
  tryPeriodDebit: number;
  tryPeriodCredit: number;
  tryClosingDebit: number;
  tryClosingCredit: number;
}

export interface LedgerEntry {
  date: string;
  transactionNumber: string;
  description: string;
  debit: number;
  credit: number;
  balance: number;
  currency: string;
  tryEquivalent: {
    debit: number;
    credit: number;
    balance: number;
  };
}