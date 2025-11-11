import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { RepairService, User, RepairRequest, Activity, DashboardStats } from '../../../services/repair.service';

// Interfaces
interface RepairCategory {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  count: number;
  isActive: boolean;
}

@Component({
  selector: 'app-repair-home',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './repair-home.component.html',
  styleUrls: ['./repair-home.component.css']
})
export class RepairHomeComponent implements OnInit, OnDestroy {
  
  // Loading states
  isLoading = true;
  isStatsLoading = false;
  isActivitiesLoading = false;

  // User properties
  currentUser: User | null = null;
  isAdmin = false;
  canViewAdmin = false;

  // Dashboard data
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

  // Data arrays
  recentActivities: Activity[] = [];
  repairCategories: RepairCategory[] = [];
  repairRequests: RepairRequest[] = [];

  // Error states
  error: string | null = null;
  statsError: string | null = null;
  activitiesError: string | null = null;

  // UI states
  showEmptyState = false;
  refreshing = false;

  // Subscriptions
  private subscriptions: Subscription[] = [];

  constructor(
    private router: Router,
    private repairService: RepairService,
  ) {}

  ngOnInit(): void {
    this.initializeComponent();
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  /**
   * Initialize component data
   */
  private initializeComponent(): void {
    this.isLoading = true;
    
    try {
      // Load user data
      this.loadCurrentUser();
      
      // Subscribe to data changes
      this.subscribeToDataChanges();
      
      // Load initial data
      this.loadRepairCategories();
      
    } catch (error) {
      console.error('Error initializing dashboard:', error);
      this.error = 'เกิดข้อผิดพลาดในการโหลดข้อมูล';
    } finally {
      this.isLoading = false;
    }
  }

  /**
   * Subscribe to service data changes
   */
  private subscribeToDataChanges(): void {
    // Subscribe to repair requests
    const repairsSub = this.repairService.repairRequests$.subscribe({
      next: (requests: RepairRequest[]) => {
        this.repairRequests = requests;
        this.updateCategoryCounts();
        this.checkEmptyState();
      },
      error: (error: any) => {
        console.error('Error loading repair requests:', error);
      }
    });
    this.subscriptions.push(repairsSub);

    // Subscribe to dashboard stats
    const statsSub = this.repairService.dashboardStats$.subscribe({
      next: (stats: DashboardStats) => {
        this.dashboardStats = stats;
        this.isStatsLoading = false;
        this.statsError = null;
      },
      error: (error: any) => {
        console.error('Error loading dashboard stats:', error);
        this.statsError = 'ไม่สามารถโหลดสถิติได้';
        this.isStatsLoading = false;
      }
    });
    this.subscriptions.push(statsSub);

    // Subscribe to activities
    const activitiesSub = this.repairService.activities$.subscribe({
      next: (activities: Activity[]) => {
        this.recentActivities = this.repairService.getRecentActivities(5);
        this.isActivitiesLoading = false;
        this.activitiesError = null;
      },
      error: (error: any) => {
        console.error('Error loading activities:', error);
        this.activitiesError = 'ไม่สามารถโหลดกิจกรรมล่าสุดได้';
        this.isActivitiesLoading = false;
      }
    });
    this.subscriptions.push(activitiesSub);
  }

  /**
   * Load current user data from service
   */
  private loadCurrentUser(): void {
  this.currentUser = this.repairService.getCurrentUser();
  this.checkUserPermissions();
  
  // If no user, set default teacher user for demonstration
  if (!this.currentUser) {
    const defaultUser: User = {
      id: 'demo-user',
      name: 'ครูตัวอย่าง',
      role: 'teacher',
      email: 'teacher@tpbd.ac.th',
      phone: '081-234-5678',
      department: 'thai',
      permissions: []
    };
    this.repairService.setCurrentUser(defaultUser);
    this.currentUser = defaultUser;
    this.checkUserPermissions();
  }
}

  /**
   * Check user permissions
   */
  private checkUserPermissions(): void {
    if (!this.currentUser) {
      this.isAdmin = false;
      this.canViewAdmin = false;
      return;
    }

    // Check admin permissions
    this.isAdmin = ['admin', 'manager'].includes(this.currentUser.role);
    this.canViewAdmin = this.currentUser.permissions?.includes('view_admin') || this.isAdmin;
  }

  /**
   * Load repair categories with initial structure
   */
  private loadRepairCategories(): void {
    this.repairCategories = [
      {
        id: 'electrical',
        name: 'ประเภทไฟฟ้า',
        description: 'หลอดไฟ, พัดลม, เครื่องปรับอากาศ, โทรศัพท์',
        icon: 'fas fa-bolt',
        color: 'linear-gradient(135deg, #f59e0b, #d97706)',
        count: 0,
        isActive: true
      },
      {
        id: 'plumbing',
        name: 'ประเภทประปา / สุขาภิบาล',
        description: 'ท่อประปา, ก๊อกน้ำ, ระบบชักโครก, ระบบน้ำทิ้ง',
        icon: 'fas fa-tint',
        color: 'linear-gradient(135deg, #3b82f6, #1d4ed8)',
        count: 0,
        isActive: true
      },
      {
        id: 'construction',
        name: 'ไม้ / ปูน / เหล็ก / ประตู',
        description: 'โต๊ะ, เก้าอี้, ประตู, หน้าต่าง, พื้น ผนัง ฝ้า',
        icon: 'fas fa-hammer',
        color: 'linear-gradient(135deg, #8b5cf6, #7c3aed)',
        count: 0,
        isActive: true
      },
      {
        id: 'audiovisual',
        name: 'งานโสตทัศนูปกรณ์',
        description: 'ไมค์, ลำโพง, เครื่องขยายเสียง',
        icon: 'fas fa-video',
        color: 'linear-gradient(135deg, #10b981, #059669)',
        count: 0,
        isActive: true
      }
    ];

    // Update counts with current data
    this.updateCategoryCounts();
  }

  /**
   * Update category counts based on current repair requests
   */
  private updateCategoryCounts(): void {
    this.repairCategories.forEach(category => {
      category.count = this.repairRequests.filter(request => 
        request.category === category.id
      ).length;
    });
  }

  /**
   * Check if should show empty state
   */
  private checkEmptyState(): void {
    this.showEmptyState = this.dashboardStats.totalRequests === 0 && 
                         this.recentActivities.length === 0 &&
                         !this.isLoading;
  }

  /**
   * Navigation methods
   */
  navigateToRepairForm(): void {
    this.router.navigate(['/repair-form']);
  }

  navigateToStatus(): void {
    this.router.navigate(['/repair-status']);
  }

  navigateToHistory(): void {
    this.router.navigate(['/repair-history']);
  }

  navigateToAdmin(): void {
    if (!this.canViewAdmin) {
      alert('คุณไม่มีสิทธิ์เข้าถึงหน้านี้');
      return;
    }
    this.router.navigate(['/repair-admin']);
  }

  /**
   * Action methods
   */
  async refreshDashboard(): Promise<void> {
    if (this.refreshing) return;
    
    try {
      this.refreshing = true;
      // Data will be updated automatically through subscriptions
      // Just trigger a manual refresh by re-subscribing
      this.subscribeToDataChanges();
    } catch (error) {
      console.error('Error refreshing dashboard:', error);
    } finally {
      this.refreshing = false;
    }
  }

  onCategoryClick(category: RepairCategory): void {
    if (!category.isActive) return;
    
    // Navigate to repair form with pre-selected category
    this.router.navigate(['/repair-form'], { 
      queryParams: { category: category.id } 
    });
  }

  onActivityClick(activity: Activity): void {
    // Navigate to activity details
    if (activity.repairId) {
      const repair = this.repairRequests.find(r => r.id === activity.repairId);
      if (repair) {
        this.router.navigate(['/repair-status'], { 
          queryParams: { ticket: repair.ticketNumber } 
        });
      }
    }
  }

  viewAllActivities(): void {
    this.router.navigate(['/repair-history']);
  }

  /**
   * Quick action methods
   */
  viewUrgentRepairs(): void {
    this.router.navigate(['/repair-history'], {
      queryParams: { priority: 'high', status: 'pending' }
    });
  }

  viewPendingRepairs(): void {
    this.router.navigate(['/repair-history'], {
      queryParams: { status: 'pending' }
    });
  }

  viewCompletedRepairs(): void {
    this.router.navigate(['/repair-history'], {
      queryParams: { status: 'completed' }
    });
  }

  /**
   * Contact methods
   */
  emergencyContact(): void {
    const phone = '02-123-4567'; // TODO: Get from config
    if (confirm(`ต้องการโทรหาหน่วยงานอาคารสถานที่ ${phone} หรือไม่?`)) {
      window.location.href = `tel:${phone}`;
    }
  }

  sendEmail(): void {
    const email = 'repair@tpbd.ac.th'; // TODO: Get from config
    const subject = 'สอบถามเรื่องการซ่อมแซม';
    const body = 'สวัสดีครับ/ค่ะ ต้องการสอบถามเรื่อง...';
    
    window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  /**
   * Utility methods
   */
  getStatusIcon(status: string): string {
    const iconMap: { [key: string]: string } = {
      'pending': 'fas fa-clock',
      'progress': 'fas fa-cog fa-spin',
      'completed': 'fas fa-check-circle',
      'cancelled': 'fas fa-times-circle'
    };
    return iconMap[status] || 'fas fa-question-circle';
  }

  getStatusText(status: string): string {
    const statusMap: { [key: string]: string } = {
      'pending': 'รอดำเนินการ',
      'progress': 'กำลังซ่อม', 
      'completed': 'เสร็จสิ้น',
      'cancelled': 'ยกเลิก',
      'assigned': 'มอบหมายแล้ว'
    };
    return statusMap[status] || 'ไม่ทราบสถานะ';
  }

  getGreeting(): string {
    const hour = new Date().getHours();
    
    if (hour < 12) {
      return 'สวัสดีตอนเช้า';
    } else if (hour < 17) {
      return 'สวัสดีตอนบ่าย';
    } else {
      return 'สวัสดีตอนเย็น';
    }
  }

  getFormattedDate(): string {
    const options: Intl.DateTimeFormatOptions = {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    };
    
    return new Date().toLocaleDateString('th-TH', options);
  }

  /**
   * Computed properties
   */
  get hasUrgentRepairs(): boolean {
    return this.dashboardStats.urgentRequests > 0;
  }

  get completionPercentage(): number {
    const total = this.dashboardStats.totalRequests;
    const completed = this.dashboardStats.completedRequests;
    return total > 0 ? Math.round((completed / total) * 100) : 0;
  }

  get mostActiveCategory(): RepairCategory | null {
    if (this.repairCategories.length === 0) return null;
    
    return this.repairCategories.reduce((prev, current) => 
      prev.count > current.count ? prev : current
    );
  }

  get userName(): string {
    return this.currentUser?.name || 'ผู้ใช้งาน';
  }

  get userRole(): string {
    if (!this.currentUser) return '';
    
    const roleMap: { [key: string]: string } = {
      'admin': 'ผู้ดูแลระบบ',
      'manager': 'ผู้จัดการ',
      'technician': 'ช่างซ่อม',
      'teacher': 'ครู',
      'staff': 'เจ้าหน้าที่',
      'student': 'นักเรียน'
    };
    
    return roleMap[this.currentUser.role] || this.currentUser.role;
  }

  /**
   * Get recent repairs for current user
   */
  getUserRecentRepairs(): RepairRequest[] {
    if (!this.currentUser) return [];
    
    return this.repairRequests
      .filter(repair => repair.reporterName === this.currentUser!.name)
      .sort((a, b) => b.createdDate.getTime() - a.createdDate.getTime())
      .slice(0, 3);
  }

  /**
   * Get pending repairs count for current user
   */
  getUserPendingCount(): number {
    if (!this.currentUser) return 0;
    
    return this.repairRequests.filter(repair => 
      repair.reporterName === this.currentUser!.name && 
      (repair.status === 'pending' || repair.status === 'assigned')
    ).length;
  }

  /**
   * Get activity description with proper formatting
   */
  getActivityDescription(activity: Activity): string {
    const repair = activity.repairId ? 
      this.repairRequests.find(r => r.id === activity.repairId) : null;
      
    if (repair) {
      return `${activity.description} - ${repair.location}`;
    }
    return activity.description;
  }

  /**
   * Get activity title (for template compatibility)
   */
  getActivityTitle(activity: Activity): string {
    const repair = activity.repairId ? 
      this.repairRequests.find(r => r.id === activity.repairId) : null;
    return repair ? repair.title : activity.description;
  }

  /**
   * Get activity location (for template compatibility)
   */
  getActivityLocation(activity: Activity): string {
    const repair = activity.repairId ? 
      this.repairRequests.find(r => r.id === activity.repairId) : null;
    return repair ? repair.location : '';
  }

  /**
   * Get activity date (for template compatibility)
   */
  getActivityDate(activity: Activity): Date {
    return activity.timestamp;
  }

  /**
   * Get time ago for activities
   */
  getTimeAgo(date: Date): string {
    const now = new Date();
    const diffTime = now.getTime() - date.getTime();
    const diffMinutes = Math.floor(diffTime / (1000 * 60));
    const diffHours = Math.floor(diffTime / (1000 * 60 * 60));
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffMinutes < 1) return 'เมื่อสักครู่';
    if (diffMinutes < 60) return `${diffMinutes} นาทีที่แล้ว`;
    if (diffHours < 24) return `${diffHours} ชั่วโมงที่แล้ว`;
    if (diffDays < 7) return `${diffDays} วันที่แล้ว`;
    
    const diffWeeks = Math.floor(diffDays / 7);
    return `${diffWeeks} สัปดาห์ที่แล้ว`;
  }

  /**
   * TrackBy functions for ngFor performance
   */
  trackByActivityId(index: number, activity: Activity): string {
    return activity.id;
  }

  trackByCategoryId(index: number, category: RepairCategory): string {
    return category.id;
  }

  trackByRepairId(index: number, repair: RepairRequest): string {
    return repair.id;
  }

  /**
   * Error handling
   */
  retryLoadStats(): void {
    this.isStatsLoading = true;
    this.statsError = null;
    // Stats will be loaded automatically through subscription
  }

  retryLoadActivities(): void {
    this.isActivitiesLoading = true;
    this.activitiesError = null;
    // Activities will be loaded automatically through subscription
  }

  /**
   * Filter methods for display
   */
  getActivitiesByStatus(status: string): Activity[] {
    return this.recentActivities.filter(activity => activity.status === status);
  }

  getActiveCategories(): RepairCategory[] {
    return this.repairCategories.filter(category => category.isActive);
  }

  /**
   * Get category by id
   */
  getCategoryById(categoryId: string): RepairCategory | null {
    return this.repairCategories.find(c => c.id === categoryId) || null;
  }

  /**
   * Check if user has repairs
   */
  get userHasRepairs(): boolean {
    return this.getUserRecentRepairs().length > 0;
  }

  /**
   * Get user's completed repairs this month
   */
  getUserMonthlyCompleted(): number {
    if (!this.currentUser) return 0;
    
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    
    return this.repairRequests.filter(repair => 
      repair.reporterName === this.currentUser!.name &&
      repair.status === 'completed' &&
      repair.completedDate &&
      repair.completedDate >= startOfMonth
    ).length;
  }

  /**
   * Get average rating for user's completed repairs
   */
  getUserAverageRating(): number {
    if (!this.currentUser) return 0;
    
    const ratedRepairs = this.repairRequests.filter(repair =>
      repair.reporterName === this.currentUser!.name &&
      repair.status === 'completed' &&
      repair.rating
    );
    
    if (ratedRepairs.length === 0) return 0;
    
    const totalRating = ratedRepairs.reduce((sum, repair) => sum + (repair.rating || 0), 0);
    return Math.round((totalRating / ratedRepairs.length) * 10) / 10;
  }

  /**
   * Format category count for display
   */
  formatCategoryCount(count: number): string {
    if (count === 0) return 'ไม่มีรายการ';
    if (count === 1) return '1 รายการ';
    return `${count} รายการ`;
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
   * Check if repair is overdue
   */
  isRepairOverdue(repair: RepairRequest): boolean {
    if (!repair.estimatedCompletion || repair.status === 'completed') {
      return false;
    }
    return new Date() > repair.estimatedCompletion;
  }

  /**
   * Get overdue repairs count
   */
  getOverdueRepairsCount(): number {
    return this.repairRequests.filter(repair => this.isRepairOverdue(repair)).length;
  }

  /**
   * Get today's activity count
   */
  getTodayActivityCount(): number {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    return this.recentActivities.filter(activity => 
      activity.timestamp >= today && activity.timestamp < tomorrow
    ).length;
  }

  /**
   * Show tips for new users
   */
  showNewUserTips(): boolean {
    return this.dashboardStats.totalRequests === 0 && !this.isLoading;
  }

  /**
   * Get tips for users
   */
  getUserTips(): string[] {
    const tips = [
      'คลิกหมวดหมู่ที่ต้องการเพื่อแจ้งซ่อมอย่างรวดเร็ว',
      'ใช้หน้าสถานะเพื่อติดตามความคืบหน้าของการซ่อม',
      'ดูประวัติการซ่อมทั้งหมดในหน้าประวัติ',
      'ให้คะแนนและความคิดเห็นหลังการซ่อมเสร็จสิ้น'
    ];
    
    return tips;
  }

  /**
   * Handle emergency situations
   */
  handleEmergency(): void {
    const emergencyOptions = [
      'โทรหาหน่วยงานอาคารสถานที่',
      'แจ้งการซ่อมด่วน',
      'ติดต่อผู้ดูแลระบบ'
    ];
    
    // In real app, this would show a proper modal with options
    alert('กรณีฉุกเฉิน:\n' + emergencyOptions.join('\n'));
  }

  /**
   * Show notification settings (placeholder)
   */
  showNotificationSettings(): void {
    alert('การตั้งค่าการแจ้งเตือนจะพร้อมในเร็วๆ นี้');
  }

  /**
   * Export user data
   */
  exportUserData(): void {
    if (!this.currentUser) return;
    
    const userData = {
      user: this.currentUser,
      repairs: this.getUserRecentRepairs(),
      stats: {
        totalRepairs: this.repairRequests.filter(r => r.reporterName === this.currentUser!.name).length,
        completedRepairs: this.repairRequests.filter(r => 
          r.reporterName === this.currentUser!.name && r.status === 'completed'
        ).length,
        averageRating: this.getUserAverageRating()
      }
    };
    
    const blob = new Blob([JSON.stringify(userData, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `user-data-${this.currentUser.name}-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    window.URL.revokeObjectURL(url);
  }
}