
import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import DashboardPage from './pages/DashboardPage';
import TransactionsPage from './pages/TransactionsPage';
import ReportsPage from './pages/ReportsPage';
import SettingsPage from './pages/SettingsPage';
import type { Transaction, UploadedFile } from './types';
import { Page } from './types';
import { supabase } from './supabaseClient';

const App: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<Page>(Page.Dashboard);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [files, setFiles] = useState<UploadedFile[]>([]);
  
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const [monthFilter, setMonthFilter] = useState<string>('all');
  const [initialBalance, setInitialBalance] = useState(0);
  const [loading, setLoading] = useState(true);

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined' && window.localStorage) {
      const storedTheme = window.localStorage.getItem('theme');
      if (storedTheme === 'dark' || storedTheme === 'light') {
        return storedTheme;
      }
      if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
        return 'dark';
      }
    }
    return 'light';
  });

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('theme', theme);
    } catch (e) {
      console.error('Failed to save theme to localStorage', e);
    }
  }, [theme]);
  
  const toggleTheme = useCallback(() => {
    setTheme(prevTheme => (prevTheme === 'light' ? 'dark' : 'light'));
  }, []);

  useEffect(() => {
    const fetchData = async () => {
        setLoading(true);
        try {
            // Fetch transactions
            const { data: transactionsData, error: transactionsError } = await supabase
                .from('transactions')
                .select('*')
                .order('date', { ascending: true });
            if (transactionsError) throw transactionsError;
            setTransactions(transactionsData || []);

            // Fetch files
            const { data: filesData, error: filesError } = await supabase
                .from('files')
                .select('*')
                .order('date', { ascending: false });
            if (filesError) throw filesError;
            setFiles(filesData || []);

            // Fetch initial balance
            const { data: settingsData, error: settingsError } = await supabase
                .from('settings')
                .select('initial_balance')
                .limit(1)
                .single();
            if (settingsError) throw settingsError;
            setInitialBalance(settingsData?.initial_balance || 0);

        } catch (error) {
            console.error('Error fetching data:', error);
        } finally {
            setLoading(false);
        }
    };
    fetchData();
  }, []);

  const addTransaction = useCallback(async (newTransaction: Omit<Transaction, 'id'>) => {
    console.log('Adding transaction:', newTransaction);
    const { data, error } = await supabase
      .from('transactions')
      .insert([newTransaction])
      .select()
      .single();

    if (error) {
      console.error('Error adding transaction:', error);
      alert('Erro ao adicionar transação: ' + error.message);
      throw error;
    }
    if (data) {
      console.log('Transaction added:', data);
      setTransactions(prev => {
        const newTransactions = [...prev, data].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        console.log('Updated transactions:', newTransactions);
        return newTransactions;
      });
    }
  }, []);

  const deleteTransaction = useCallback(async (transactionId: number) => {
    const { error } = await supabase.from('transactions').delete().eq('id', transactionId);
    if (error) {
        console.error('Error deleting transaction:', error);
    } else {
        setTransactions(prev => prev.filter(t => t.id !== transactionId));
    }
  }, []);
  
  const transactionsSum = useMemo(() => {
    return transactions.reduce((sum, t) => sum + (t.type === 'credit' ? t.amount : -t.amount), 0);
  }, [transactions]);

  const currentBalance = initialBalance + transactionsSum;

  const updateCurrentBalance = useCallback(async (newBalance: number) => {
    const newInitialBalance = newBalance - transactionsSum;
    const { error } = await supabase
        .from('settings')
        .update({ initial_balance: newInitialBalance })
        .eq('id', 1); // Assuming a single settings row with id 1
    
    if (error) {
        console.error('Error updating balance:', error);
    } else {
        setInitialBalance(newInitialBalance);
    }
  }, [transactionsSum]);
  
  const addFile = useCallback(async (newFile: Omit<UploadedFile, 'id' | 'url' | 'storage_path'>, fileToUpload: File) => {
    const fileId = uuidv4();
    const storagePath = `${newFile.path}/${fileId}-${fileToUpload.name}`;

    const { error: uploadError } = await supabase.storage
        .from('receipts')
        .upload(storagePath, fileToUpload);

    if (uploadError) {
        console.error('Error uploading file:', uploadError);
        alert('Erro ao fazer upload do arquivo: ' + uploadError.message);
        return;
    }

    const { data: { publicUrl } } = supabase.storage.from('receipts').getPublicUrl(storagePath);
    console.log('File uploaded to:', storagePath, 'URL:', publicUrl);

    const fileToInsert = {
        id: fileId,
        ...newFile,
        url: publicUrl,
        storage_path: storagePath
    };

    const { data, error: dbError } = await supabase
        .from('files')
        .insert([fileToInsert])
        .select()
        .single();

    if (dbError) {
        console.error('Error saving file metadata:', dbError);
        alert('Erro ao salvar metadados do arquivo: ' + dbError.message);
    } else if (data) {
        setFiles(prev => [...prev, data]);
    }
  }, []);

  const deleteFile = useCallback(async (fileId: string) => {
    const fileToDelete = files.find(f => f.id === fileId);
    if (!fileToDelete || !fileToDelete.storage_path) return;

    const { error: storageError } = await supabase.storage
        .from('receipts')
        .remove([fileToDelete.storage_path]);

    if (storageError) {
        console.error('Error deleting file from storage:', storageError);
    }

    const { error: dbError } = await supabase.from('files').delete().eq('id', fileId);

    if (dbError) {
        console.error('Error deleting file from database:', dbError);
    } else {
        setFiles(prev => prev.filter(f => f.id !== fileId));
    }
  }, [files]);
  
  const monthFilteredTransactions = useMemo(() => {
    if (monthFilter === 'all') return transactions;
    const month = parseInt(monthFilter, 10);
    return transactions.filter(t => new Date(t.date).getMonth() === month);
  }, [transactions, monthFilter]);
  
  const balanceBeforeFilter = useMemo(() => {
    if (monthFilter === 'all' || transactions.length === 0) return initialBalance;
    const month = parseInt(monthFilter, 10);

    const sortedTransactions = [...transactions].sort((a,b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    const latestYearForMonth = sortedTransactions
      .filter(t => new Date(t.date).getMonth() === month)
      .reduce((latest, t) => Math.max(latest, new Date(t.date).getFullYear()), 0);
    
    const yearToUse = latestYearForMonth > 0 ? latestYearForMonth : 
      (sortedTransactions.length > 0 ? new Date(sortedTransactions[sortedTransactions.length-1].date).getFullYear() : new Date().getFullYear());
    
    const filterStartDate = new Date(yearToUse, month, 1);
    
    const transactionsBefore = sortedTransactions.filter(t => new Date(t.date) < filterStartDate);
    const sumBefore = transactionsBefore.reduce((sum, t) => sum + (t.type === 'credit' ? t.amount : -t.amount), 0);
    return initialBalance + sumBefore;
}, [transactions, monthFilter, initialBalance]);

  const renderPage = () => {
    if (loading) {
      return (
        <div className="flex justify-center items-center h-full">
          <div className="text-xl font-semibold">Carregando dados...</div>
        </div>
      );
    }
    switch (currentPage) {
      case Page.Dashboard:
        return <DashboardPage transactions={monthFilteredTransactions} currentBalance={currentBalance} updateCurrentBalance={updateCurrentBalance} balanceBeforeFilter={balanceBeforeFilter} />;
      case Page.Transactions:
        return <TransactionsPage transactions={monthFilteredTransactions} addTransaction={addTransaction} deleteTransaction={deleteTransaction} monthFilter={monthFilter} setMonthFilter={setMonthFilter} />;
      case Page.Reports:
        return <ReportsPage transactions={monthFilteredTransactions} />;
      case Page.Receipts:
        return <SettingsPage files={files} addFile={addFile} deleteFile={deleteFile} />;
      default:
        return <DashboardPage transactions={monthFilteredTransactions} currentBalance={currentBalance} updateCurrentBalance={updateCurrentBalance} balanceBeforeFilter={balanceBeforeFilter} />;
    }
  };

  return (
    <div className="flex h-screen bg-gray-100 dark:bg-dark">
      <Sidebar currentPage={currentPage} setCurrentPage={setCurrentPage} isOpen={isSidebarOpen} setOpen={setSidebarOpen} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header toggleSidebar={() => setSidebarOpen(!isSidebarOpen)} theme={theme} toggleTheme={toggleTheme} />
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-100 dark:bg-dark p-4 sm:p-6 lg:p-8">
          {renderPage()}
        </main>
      </div>
    </div>
  );
};

export default App;
