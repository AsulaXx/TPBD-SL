import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { RepairService, User, Technician, RepairRequest, Activity, DashboardStats, Task, TimelineEvent } from '../../../services/repair.service';
import { Router } from '@angular/router';

// Interfaces for admin-specific data
interface Settings {
  responseTime: number;
  maxWorkload: number;
  autoNotification: boolean;
  categories: CategorySetting[];
  prioritySettings: {
    high: number;
    medium: number;
    low: number;
  };
}

interface CategorySetting {
  id: string;
  name: string;
  count: number;
}

interface ReportData {
  totalRequests: number;
  completedRequests: number;
  averagePerDay: number;
  averageTime: number;
  completionRate: number;
  onTimeRate: number;
  satisfactionScore: number;
  categoryBreakdown: CategoryData[];
}

interface CategoryData {
  name: string;
  count: number;
  percentage: number;
}

@Component({
  selector: 'app-repair-admin',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './repair-admin.component.html',
  styleUrls: ['./repair-admin.component.css']
})
export class RepairAdminComponent implements OnInit, OnDestroy {

  // Current user
  currentUser: User = {
    id: 'admin-1',
    name: 'ผู้ดูแลระบบ',
    role: 'admin',
    email: 'admin@tpbd.ac.th'
  };

  // Active tab
  activeTab: string = 'dashboard';

  // Chart settings
  chartPeriod: string = 'week';
  reportPeriod: string = 'month';

  // Filters
  requestFilter = {
    status: '',
    priority: '',
    category: '',
    search: ''
  };

  // Data from service
  technicians: Technician[] = [];
  repairRequests: RepairRequest[] = [];
  recentActivities: Activity[] = [];
  dashboardStats: DashboardStats = {
    totalRequests: 0,
    completedRequests: 0,
    pendingRequests: 0,
    progressRequests: 0,
    urgentRequests: 0,
    averagePerDay: 0,
    averageTime: 0,
    completionRate: 0,
    onTimeRate: 0,
    satisfactionScore: 0
  };

  filteredRequests: RepairRequest[] = [];
  urgentRepairsList: RepairRequest[] = [];
  availableTechnicians: Technician[] = [];

  reportData: ReportData = {
    totalRequests: 0,
    completedRequests: 0,
    averagePerDay: 0,
    averageTime: 0,
    completionRate: 0,
    onTimeRate: 0,
    satisfactionScore: 0,
    categoryBreakdown: []
  };

  settings: Settings = {
    responseTime: 24,
    maxWorkload: 5,
    autoNotification: true,
    categories: [
      { id: '1', name: 'ไฟฟ้า', count: 0 },
      { id: '2', name: 'ประปา', count: 0 },
      { id: '3', name: 'โครงสร้าง', count: 0 },
      { id: '4', name: 'โสตทัศนูปกรณ์', count: 0 }
    ],
    prioritySettings: {
      high: 4,
      medium: 24,
      low: 72
    }
  };

  // Modal states
  assignmentModal = {
    show: false,
    repair: null as RepairRequest | null,
    selectedTechnician: null as Technician | null,
    estimatedCompletion: '',
    notes: ''
  };

  statusModal = {
    show: false,
    repair: null as RepairRequest | null,
    newStatus: '',
    totalCost: 0,
    updateNote: ''
  };

  detailsModal = {
    show: false,
    repair: null as RepairRequest | null
  };

  // Subscriptions
  private subscriptions: Subscription[] = [];

 constructor(
  private repairService: RepairService,
  private router: Router
) {}


  ngOnInit(): void {
    this.loadInitialData();
    this.subscribeToData();
    this.applyFilters();
    this.updateUrgentRepairs();
    this.updateAvailableTechnicians();
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  // ===== INITIALIZATION METHODS =====

  /**
   * Load initial data
   */
  private loadInitialData(): void {
  // Set current user as admin (mock)
  const mockAdmin: User = {
    id: 'admin-1',
    name: 'ผู้ดูแลระบบ',
    role: 'admin',
    email: 'admin@tpbd.ac.th'
  };
  this.currentUser = mockAdmin;
  this.repairService.setCurrentUser(mockAdmin);
  console.log('Admin panel initialized');
}
// ลบ method ที่อ้างอิง authFacade ออก หรือแก้เป็น:
logout(): void {
  if (confirm('ต้องการออกจากระบบหรือไม่?')) {
    console.log('Logging out...');
    this.router.navigate(['/login']);
  }
}

  /**
   * Subscribe to service data changes
   */
  private subscribeToData(): void {
    // Subscribe to repair requests
    const repairsSub = this.repairService.repairRequests$.subscribe({
      next: (requests: RepairRequest[]) => {
        this.repairRequests = requests;
        this.applyFilters();
        this.updateUrgentRepairs();
        this.updateReportData();
      },
      error: (error: any) => {
        console.error('Error loading repair requests:', error);
      }
    });
    this.subscriptions.push(repairsSub);

    // Subscribe to technicians
    const techniciansSub = this.repairService.technicians$.subscribe({
      next: (technicians: Technician[]) => {
        this.technicians = technicians;
        this.updateAvailableTechnicians();
      },
      error: (error: any) => {
        console.error('Error loading technicians:', error);
      }
    });
    this.subscriptions.push(techniciansSub);

    // Subscribe to activities
    const activitiesSub = this.repairService.activities$.subscribe({
      next: (activities: Activity[]) => {
        this.recentActivities = this.repairService.getRecentActivities(10);
      },
      error: (error: any) => {
        console.error('Error loading activities:', error);
      }
    });
    this.subscriptions.push(activitiesSub);

    // Subscribe to dashboard stats
    const statsSub = this.repairService.dashboardStats$.subscribe({
      next: (stats: DashboardStats) => {
        this.dashboardStats = stats;
      },
      error: (error: any) => {
        console.error('Error loading dashboard stats:', error);
      }
    });
    this.subscriptions.push(statsSub);
  }

  // ===== USER & ROLE METHODS =====

  /**
   * Get user role text
   */
  getUserRoleText(): string {
    const roleMap: { [key: string]: string } = {
      'admin': 'ผู้ดูแลระบบ',
      'manager': 'ผู้จัดการ',
      'technician': 'ช่างซ่อม'
    };
    return roleMap[this.currentUser.role] || this.currentUser.role;
  }

  // ===== STATISTICS METHODS =====

  /**
   * Get urgent repairs count
   */
  getUrgentRepairs(): number {
    return this.dashboardStats.urgentRequests;
  }

  /**
   * Get pending repairs count
   */
  getPendingRepairs(): number {
    return this.dashboardStats.pendingRequests;
  }

  /**
   * Get in progress repairs count
   */
  getInProgressRepairs(): number {
    return this.dashboardStats.progressRequests;
  }

  /**
   * Get today completed repairs count
   */
  getTodayCompletedRepairs(): number {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    return this.repairRequests.filter(r => 
      r.status === 'completed' && 
      r.completedDate && 
      r.completedDate >= today && 
      r.completedDate < tomorrow
    ).length;
  }

  // ===== TAB NAVIGATION =====

  /**
   * Set active tab
   */
  setActiveTab(tab: string): void {
    this.activeTab = tab;
    
    if (tab === 'dashboard') {
      console.log('Updating chart for period:', this.chartPeriod);
    }
  }

  // ===== FILTER METHODS =====

  /**
   * Apply filters to requests
   */
  applyFilters(): void {
    this.filteredRequests = this.repairRequests.filter(request => {
      // Status filter
      if (this.requestFilter.status && request.status !== this.requestFilter.status) {
        return false;
      }

      // Priority filter
      if (this.requestFilter.priority && request.priority !== this.requestFilter.priority) {
        return false;
      }

      // Category filter
      if (this.requestFilter.category && request.category !== this.requestFilter.category) {
        return false;
      }

      // Search filter
      if (this.requestFilter.search) {
        const searchTerm = this.requestFilter.search.toLowerCase();
        const searchFields = [
          request.ticketNumber,
          request.title,
          request.location,
          request.reporterName
        ].join(' ').toLowerCase();
        
        if (!searchFields.includes(searchTerm)) {
          return false;
        }
      }

      return true;
    });
  }

  // ===== UPDATE METHODS =====

  /**
   * Update urgent repairs list
   */
  private updateUrgentRepairs(): void {
    this.urgentRepairsList = this.repairRequests
      .filter(r => r.priority === 'high' && r.status === 'pending')
      .sort((a, b) => b.createdDate.getTime() - a.createdDate.getTime())
      .slice(0, 5);
  }

  /**
   * Update available technicians list
   */
  private updateAvailableTechnicians(): void {
    this.availableTechnicians = this.technicians.filter(t => 
      t.status === 'available' && t.currentWorkload < t.maxWorkload
    );
  }

  /**
   * Update report data
   */
  private updateReportData(): void {
    const categoryBreakdown = this.getCategoryBreakdown();
    
    this.reportData = {
      totalRequests: this.dashboardStats.totalRequests,
      completedRequests: this.dashboardStats.completedRequests,
      averagePerDay: this.dashboardStats.averagePerDay,
      averageTime: this.dashboardStats.averageTime,
      completionRate: this.dashboardStats.completionRate,
      onTimeRate: this.dashboardStats.onTimeRate,
      satisfactionScore: this.dashboardStats.satisfactionScore,
      categoryBreakdown
    };

    // Update settings categories count
    this.settings.categories.forEach(category => {
      const breakdown = categoryBreakdown.find(b => b.name === category.name);
      category.count = breakdown ? breakdown.count : 0;
    });
  }

  /**
   * Get category breakdown
   */
  private getCategoryBreakdown(): CategoryData[] {
    const categoryCount: { [key: string]: number } = {};
    const total = this.repairRequests.length;

    this.repairRequests.forEach(request => {
      const categoryName = this.getCategoryText(request.category);
      categoryCount[categoryName] = (categoryCount[categoryName] || 0) + 1;
    });

    return Object.entries(categoryCount).map(([name, count]) => ({
      name,
      count,
      percentage: total > 0 ? Math.round((count / total) * 100) : 0
    }));
  }

  // ===== QUICK ACTION METHODS =====

  /**
   * View urgent repairs
   */
  viewUrgentRepairs(): void {
    this.setActiveTab('requests');
    this.requestFilter = { status: '', priority: 'high', category: '', search: '' };
    this.applyFilters();
  }

  /**
   * View pending repairs
   */
  viewPendingRepairs(): void {
    this.setActiveTab('requests');
    this.requestFilter = { status: 'pending', priority: '', category: '', search: '' };
    this.applyFilters();
  }

  /**
   * View in progress repairs
   */
  viewInProgressRepairs(): void {
    this.setActiveTab('requests');
    this.requestFilter = { status: 'progress', priority: '', category: '', search: '' };
    this.applyFilters();
  }

  /**
   * View completed repairs
   */
  viewCompletedRepairs(): void {
    this.setActiveTab('reports');
  }

  // ===== REFRESH METHODS =====

  /**
   * Refresh data
   */
  refreshData(): void {
    console.log('Refreshing dashboard data...');
    // Data will refresh automatically through subscriptions
    this.recentActivities = this.repairService.getRecentActivities(10);
  }

  // ===== ASSIGNMENT METHODS =====

  /**
   * Quick assign repair
   */
  quickAssign(repair: RepairRequest): void {
    // Find best available technician
    const availableTechs = this.technicians.filter(t => 
      t.status === 'available' && t.currentWorkload < t.maxWorkload
    );
    
    if (availableTechs.length === 0) {
      alert('ไม่มีช่างว่างในขณะนี้');
      return;
    }

    // Auto-assign to technician with lowest workload
    const bestTech = availableTechs.reduce((prev, current) => 
      prev.currentWorkload < current.currentWorkload ? prev : current
    );

    this.assignmentModal = {
      show: true,
      repair: repair,
      selectedTechnician: bestTech,
      estimatedCompletion: this.getDefaultEstimatedTime(repair.priority),
      notes: ''
    };
  }

  /**
   * Assign repair to technician
   */
  assignRepair(repair: RepairRequest): void {
    this.assignmentModal = {
      show: true,
      repair: repair,
      selectedTechnician: null,
      estimatedCompletion: this.getDefaultEstimatedTime(repair.priority),
      notes: ''
    };
    this.updateAvailableTechnicians();
  }

  /**
   * Select technician for assignment
   */
  selectTechnician(technician: Technician): void {
    this.assignmentModal.selectedTechnician = technician;
  }

  /**
   * Confirm assignment
   */
  confirmAssignment(): void {
    if (!this.assignmentModal.repair || !this.assignmentModal.selectedTechnician) {
      return;
    }

    const repair = this.assignmentModal.repair;
    const technician = this.assignmentModal.selectedTechnician;
    const estimatedCompletion = this.assignmentModal.estimatedCompletion ? 
      new Date(this.assignmentModal.estimatedCompletion) : undefined;

    this.repairService.assignRepairToTechnician(
      repair.id,
      technician.id,
      estimatedCompletion,
      this.assignmentModal.notes
    ).subscribe({
      next: (updatedRepair: RepairRequest) => {
        this.closeAssignmentModal();
        alert(`มอบหมายงานให้ ${technician.name} เรียบร้อยแล้ว`);
      },
      error: (error: any) => {
        alert('เกิดข้อผิดพลาดในการมอบหมายงาน');
        console.error('Error assigning repair:', error);
      }
    });
  }

  /**
   * Close assignment modal
   */
  closeAssignmentModal(): void {
    this.assignmentModal = {
      show: false,
      repair: null,
      selectedTechnician: null,
      estimatedCompletion: '',
      notes: ''
    };
  }

  /**
   * Get default estimated completion time
   */
  private getDefaultEstimatedTime(priority: string): string {
    const now = new Date();
    const hours = this.settings.prioritySettings[priority as keyof typeof this.settings.prioritySettings] || 24;
    const estimatedDate = new Date(now.getTime() + hours * 60 * 60 * 1000);
    
    // Format for datetime-local input
    return estimatedDate.toISOString().slice(0, 16);
  }

  // ===== STATUS UPDATE METHODS =====

  /**
   * Update repair status
   */
  updateStatus(repair: RepairRequest): void {
    this.statusModal = {
      show: true,
      repair: repair,
      newStatus: repair.status,
      totalCost: repair.totalCost || 0,
      updateNote: ''
    };
  }

  /**
   * Confirm status update
   */
  confirmStatusUpdate(): void {
    if (!this.statusModal.repair || !this.statusModal.newStatus) {
      return;
    }

    const repair = this.statusModal.repair;
    const newStatus = this.statusModal.newStatus as RepairRequest['status'];

    this.repairService.updateRepairStatus(
      repair.id,
      newStatus,
      this.statusModal.updateNote,
      this.statusModal.totalCost
    ).subscribe({
      next: (updatedRepair: RepairRequest) => {
        this.closeStatusModal();
        alert('อัพเดทสถานะเรียบร้อยแล้ว');
      },
      error: (error: any) => {
        alert('เกิดข้อผิดพลาดในการอัพเดทสถานะ');
        console.error('Error updating status:', error);
      }
    });
  }

  /**
   * Close status modal
   */
  closeStatusModal(): void {
    this.statusModal = {
      show: false,
      repair: null,
      newStatus: '',
      totalCost: 0,
      updateNote: ''
    };
  }

  // ===== MODAL METHODS =====

  /**
   * View repair details
   */
  viewRepairDetails(repair: RepairRequest): void {
    this.detailsModal = {
      show: true,
      repair: repair
    };
  }

  /**
   * Close details modal
   */
  closeDetailsModal(): void {
    this.detailsModal = {
      show: false,
      repair: null
    };
  }

  /**
   * Print repair details
   */
  printRepairDetails(): void {
    window.print();
  }

  // ===== TECHNICIAN METHODS =====

  /**
   * Add new technician
   */
  addTechnician(): void {
    console.log('Adding new technician...');
    // In real app, this would open a form or navigate to add technician page
    alert('ฟีเจอร์เพิ่มช่างใหม่จะพร้อมในเร็วๆ นี้');
  }

  /**
   * View technician details
   */
  viewTechnicianDetails(technician: Technician): void {
    console.log('Viewing technician details:', technician.name);
    alert(`ดูรายละเอียดของ ${technician.name}`);
  }

  /**
   * Assign work to technician
   */
  assignToTechnician(technician: Technician): void {
    console.log('Assigning work to technician:', technician.name);
    alert(`มอบหมายงานให้ ${technician.name}`);
  }

  /**
   * Contact technician
   */
  contactTechnician(technician: Technician): void {
    if (technician.phone) {
      window.location.href = `tel:${technician.phone}`;
    } else {
      alert('ไม่พบเบอร์โทรของช่างท่านนี้');
    }
  }

  // ===== CHART METHODS =====

  /**
   * Update chart
   */
  updateChart(): void {
    console.log('Updating chart for period:', this.chartPeriod);
    // In real implementation, this would update the chart with new data
  }

  // ===== REPORT METHODS =====

  /**
   * Generate reports
   */
  generateReports(): void {
    console.log('Generating reports for period:', this.reportPeriod);
    // In real app, this would fetch new report data based on selected period
    this.updateReportData();
  }

  /**
   * Export report
   */
  exportReport(format: 'pdf' | 'excel' | 'csv'): void {
    console.log(`Exporting report in ${format} format...`);
    
    if (format === 'csv') {
      const csvData = this.repairService.exportRepairRequests('csv');
      const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `repair-report-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    } else {
      alert(`กำลังส่งออกรายงานในรูปแบบ ${format.toUpperCase()}...`);
    }
  }

  // ===== SETTINGS METHODS =====

  /**
   * Save settings
   */
  saveSettings(): void {
    console.log('Saving settings...', this.settings);
    // In real app, this would save settings to backend
    alert('บันทึกการตั้งค่าเรียบร้อยแล้ว');
  }

  /**
   * Add category
   */
  addCategory(): void {
    const categoryName = prompt('ชื่อหมวดหมู่ใหม่:');
    if (categoryName && categoryName.trim()) {
      const newCategory: CategorySetting = {
        id: Date.now().toString(),
        name: categoryName.trim(),
        count: 0
      };
      this.settings.categories.push(newCategory);
      this.saveSettings();
    }
  }

  /**
   * Edit category
   */
  editCategory(category: CategorySetting): void {
    const newName = prompt('แก้ไขชื่อหมวดหมู่:', category.name);
    if (newName && newName.trim() && newName !== category.name) {
      category.name = newName.trim();
      this.saveSettings();
    }
  }

  /**
   * Delete category
   */
  deleteCategory(category: CategorySetting): void {
    if (confirm(`ต้องการลบหมวดหมู่ "${category.name}" หรือไม่?`)) {
      const index = this.settings.categories.findIndex(c => c.id === category.id);
      if (index !== -1) {
        this.settings.categories.splice(index, 1);
        this.saveSettings();
      }
    }
  }

  // ===== NAVIGATION METHODS =====

  /**
   * Go back to previous page
   */
  goBack(): void {
    // In real app, this would use Router to navigate back
    window.history.back();
  }

  // ===== UTILITY METHODS =====

  /**
   * Get activity icon based on type
   */
  getActivityIcon(type: string): string {
    const iconMap: { [key: string]: string } = {
      'request_created': 'fas fa-plus',
      'request_assigned': 'fas fa-user-plus',
      'request_completed': 'fas fa-check-circle',
      'technician_added': 'fas fa-user-plus'
    };
    return iconMap[type] || 'fas fa-info-circle';
  }

  /**
   * Get status icon
   */
  getStatusIcon(status: string): string {
    const iconMap: { [key: string]: string } = {
      'pending': 'fas fa-clock',
      'assigned': 'fas fa-user-check',
      'progress': 'fas fa-cog fa-spin',
      'completed': 'fas fa-check-circle',
      'cancelled': 'fas fa-times-circle'
    };
    return iconMap[status] || 'fas fa-question-circle';
  }

  /**
   * Get status text in Thai
   */
  getStatusText(status: string): string {
    const statusMap: { [key: string]: string } = {
      'pending': 'รอมอบหมาย',
      'assigned': 'มอบหมายแล้ว',
      'progress': 'กำลังดำเนินการ',
      'completed': 'เสร็จสิ้น',
      'cancelled': 'ยกเลิก'
    };
    return statusMap[status] || status;
  }

  /**
   * Get priority text in Thai
   */
  getPriorityText(priority: string): string {
    const priorityMap: { [key: string]: string } = {
      'high': 'สูง',
      'medium': 'ปานกลาง',
      'low': 'ต่ำ'
    };
    return priorityMap[priority] || priority;
  }

  /**
   * Get category text in Thai
   */
  getCategoryText(category: string): string {
    const categoryMap: { [key: string]: string } = {
      'electrical': 'ไฟฟ้า',
      'plumbing': 'ประปา',
      'construction': 'โครงสร้าง',
      'audiovisual': 'โสตทัศนูปกรณ์'
    };
    return categoryMap[category] || category;
  }

  /**
   * Get time ago text
   */
  getTimeAgo(date: Date): string {
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'เมื่อสักครู่';
    if (diffInMinutes < 60) return `${diffInMinutes} นาทีที่แล้ว`;
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours} ชั่วโมงที่แล้ว`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `${diffInDays} วันที่แล้ว`;
    
    const diffInWeeks = Math.floor(diffInDays / 7);
    return `${diffInWeeks} สัปดาห์ที่แล้ว`;
  }

  /**
   * Check if repair is overdue
   */
  isOverdue(repair: RepairRequest): boolean {
    if (!repair.estimatedCompletion || repair.status === 'completed') {
      return false;
    }
    return new Date() > repair.estimatedCompletion;
  }

  /**
   * Get workload percentage
   */
  getWorkloadPercentage(technician: Technician): number {
    return Math.min(100, (technician.currentWorkload / technician.maxWorkload) * 100);
  }

  /**
   * Get technician status color
   */
  getTechnicianStatusColor(status: string): string {
    const colorMap: { [key: string]: string } = {
      'available': '#10b981',
      'busy': '#f59e0b',
      'offline': '#ef4444'
    };
    return colorMap[status] || '#6b7280';
  }

  /**
   * Get status color class
   */
  getStatusColorClass(status: string): string {
    const colorMap: { [key: string]: string } = {
      'pending': 'status-pending',
      'assigned': 'status-assigned',
      'progress': 'status-progress',
      'completed': 'status-completed',
      'cancelled': 'status-cancelled'
    };
    return colorMap[status] || '';
  }

  /**
   * Get priority color class
   */
  getPriorityColorClass(priority: string): string {
    const colorMap: { [key: string]: string } = {
      'low': 'priority-low',
      'medium': 'priority-medium',
      'high': 'priority-high'
    };
    return colorMap[priority] || '';
  }

  /**
   * Format currency
   */
  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('th-TH', {
      style: 'currency',
      currency: 'THB'
    }).format(amount);
  }

  /**
   * Get performance indicator
   */
  getPerformanceIndicator(value: number, type: 'completion' | 'satisfaction' | 'ontime'): string {
    let thresholds: { good: number; fair: number };
    
    switch (type) {
      case 'completion':
        thresholds = { good: 80, fair: 60 };
        break;
      case 'satisfaction':
        thresholds = { good: 4, fair: 3 };
        break;
      case 'ontime':
        thresholds = { good: 85, fair: 70 };
        break;
      default:
        return 'unknown';
    }

    if (value >= thresholds.good) return 'excellent';
    if (value >= thresholds.fair) return 'good';
    return 'needs-improvement';
  }

  /**
   * Get dashboard summary
   */
  getDashboardSummary(): string {
    const stats = this.dashboardStats;
    const total = stats.totalRequests;
    const pending = stats.pendingRequests;
    const urgent = stats.urgentRequests;

    if (total === 0) {
      return 'ยังไม่มีรายการซ่อมในระบบ';
    }

    let summary = `รายการซ่อมทั้งหมด ${total} รายการ`;
    
    if (pending > 0) {
      summary += `, รอดำเนินการ ${pending} รายการ`;
    }
    
    if (urgent > 0) {
      summary += `, เร่งด่วน ${urgent} รายการ`;
    }

    return summary;
  }

  /**
   * Get repair trend
   */
  getRepairTrend(): string {
    // This would calculate trend based on historical data
    // For now, return placeholder
    return 'เพิ่มขึ้น 12% จากเดือนที่แล้ว';
  }

  /**
   * Export dashboard data
   */
  exportDashboardData(): void {
    const dashboardData = {
      stats: this.dashboardStats,
      urgentRepairs: this.urgentRepairsList,
      recentActivities: this.recentActivities,
      technicians: this.technicians,
      exportDate: new Date().toISOString()
    };

    const blob = new Blob([JSON.stringify(dashboardData, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dashboard-data-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    window.URL.revokeObjectURL(url);

    alert('ส่งออกข้อมูลแดชบอร์ดเรียบร้อยแล้ว');
  }

  // ===== TRACKBY FUNCTIONS =====

  /**
   * TrackBy functions for ngFor performance optimization
   */
  trackByActivityId(index: number, activity: Activity): string {
    return activity.id;
  }

  trackByRepairId(index: number, repair: RepairRequest): string {
    return repair.id;
  }

  trackByTechnicianId(index: number, technician: Technician): string {
    return technician.id;
  }

  trackByTaskId(index: number, task: Task): string {
    return task.id;
  }

  trackByTimelineId(index: number, event: TimelineEvent): string {
    return event.id;
  }

  trackByCategoryId(index: number, category: CategorySetting | CategoryData): string {
    if ('id' in category) {
      // CategorySetting type
      return category.id;
    } else {
      // CategoryData type
      return category.name;
    }
  }

  trackByIndex(index: number, item: any): number {
    return index;
  }

  // ===== BULK OPERATIONS =====

  /**
   * Bulk assign repairs
   */
  bulkAssignRepairs(repairIds: string[], technicianId: string): void {
    console.log('Bulk assigning repairs:', repairIds, 'to technician:', technicianId);
    // Implementation for bulk assignment
    alert('การมอบหมายงานหลายรายการพร้อมกันจะพร้อมในเร็วๆ นี้');
  }

  /**
   * Bulk update status
   */
  bulkUpdateStatus(repairIds: string[], status: string): void {
    console.log('Bulk updating status:', repairIds, 'to status:', status);
    // Implementation for bulk status update
    alert('การอัพเดทสถานะหลายรายการพร้อมกันจะพร้อมในเร็วๆ นี้');
  }

  /**
   * Clear all completed repairs
   */
  clearCompletedRepairs(): void {
    if (confirm('ต้องการล้างรายการซ่อมที่เสร็จสิ้นแล้วทั้งหมดหรือไม่?')) {
      // In real app, this would archive completed repairs
      console.log('Clearing completed repairs...');
      alert('ล้างรายการซ่อมที่เสร็จสิ้นแล้วเรียบร้อย');
    }
  }

  /**
   * Reset all data (for testing)
   */
  resetAllData(): void {
    if (confirm('คำเตือน: การรีเซ็ตจะลบข้อมูลทั้งหมดในระบบ\nต้องการดำเนินการต่อหรือไม่?')) {
      this.repairService.clearAllData();
      alert('รีเซ็ตข้อมูลเรียบร้อยแล้ว');
    }
  }
}