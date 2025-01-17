import React, { useState, useEffect } from 'react';
import { PlusCircle, Save, Trash2, Calculator, BookOpen, FileSpreadsheet } from 'lucide-react';
import { Transaction, TransactionEntry } from './types';
import { accounts } from './data/accounts';
import { calculateTrialBalance, generateLedger, validateTransaction, getCurrentPeriod } from './utils/accounting';
import { TrialBalance } from './components/TrialBalance';
import { Ledger } from './components/Ledger';
import { fetchExchangeRates } from './utils/currency';

function App() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [exchangeRates, setExchangeRates] = useState<{ [key: string]: number }>({});
  const [newTransaction, setNewTransaction] = useState<Omit<Transaction, 'id'>>({
    transactionNumber: '',
    date: '', // Kayıt tarihi
    invoiceDate: '', // Fatura tarihi
    description: '',
    additionalNotes: '',
    entries: [],
    period: getCurrentPeriod()
  });
  const [currentEntry, setCurrentEntry] = useState<Omit<TransactionEntry, 'id'>>({
    accountCode: '',
    debit: 0,
    credit: 0,
    currency: 'TRY',
    exchangeRate: 1,
    tryEquivalent: {
      debit: 0,
      credit: 0
    }
  });
  
  // States for reports
  const [showTrialBalance, setShowTrialBalance] = useState(false);
  const [showLedger, setShowLedger] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState('');
  const [reportDateRange, setReportDateRange] = useState({
    startDate: '',
    endDate: ''
  });

  useEffect(() => {
    const loadExchangeRates = async () => {
      const rates = await fetchExchangeRates();
      const ratesMap = rates.reduce((acc, rate) => ({
        ...acc,
        [rate.code]: rate.rate
      }), {});
      setExchangeRates(ratesMap);
    };
    
    loadExchangeRates();
  }, []);

  const handleAddEntry = () => {
    if (!currentEntry.accountCode) return;
    
    // TL karşılıklarını hesapla
    const tryEquivalent = {
      debit: currentEntry.currency === 'TRY' ? 
        currentEntry.debit : 
        currentEntry.debit * (exchangeRates[currentEntry.currency] || currentEntry.exchangeRate),
      credit: currentEntry.currency === 'TRY' ? 
        currentEntry.credit : 
        currentEntry.credit * (exchangeRates[currentEntry.currency] || currentEntry.exchangeRate)
    };
    
    setNewTransaction(prev => ({
      ...prev,
      entries: [...prev.entries, {
        ...currentEntry,
        id: crypto.randomUUID(),
        tryEquivalent
      }]
    }));
    
    setCurrentEntry({
      accountCode: '',
      debit: 0,
      credit: 0,
      currency: 'TRY',
      exchangeRate: 1,
      tryEquivalent: {
        debit: 0,
        credit: 0
      }
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateTransaction(newTransaction as Transaction)) {
      alert('Borç ve alacak tutarları eşit olmalıdır!');
      return;
    }
    
    setTransactions(prev => [...prev, { ...newTransaction, id: crypto.randomUUID() }]);
    setNewTransaction({
      transactionNumber: '',
      date: '',
      invoiceDate: '',
      description: '',
      additionalNotes: '',
      entries: [],
      period: getCurrentPeriod()
    });
  };

  const handleDelete = (id: string) => {
    setTransactions(transactions.filter(transaction => transaction.id !== id));
  };

  const trialBalanceEntries = showTrialBalance && reportDateRange.startDate && reportDateRange.endDate
    ? calculateTrialBalance(transactions, reportDateRange.startDate, reportDateRange.endDate)
    : [];

  const ledgerEntries = showLedger && selectedAccount && reportDateRange.startDate && reportDateRange.endDate
    ? generateLedger(transactions, selectedAccount, reportDateRange.startDate, reportDateRange.endDate)
    : [];

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800">Muhasebe Takip Sistemi</h1>
          <div className="flex gap-4">
            <button
              onClick={() => setShowTrialBalance(!showTrialBalance)}
              className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-md hover:bg-indigo-700 transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Mizan
            </button>
            <button
              onClick={() => setShowLedger(!showLedger)}
              className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition-colors"
            >
              <BookOpen className="w-4 h-4" />
              Muavin
            </button>
          </div>
        </div>

        {(showTrialBalance || showLedger) && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-8">
            <h2 className="text-xl font-semibold mb-4">Rapor Kriterleri</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Başlangıç Tarihi
                </label>
                <input
                  type="date"
                  value={reportDateRange.startDate}
                  onChange={e => setReportDateRange(prev => ({ ...prev, startDate: e.target.value }))}
                  className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Bitiş Tarihi
                </label>
                <input
                  type="date"
                  value={reportDateRange.endDate}
                  onChange={e => setReportDateRange(prev => ({ ...prev, endDate: e.target.value }))}
                  className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                />
              </div>
              {showLedger && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Hesap Kodu
                  </label>
                  <select
                    value={selectedAccount}
                    onChange={e => setSelectedAccount(e.target.value)}
                    className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  >
                    <option value="">Seçiniz</option>
                    {accounts.map(account => (
                      <option key={account.code} value={account.code}>
                        {account.code} - {account.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>
        )}

        {showTrialBalance && trialBalanceEntries.length > 0 && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-8">
            <h2 className="text-xl font-semibold mb-4">Mizan</h2>
            <TrialBalance entries={trialBalanceEntries} />
          </div>
        )}

        {showLedger && ledgerEntries.length > 0 && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-8">
            <h2 className="text-xl font-semibold mb-4">Muavin Defteri</h2>
            <Ledger
              entries={ledgerEntries}
              accountCode={selectedAccount}
              accountName={accounts.find(a => a.code === selectedAccount)?.name || ''}
            />
          </div>
        )}
        
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <PlusCircle className="w-5 h-5" />
            Yeni Muhasebe Kaydı
          </h2>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Fiş No
                </label>
                <input
                  type="text"
                  required
                  value={newTransaction.transactionNumber}
                  onChange={e => setNewTransaction(prev => ({ ...prev, transactionNumber: e.target.value }))}
                  className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Kayıt Tarihi
                </label>
                <input
                  type="date"
                  required
                  value={newTransaction.date}
                  onChange={e => setNewTransaction(prev => ({ ...prev, date: e.target.value }))}
                  className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Fatura Tarihi
                </label>
                <input
                  type="date"
                  required
                  value={newTransaction.invoiceDate}
                  onChange={e => setNewTransaction(prev => ({ ...prev, invoiceDate: e.target.value }))}
                  className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Açıklama
                </label>
                <input
                  type="text"
                  required
                  value={newTransaction.description}
                  onChange={e => setNewTransaction(prev => ({ ...prev, description: e.target.value }))}
                  className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="border-t border-b border-gray-200 py-4">
              <h3 className="text-lg font-medium mb-4">Kayıt Detayları</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Hesap Kodu
                  </label>
                  <select
                    value={currentEntry.accountCode}
                    onChange={e => setCurrentEntry(prev => ({ ...prev, accountCode: e.target.value }))}
                    className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  >
                    <option value="">Seçiniz</option>
                    {accounts.map(account => (
                      <option key={account.code} value={account.code}>
                        {account.code} - {account.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Borç
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={currentEntry.debit || ''}
                    onChange={e => setCurrentEntry(prev => ({ ...prev, debit: parseFloat(e.target.value) || 0 }))}
                    className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Alacak
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={currentEntry.credit || ''}
                    onChange={e => setCurrentEntry(prev => ({ ...prev, credit: parseFloat(e.target.value) || 0 }))}
                    className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Döviz
                  </label>
                  <select
                    value={currentEntry.currency}
                    onChange={e => {
                      const currency = e.target.value;
                      setCurrentEntry(prev => ({
                        ...prev,
                        currency,
                        exchangeRate: currency === 'TRY' ? 1 : (exchangeRates[currency] || 1)
                      }));
                    }}
                    className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  >
                    <option value="TRY">TRY</option>
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Kur
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.0001"
                    value={currentEntry.exchangeRate}
                    onChange={e => setCurrentEntry(prev => ({
                      ...prev,
                      exchangeRate: parseFloat(e.target.value) || 1
                    }))}
                    className="w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleAddEntry}
                className="flex items-center gap-2 bg-gray-600 text-white px-4 py-2 rounded-md hover:bg-gray-700 transition-colors"
              >
                <PlusCircle className="w-4 h-4" />
                Kayıt Ekle
              </button>

              <div className="mt-4">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Hesap Kodu</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Hesap Adı</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Borç</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Alacak</th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Döviz</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Kur</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Borç (TL)</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Alacak (TL)</th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">İşlem</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {newTransaction.entries.map(entry => (
                      <tr key={entry.id}>
                        <td className="px-4 py-3 whitespace-nowrap text-sm">{entry.accountCode}</td>
                        <td className="px-4 py-3 text-sm">
                          {accounts.find(a => a.code === entry.accountCode)?.name}
                        </td>
                        <td className="px-4 py-3 text-right text-sm">{entry.debit.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</td>
                        <td className="px-4 py-3 text-right text-sm">{entry.credit.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</td>
                        <td className="px-4 py-3 text-center text-sm">{entry.currency}</td>
                        <td className="px-4 py-3 text-right text-sm">{entry.exchangeRate.toLocaleString('tr-TR', { minimumFractionDigits: 4 })}</td>
                        <td className="px-4 py-3 text-right text-sm">{entry.tryEquivalent.debit.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</td>
                        <td className="px-4 py-3 text-right text-sm">{entry.tryEquivalent.credit.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</td>
                        <td className="px-4 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => setNewTransaction(prev => ({
                              ...prev,
                              entries: prev.entries.filter(e => e.id !== entry.id)
                            }))}
                            className="text-red-600 hover:text-red-800 transition-colors"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="flex items-center gap-2 bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 transition-colors"
              >
                <Save className="w-4 h-4" />
                Kaydet
              </button>
            </div>
          </form>
        </div>

        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <h2 className="text-xl font-semibold p-6 border-b flex items-center gap-2">
            <Calculator className="w-5 h-5" />
            Muhasebe Fişleri
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fiş No</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Kayıt Tarihi</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fatura Tarihi</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Açıklama</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Toplam Borç (TL)</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Toplam Alacak (TL)</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">İşlem</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {transactions.map(transaction => {
                  const totalDebit = transaction.entries.reduce((sum, entry) => sum + entry.tryEquivalent.debit, 0);
                  const totalCredit = transaction.entries.reduce((sum, entry) => sum + entry.tryEquivalent.credit, 0);
                  
                  return (
                    <tr key={transaction.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">{transaction.transactionNumber}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">{transaction.date}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">{transaction.invoiceDate}</td>
                      <td className="px-6 py-4 text-sm">{transaction.description}</td>
                      <td className="px-6 py-4 text-right text-sm">{totalDebit.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</td>
                      <td className="px-6 py-4 text-right text-sm">{totalCredit.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</td>
                      <td className="px-6 py-4 text-center">
                        <button
                          onClick={() => handleDelete(transaction.id)}
                          className="text-red-600 hover:text-red-800 transition-colors"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {transactions.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-6 py-4 text-center text-gray-500">
                      Henüz muhasebe fişi bulunmamaktadır.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;