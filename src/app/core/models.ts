export type CustomerStatus = 'active' | 'lead' | 'inactive';

export interface Customer {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  country: string;
  status: CustomerStatus;
  createdAt: string; // ISO
  avatarColor: string;
}

export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue';

export interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface Invoice {
  id: string;
  number: string;
  customerId: string;
  issueDate: string; // ISO
  dueDate: string; // ISO
  status: InvoiceStatus;
  items: InvoiceItem[];
  taxRate: number; // percent
  notes?: string;
}

export type TaskStatus = 'todo' | 'in-progress' | 'review' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high';

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignee: string;
  dueDate: string | null;
  tags: string[];
}

export interface Activity {
  id: string;
  icon: string;
  message: string;
  timestamp: string;
}

export interface User {
  name: string;
  email: string;
  role: string;
}

export const COUNTRIES = [
  'United States', 'United Kingdom', 'Germany', 'France', 'India', 'United Arab Emirates',
  'Canada', 'Australia', 'Japan', 'Singapore', 'Netherlands', 'Brazil',
];

export const TASK_COLUMNS: { status: TaskStatus; label: string; icon: string }[] = [
  { status: 'todo', label: 'To do', icon: 'radio_button_unchecked' },
  { status: 'in-progress', label: 'In progress', icon: 'pending' },
  { status: 'review', label: 'In review', icon: 'rate_review' },
  { status: 'done', label: 'Done', icon: 'check_circle' },
];

export const TEAM = ['Alex Morgan', 'Priya Nair', 'Sam Lee', 'Jordan Diaz', 'Noor Haddad'];
