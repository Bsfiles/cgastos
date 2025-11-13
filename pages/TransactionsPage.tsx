
import React, { useState, useMemo } from 'react';
import Card from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { PlusIcon, TrashIcon } from '../components/icons/Icons';
import TransactionModal from '../components/TransactionModal';
import type { Transaction } from '../types';

interface TransactionsPageProps {
  transactions: Transaction[];
  addTransaction: (transaction: Omit<Transaction, 'id'>) => Promise<void>;
  deleteTransaction: (transactionId: number) => Promise<void>;
  monthFilter: string;
  setMonthFilter: (month: string) => void;
}

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
};

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
};

const months = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

const TransactionsPage: React.FC<TransactionsPageProps> = ({ transactions, addTransaction, deleteTransaction, monthFilter, setMonthFilter }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [filter, setFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'credit' | 'debit'>('all');

  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      const textMatch = t.purpose.toLowerCase().includes(filter.toLowerCase()) ||
                        t.amount.toString().includes(filter);
      const typeMatch = typeFilter === 'all' || t.type === typeFilter;
      return textMatch && typeMatch;
    });
  }, [transactions, filter, typeFilter]);
  
  const handleAddTransaction = async (newTransaction: Omit<Transaction, 'id'>) => {
    try {
      await addTransaction(newTransaction);
      setIsModalOpen(false);
    } catch (error) {
      // Error is handled in addTransaction with alert
    }
  };
  
  const handleDeleteTransaction = async (transactionId: number) => {
    await deleteTransaction(transactionId);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-center gap-4">
        <h2 className="text-3xl font-bold text-gray-800 dark:text-white">Lançamentos</h2>
        <div className="flex items-center flex-wrap gap-4 w-full md:w-auto">
          <input
            type="text"
            placeholder="Filtrar por finalidade..."
            className="w-full sm:w-auto flex-grow px-4 py-2 border border-gray-300 rounded-md bg-white dark:bg-surface dark:border-border-dark focus:outline-none focus:ring-2 focus:ring-primary dark:placeholder-gray-400"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
          <select 
            className="w-full sm:w-auto px-4 py-2 border border-gray-300 rounded-md bg-white dark:bg-surface dark:border-border-dark focus:outline-none focus:ring-2 focus:ring-primary"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
          >
            <option value="all">Todos os Meses</option>
            {months.map((month, index) => (
                <option key={index} value={index}>{month}</option>
            ))}
          </select>
          <select 
            className="w-full sm:w-auto px-4 py-2 border border-gray-300 rounded-md bg-white dark:bg-surface dark:border-border-dark focus:outline-none focus:ring-2 focus:ring-primary"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as any)}
          >
            <option value="all">Todos</option>
            <option value="credit">Entradas</option>
            <option value="debit">Saídas</option>
          </select>
          <Button onClick={() => setIsModalOpen(true)} leftIcon={<PlusIcon className="w-5 h-5" />}>
            Novo Lançamento
          </Button>
        </div>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left text-gray-500 dark:text-gray-300">
            <thead className="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-surface dark:text-gray-400">
              <tr>
                <th scope="col" className="px-6 py-3">Data</th>
                <th scope="col" className="px-6 py-3">Finalidade</th>
                <th scope="col" className="px-6 py-3 text-right">Valor</th>
                <th scope="col" className="px-6 py-3 text-center">Status</th>
                <th scope="col" className="px-6 py-3 text-center">Ações</th>
              </tr>
            </thead>
            <tbody>
              {filteredTransactions.map(t => (
                <tr key={t.id} className="bg-white border-b dark:bg-surface dark:border-border-dark hover:bg-gray-50 dark:hover:bg-border-dark">
                  <td className="px-6 py-4">{formatDate(t.date)}</td>
                  <td className="px-6 py-4 font-medium text-gray-900 dark:text-white whitespace-nowrap">{t.purpose}</td>
                  <td className={`px-6 py-4 text-right font-medium ${t.type === 'credit' ? 'text-green-500' : 'text-red-500'}`}>
                    {t.type === 'credit' ? '+' : '-'} {formatCurrency(t.amount)}
                  </td>
                  <td className="px-6 py-4 text-center">
                    {t.type === 'credit' ? (
                       <span className="px-2.5 py-1 text-xs font-semibold uppercase text-white rounded-md" style={{ backgroundColor: '#2ECC71' }}>
                         ENTRADA
                       </span>
                    ) : (
                      <span className="px-2.5 py-1 text-xs font-semibold uppercase text-white bg-danger rounded-md">
                        SAÍDA
                      </span>
                    )}
                  </td>
                   <td className="px-6 py-4 text-center">
                    <button 
                      onClick={() => handleDeleteTransaction(t.id)} 
                      className="text-gray-400 hover:text-red-500 p-1"
                      aria-label="Excluir transação"
                    >
                      <TrashIcon className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {isModalOpen && (
        <TransactionModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSave={handleAddTransaction}
        />
      )}
    </div>
  );
};

export default TransactionsPage;
