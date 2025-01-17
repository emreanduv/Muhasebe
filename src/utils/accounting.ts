import { Transaction, TransactionEntry, TrialBalanceEntry, LedgerEntry } from '../types';
import { accounts } from '../data/accounts';

export function calculateTrialBalance(
  transactions: Transaction[],
  startDate: string,
  endDate: string
): TrialBalanceEntry[] {
  const trialBalance: TrialBalanceEntry[] = accounts.map(account => ({
    accountCode: account.code,
    accountName: account.name,
    openingDebit: 0,
    openingCredit: 0,
    periodDebit: 0,
    periodCredit: 0,
    closingDebit: 0,
    closingCredit: 0,
    tryOpeningDebit: 0,
    tryOpeningCredit: 0,
    tryPeriodDebit: 0,
    tryPeriodCredit: 0,
    tryClosingDebit: 0,
    tryClosingCredit: 0
  }));

  // Calculate opening balances (before start date)
  transactions
    .filter(t => t.date < startDate)
    .forEach(transaction => {
      transaction.entries.forEach(entry => {
        const tbEntry = trialBalance.find(tb => tb.accountCode === entry.accountCode);
        if (tbEntry) {
          // Orijinal döviz tutarları
          tbEntry.openingDebit += entry.debit;
          tbEntry.openingCredit += entry.credit;
          // TL karşılıkları
          tbEntry.tryOpeningDebit += entry.tryEquivalent.debit;
          tbEntry.tryOpeningCredit += entry.tryEquivalent.credit;
        }
      });
    });

  // Calculate period movements
  transactions
    .filter(t => t.date >= startDate && t.date <= endDate)
    .forEach(transaction => {
      transaction.entries.forEach(entry => {
        const tbEntry = trialBalance.find(tb => tb.accountCode === entry.accountCode);
        if (tbEntry) {
          // Orijinal döviz tutarları
          tbEntry.periodDebit += entry.debit;
          tbEntry.periodCredit += entry.credit;
          // TL karşılıkları
          tbEntry.tryPeriodDebit += entry.tryEquivalent.debit;
          tbEntry.tryPeriodCredit += entry.tryEquivalent.credit;
        }
      });
    });

  // Calculate closing balances
  trialBalance.forEach(entry => {
    // Orijinal döviz tutarları
    entry.closingDebit = entry.openingDebit + entry.periodDebit;
    entry.closingCredit = entry.openingCredit + entry.periodCredit;
    // TL karşılıkları
    entry.tryClosingDebit = entry.tryOpeningDebit + entry.tryPeriodDebit;
    entry.tryClosingCredit = entry.tryOpeningCredit + entry.tryPeriodCredit;
  });

  return trialBalance;
}

export function generateLedger(
  transactions: Transaction[],
  accountCode: string,
  startDate: string,
  endDate: string
): LedgerEntry[] {
  const ledger: LedgerEntry[] = [];
  let balance = 0;
  let tryBalance = 0;

  // Find account type to determine balance calculation
  const account = accounts.find(a => a.code === accountCode);
  const isDebitNature = account?.type === 'asset' || account?.type === 'expense';

  // Add opening balance entry if there are transactions before start date
  const openingTransactions = transactions.filter(t => t.date < startDate);
  if (openingTransactions.length > 0) {
    let openingDebit = 0;
    let openingCredit = 0;
    let tryOpeningDebit = 0;
    let tryOpeningCredit = 0;

    openingTransactions.forEach(transaction => {
      transaction.entries
        .filter(entry => entry.accountCode === accountCode)
        .forEach(entry => {
          openingDebit += entry.debit;
          openingCredit += entry.credit;
          tryOpeningDebit += entry.tryEquivalent.debit;
          tryOpeningCredit += entry.tryEquivalent.credit;
        });
    });

    balance = isDebitNature ? openingDebit - openingCredit : openingCredit - openingDebit;
    tryBalance = isDebitNature ? tryOpeningDebit - tryOpeningCredit : tryOpeningCredit - tryOpeningDebit;

    ledger.push({
      date: startDate,
      transactionNumber: '',
      description: 'Açılış Bakiyesi',
      debit: openingDebit,
      credit: openingCredit,
      balance,
      currency: 'TRY',
      tryEquivalent: {
        debit: tryOpeningDebit,
        credit: tryOpeningCredit,
        balance: tryBalance
      }
    });
  }

  // Add period transactions
  transactions
    .filter(t => t.date >= startDate && t.date <= endDate)
    .sort((a, b) => a.date.localeCompare(b.date))
    .forEach(transaction => {
      transaction.entries
        .filter(entry => entry.accountCode === accountCode)
        .forEach(entry => {
          balance = isDebitNature
            ? balance + entry.debit - entry.credit
            : balance - entry.debit + entry.credit;

          tryBalance = isDebitNature
            ? tryBalance + entry.tryEquivalent.debit - entry.tryEquivalent.credit
            : tryBalance - entry.tryEquivalent.debit + entry.tryEquivalent.credit;

          ledger.push({
            date: transaction.date,
            transactionNumber: transaction.transactionNumber,
            description: transaction.description,
            debit: entry.debit,
            credit: entry.credit,
            balance,
            currency: entry.currency,
            tryEquivalent: {
              debit: entry.tryEquivalent.debit,
              credit: entry.tryEquivalent.credit,
              balance: tryBalance
            }
          });
        });
    });

  return ledger;
}

export function validateTransaction(transaction: Transaction): boolean {
  // Check if total debits equal total credits for both original amounts and TRY equivalents
  const totalDebits = transaction.entries.reduce((sum, entry) => sum + entry.debit, 0);
  const totalCredits = transaction.entries.reduce((sum, entry) => sum + entry.credit, 0);
  const totalTryDebits = transaction.entries.reduce((sum, entry) => sum + entry.tryEquivalent.debit, 0);
  const totalTryCredits = transaction.entries.reduce((sum, entry) => sum + entry.tryEquivalent.credit, 0);
  
  const epsilon = 0.001; // Small epsilon for floating point comparison
  
  if (Math.abs(totalDebits - totalCredits) > epsilon || 
      Math.abs(totalTryDebits - totalTryCredits) > epsilon) {
    return false;
  }

  // Check if all account codes are valid
  const validAccountCodes = new Set(accounts.map(a => a.code));
  return transaction.entries.every(entry => validAccountCodes.has(entry.accountCode));
}

export function formatCurrency(amount: number): string {
  return amount.toLocaleString('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

export function getCurrentPeriod(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}