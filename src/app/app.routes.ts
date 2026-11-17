import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards';
import { ShellComponent } from './layout/shell.component';

export const routes: Routes = [
  {
    path: 'login',
    title: 'Sign in',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login.component').then((m) => m.LoginComponent),
  },
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        title: 'Dashboard',
        loadComponent: () => import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
      },
      {
        path: 'customers',
        title: 'Customers',
        loadComponent: () => import('./features/customers/customer-list.component').then((m) => m.CustomerListComponent),
      },
      {
        path: 'customers/:id',
        title: 'Customer',
        loadComponent: () => import('./features/customers/customer-detail.component').then((m) => m.CustomerDetailComponent),
      },
      {
        path: 'invoices',
        title: 'Invoices',
        loadComponent: () => import('./features/invoices/invoice-list.component').then((m) => m.InvoiceListComponent),
      },
      {
        path: 'invoices/new',
        title: 'New invoice',
        loadComponent: () => import('./features/invoices/invoice-form.component').then((m) => m.InvoiceFormComponent),
      },
      {
        path: 'invoices/:id',
        title: 'Invoice',
        loadComponent: () => import('./features/invoices/invoice-detail.component').then((m) => m.InvoiceDetailComponent),
      },
      {
        path: 'invoices/:id/edit',
        title: 'Edit invoice',
        loadComponent: () => import('./features/invoices/invoice-form.component').then((m) => m.InvoiceFormComponent),
      },
      {
        path: 'tasks',
        title: 'Tasks',
        loadComponent: () => import('./features/tasks/task-board.component').then((m) => m.TaskBoardComponent),
      },
      {
        path: 'settings',
        title: 'Settings',
        loadComponent: () => import('./features/settings/settings.component').then((m) => m.SettingsComponent),
      },
    ],
  },
  {
    path: '**',
    title: 'Not found',
    loadComponent: () => import('./features/not-found.component').then((m) => m.NotFoundComponent),
  },
];
