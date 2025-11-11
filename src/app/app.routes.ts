import { Routes } from '@angular/router';
import { AuthGuard } from './guards/auth.guard';

export const routes: Routes = [
  // Default route - redirect to home
  {
    path: '',
    redirectTo: '/home',
    pathMatch: 'full'
  },
  // Home page
  { 
    path: 'login', 
    loadComponent: () => import('./pages/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'home',
    loadComponent: () => import('./pages/home/home.component').then(m => m.HomeComponent),
    title: 'หน้าหลัก - TPBD'
  },
  // Repair
  { 
    path: 'repair', 
    canActivate: [AuthGuard],
    loadComponent: () => import('./pages/repair/repair-home/repair-home.component').then(m => m.RepairHomeComponent),
    title: 'ระบบแจ้งซ่อม - TPBD'
  },
  {
    path: 'repair-form',
    canActivate: [AuthGuard],
    loadComponent: () => import('./pages/repair/repair-form/repair-form.component').then(m => m.RepairFormComponent),
    title: 'ฟอร์มแจ้งซ่อม - TPBD'
  },
  {
  path: 'repair-status',
  canActivate: [AuthGuard],
  loadComponent: () => import('./pages/repair/repair-status/repair-status.component').then(m => m.RepairStatusComponent),
  title: 'ตรวจสอบสถานะการซ่อม - TPBD'
  },
  {
  path: 'repair-history',
  canActivate: [AuthGuard],
  loadComponent: () => import('./pages/repair/repair-history/repair-history.component').then(m => m.RepairHistoryComponent),
  title: 'ประวัติการซ่อม - TPBD'
  },
  {
  path: 'repair-admin',
  canActivate: [AuthGuard],
  data: { role: 'admin' }, // Require admin role
  loadComponent: () => import('./pages/repair/repair-admin/repair-admin.component').then(m => m.RepairAdminComponent),
  title: 'ประวัติการซ่อม - TPBD'
  },
  { 
    path: 'unauthorized', 
    loadComponent: () => import('./pages/unauthorized/unauthorized.component').then(m => m.UnauthorizedComponent)
  },
  // Wildcard route - redirect to home for now
  { path: '**', redirectTo: '/home' }

  
];

// Navigation menu configuration (current available pages only)
export const navigationMenu = [
  {
    label: 'หน้าหลัก',
    icon: 'fas fa-home',
    route: '/home',
    order: 1
  },
  {
    label: 'แจ้งซ่อม',
    icon: 'fas fa-tools',
    route: '/repair-form',
    order: 2
  }
];

// Breadcrumb configuration (current pages only)
export const breadcrumbConfig = {
  '/home': 'หน้าหลัก',
  '/repair-form': 'แจ้งซ่อม'
};