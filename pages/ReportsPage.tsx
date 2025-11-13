
import React, { useMemo } from 'react';
import Card from '../components/ui/Card';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, PieChart, Pie, Cell } from 'recharts';
import type { Transaction } from '../types';

interface ReportsPageProps {
  transactions: Transaction[];
}

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
};

const ReportsPage: React.FC<ReportsPageProps> = ({ transactions }) => {
  const monthlyData = useMemo(() => {
    const dataByMonth: { [key: string]: { month: string; Receitas: number; Despesas: number } } = {};

    transactions.forEach(t => {
      const month = new Date(t.date).toLocaleString('pt-BR', { month: 'short', year: '2-digit' });
      if (!dataByMonth[month]) {
        dataByMonth[month] = { month, Receitas: 0, Despesas: 0 };
      }
      if (t.type === 'credit') {
        dataByMonth[month].Receitas += t.amount;
      } else {
        dataByMonth[month].Despesas += t.amount;
      }
    });

    return Object.values(dataByMonth);
  }, [transactions]);
  
  const expenseByPaymentMethod = useMemo(() => {
    const data: { [key: string]: number } = {
        dinheiro: 0,
        cartao: 0,
        transferencia: 0,
    };

    transactions.forEach(t => {
        if (t.type === 'debit') {
            data[t.paymentMethod] += t.amount;
        }
    });

    return Object.keys(data).map(key => ({
        name: key.charAt(0).toUpperCase() + key.slice(1),
        value: data[key as keyof typeof data]
    })).filter(item => item.value > 0);
  }, [transactions]);
  
  const COLORS = ['#D69E2E', '#374151', '#EDBF69'];

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold text-gray-800 dark:text-white">Relatórios</h2>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">Receitas vs. Despesas</h3>
          <div style={{ width: '100%', height: 300 }}>
            <ResponsiveContainer>
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-gray-200 dark:stroke-border-dark" />
                <XAxis dataKey="month" className="text-xs" />
                <YAxis tickFormatter={(value) => formatCurrency(value as number)} className="text-xs" />
                <Tooltip 
                  formatter={(value) => formatCurrency(value as number)} 
                  contentStyle={{ backgroundColor: '#1A1A1A', border: '1px solid #2C2C2C', borderRadius: '0.5rem' }} 
                  labelStyle={{ color: '#A0A0A0' }}
                  itemStyle={{ color: '#EAEAEA' }}
                 />
                <Legend />
                <Bar dataKey="Receitas" fill="#2ECC71" />
                <Bar dataKey="Despesas" fill="#e53e3e" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        
        <Card>
          <h3 className="text-lg font-semibold text-gray-800 dark:text-white mb-4">Distribuição de Despesas por Pagamento</h3>
           <div style={{ width: '100%', height: 300 }}>
             <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={expenseByPaymentMethod}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                    nameKey="name"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {expenseByPaymentMethod.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatCurrency(value as number)} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
           </div>
        </Card>
      </div>
    </div>
  );
};

export default ReportsPage;
