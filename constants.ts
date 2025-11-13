
import type { Transaction, Account, Category } from './types';

export const mockAccounts: Account[] = [];

export const mockCategories: Category[] = [];

export const mockTransactions: Omit<Transaction, 'id'>[] = [];
