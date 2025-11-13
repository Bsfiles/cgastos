
export enum Page {
  Dashboard = 'dashboard',
  Transactions = 'transactions',
  Reports = 'reports',
  Receipts = 'receipts',
}

export interface Account {
  id: string;
  name: string;
  type: 'cash' | 'bank' | 'credit';
  balance: number;
}

export interface Category {
  id: string;
  name: string;
  type: 'revenue' | 'expense';
  parentId?: string | null;
}

export interface Transaction {
  id: number;
  type: 'credit' | 'debit';
  amount: number;
  date: string; // ISO 8601 format
  purpose: string;
  paymentmethod: 'dinheiro' | 'cartao' | 'transferencia';
  reconciled: boolean;
}

export interface UploadedFile {
    id: string;
    name: string;
    size: number;
    type: string;
    date: string;
    url: string;
    path: string; // folder path e.g., 'Janeiro/Entrada'
    storage_path: string; // full storage path e.g., 'public/Janeiro/Entrada/file.pdf'
}
