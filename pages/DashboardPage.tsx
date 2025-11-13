
import React, { useMemo, useState } from 'react';
import Card from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import type { Transaction } from '../types';
import { ArrowUpIcon, ArrowDownIcon, DashboardIcon, PencilIcon } from '../components/icons/Icons';

interface DashboardPageProps {
  transactions: Transaction[];
  currentBalance: number;
  updateCurrentBalance: (newBalance: number) => Promise<void>;
  balanceBeforeFilter: number;
}

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
};

const KpiCard: React.FC<{ title: string; value: string; change?: number; icon: React.ReactNode; higherIsBetter?: boolean; }> = ({ title, value, change, icon, higherIsBetter = true }) => {
    const isPositive = higherIsBetter ? (change ?? 0) >= 0 : (change ?? 0) <= 0;
    
    return (
        <Card>
            <div className="flex items-center">
                <div className="p-3 rounded-full bg-primary/10 text-primary">
                    {icon}
                </div>
                <div className="ml-4">
                    <h3 className="text-sm font-medium text-gray-500 dark:text-text-secondary-dark">{title}</h3>
                    <p className="text-2xl font-semibold text-gray-900 dark:text-white">{value}</p>
                </div>
            </div>
            {change !== undefined && (
                <div className={`mt-4 flex items-center text-sm ${isPositive ? 'text-green-500' : 'text-red-500'}`}>
                    {change >= 0 ? <ArrowUpIcon className="w-4 h-4" /> : <ArrowDownIcon className="w-4 h-4" />}
                    <span className="ml-1">{isFinite(change) ? `${Math.abs(change).toFixed(1)}% vs. Mês Anterior` : 'Novo'}</span>
                </div>
            )}
        </Card>
    );
};

const DashboardPage: React.FC<DashboardPageProps> = ({ transactions, currentBalance, updateCurrentBalance, balanceBeforeFilter }) => {
  const [isEditingBalance, setIsEditingBalance] = useState(false);
  const [editedBalance, setEditedBalance] = useState(currentBalance.toString());

  const handleBalanceEdit = () => {
    setEditedBalance(currentBalance.toFixed(2));
    setIsEditingBalance(true);
  };

  const handleBalanceSave = async () => {
    const newBalance = parseFloat(editedBalance);
    if (!isNaN(newBalance)) {
      await updateCurrentBalance(newBalance);
    }
    setIsEditingBalance(false);
  };
  
  const handleBalanceCancel = () => {
    setIsEditingBalance(false);
  };


  const kpiData = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevMonth = prevMonthDate.getMonth();
    const prevMonthYear = prevMonthDate.getFullYear();

    const currentMonthRevenues = transactions
      .filter(t => t.type === 'credit' && new Date(t.date).getMonth() === currentMonth && new Date(t.date).getFullYear() === currentYear)
      .reduce((sum, t) => sum + t.amount, 0);

    const currentMonthExpenses = transactions
      .filter(t => t.type === 'debit' && new Date(t.date).getMonth() === currentMonth && new Date(t.date).getFullYear() === currentYear)
      .reduce((sum, t) => sum + t.amount, 0);
      
    const prevMonthRevenues = transactions
      .filter(t => t.type === 'credit' && new Date(t.date).getMonth() === prevMonth && new Date(t.date).getFullYear() === prevMonthYear)
      .reduce((sum, t) => sum + t.amount, 0);

    const prevMonthExpenses = transactions
      .filter(t => t.type === 'debit' && new Date(t.date).getMonth() === prevMonth && new Date(t.date).getFullYear() === prevMonthYear)
      .reduce((sum, t) => sum + t.amount, 0);
    
    const revenueChange = prevMonthRevenues === 0 
        ? (currentMonthRevenues > 0 ? Infinity : 0)
        : ((currentMonthRevenues - prevMonthRevenues) / prevMonthRevenues) * 100;
        
    const expenseChange = prevMonthExpenses === 0
        ? (currentMonthExpenses > 0 ? Infinity : 0)
        : ((currentMonthExpenses - prevMonthExpenses) / prevMonthExpenses) * 100;


    return { revenues: currentMonthRevenues, expenses: currentMonthExpenses, revenueChange, expenseChange };
  }, [transactions]);

  const chartData = useMemo(() => {
    const sortedTransactions = [...transactions].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    let cumulativeBalance = balanceBeforeFilter;
    const balanceByDay: { [key: string]: number } = {};

    sortedTransactions.forEach(t => {
      cumulativeBalance += t.type === 'credit' ? t.amount : -t.amount;
      const date = new Date(t.date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit'});
      balanceByDay[date] = cumulativeBalance;
    });

    return Object.keys(balanceByDay).map(date => ({
      date,
      Saldo: balanceByDay[date],
    }));
  }, [transactions, balanceBeforeFilter]);

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold text-gray-800 dark:text-white">Dashboard</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card>
            <div className="flex items-start justify-between">
                <div className="flex items-center">
                    <div className="p-3 rounded-full bg-primary/10 text-primary">
                        <DashboardIcon className="h-6 w-6"/>
                    </div>
                    <div className="ml-4">
                        <h3 className="text-sm font-medium text-gray-500 dark:text-text-secondary-dark">Saldo Atual</h3>
                        {!isEditingBalance ? (
                            <p className="text-2xl font-semibold text-gray-900 dark:text-white">{formatCurrency(currentBalance)}</p>
                        ) : (
                            <input
                                type="number"
                                value={editedBalance}
                                onChange={(e) => setEditedBalance(e.target.value)}
                                className="text-2xl font-semibold bg-transparent border-b-2 border-primary focus:outline-none dark:text-white w-full max-w-[200px]"
                                autoFocus
                                onKeyDown={(e) => e.key === 'Enter' && handleBalanceSave()}
                            />
                        )}
                    </div>
                </div>
                {!isEditingBalance ? (
                    <button onClick={handleBalanceEdit} className="text-gray-400 hover:text-primary dark:hover:text-primary-hover p-1" aria-label="Editar Saldo">
                        <PencilIcon className="w-4 h-4" />
                    </button>
                ) : null}
            </div>
            {isEditingBalance && (
                <div className="mt-4 flex justify-end space-x-2">
                    <Button onClick={handleBalanceCancel} variant="secondary" size="sm">Cancelar</Button>
                    <Button onClick={handleBalanceSave} size="sm">Salvar</Button>
                </div>
            )}
        </Card>
        
        <KpiCard title="Receitas do Mês" value={formatCurrency(kpiData.revenues)} change={kpiData.revenueChange} icon={<ArrowUpIcon className="h-6 w-6 text-green-500"/>} />
        <KpiCard title="Despesas do Mês" value={formatCurrency(kpiData.expenses)} change={kpiData.expenseChange} icon={<ArrowDownIcon className="h-6 w-6 text-red-500"/>} higherIsBetter={false} />
      </div>

      <Card>
        <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">Evolução do Saldo</h3>
        <div style={{ width: '100%', height: 300 }}>
          <ResponsiveContainer>
            <LineChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-border-dark" />
              <XAxis dataKey="date" className="text-xs" />
              <YAxis tickFormatter={(value) => formatCurrency(value as number)} className="text-xs" />
              <Tooltip
                formatter={(value) => [formatCurrency(value as number), 'Saldo']}
                contentStyle={{ backgroundColor: '#1A1A1A', border: '1px solid #2C2C2C', borderRadius: '0.5rem' }}
                labelStyle={{ color: '#A0A0A0' }}
              />
              <Legend />
              <Line type="monotone" dataKey="Saldo" stroke="#D69E2E" strokeWidth={2} activeDot={{ r: 8 }} dot={{r:4}} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
};

export default DashboardPage;
