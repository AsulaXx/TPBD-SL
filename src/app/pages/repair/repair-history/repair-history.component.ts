import { Component, OnInit, OnDestroy } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';
import { RepairService, RepairRequest } from '../../../services/repair.service';

// Interfaces
interface FilterOptions {
  searchQuery: string;
  statusFilter: string;
  categoryFilter: string;
  priorityFilter: string;
  dateFrom: string;
  dateTo: string;
}

@Component({
  selector: 'app-repair-history',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './repair-history.component.html',
  styleUrls: ['./repair-history.component.css']
})
export class RepairHistoryComponent implements OnInit, OnDestroy {
  
  filterForm!: FormGroup;
  isLoading = false;
  viewMode: 'card' | 'list' = 'card';
  sortBy: string = 'date-desc';
  selectedQuickFilter: string = '';
  
  // Pagination
  currentPage = 1;
  pageSize = 10;
  
  // Rating modal
  ratingModalOpen = false;
  ratingModalRepair: RepairRequest | null = null;
  selectedRating = 0;
  ratingComment = '';

  // Data
  allRepairs: RepairRequest[] = [];
  filteredRepairs: RepairRequest[] = [];
  paginatedRepairs: RepairRequest[] = [];

  // Subscriptions
  private subscriptions: Subscription[] = [];

  constructor(
    private fb: FormBuilder,
    private repairService: RepairService,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.initializeForm();
    this.setupFormSubscriptions();
    this.subscribeToData();
    this.checkQueryParams();
  }

  ngOnDestroy(): void {
    this.subscriptions.forEach(sub => sub.unsubscribe());
  }

  /**
   * Subscribe to repair service data
   */
  private subscribeToData(): void {
    const repairsSub = this.repairService.repairRequests$.subscribe({
      next: (repairs: RepairRequest[]) => {
        this.allRepairs = repairs;
        this.applyFilters();
      },
      error: (error: any) => {
        console.error('Error loading repairs:', error);
      }
    });
    this.subscriptions.push(repairsSub);
  }

  /**
   * Check for query parameters (from navigation)
   */
  private checkQueryParams(): void {
    this.route.queryParams.subscribe(params => {
      if (params['status']) {
        this.filterForm.patchValue({ statusFilter: params['status'] });
      }
      if (params['priority']) {
        this.filterForm.patchValue({ priorityFilter: params['priority'] });
      }
      if (params['category']) {
        this.filterForm.patchValue({ categoryFilter: params['category'] });
      }
    });
  }

  /**
   * Initialize filter form
   */
  private initializeForm(): void {
    this.filterForm = this.fb.group({
      searchQuery: [''],
      statusFilter: [''],
      categoryFilter: [''],
      priorityFilter: [''],
      dateFrom: [''],
      dateTo: ['']
    });
  }

  /**
   * Setup form subscriptions for real-time filtering
   */
  private setupFormSubscriptions(): void {
    this.filterForm.valueChanges.subscribe(() => {
      this.applyFilters();
    });
  }

  /**
   * Apply filters to repair history
   */
  private applyFilters(): void {
    const filters = this.filterForm.value as FilterOptions;
    
    this.filteredRepairs = this.allRepairs.filter(repair => {
      // Search query filter
      if (filters.searchQuery) {
        const query = filters.searchQuery.toLowerCase();
        const searchFields = [
          repair.ticketNumber,
          repair.title,
          repair.location,
          repair.reporterName,
          repair.description
        ].join(' ').toLowerCase();
        
        if (!searchFields.includes(query)) {
          return false;
        }
      }

      // Status filter
      if (filters.statusFilter && repair.status !== filters.statusFilter) {
        return false;
      }

      // Category filter
      if (filters.categoryFilter && repair.category !== filters.categoryFilter) {
        return false;
      }

      // Priority filter
      if (filters.priorityFilter && repair.priority !== filters.priorityFilter) {
        return false;
      }

      // Date range filter
      if (filters.dateFrom) {
        const fromDate = new Date(filters.dateFrom);
        if (repair.createdDate < fromDate) {
          return false;
        }
      }

      if (filters.dateTo) {
        const toDate = new Date(filters.dateTo);
        toDate.setHours(23, 59, 59, 999); // End of day
        if (repair.createdDate > toDate) {
          return false;
        }
      }

      return true;
    });

    this.applySorting();
    this.currentPage = 1;
    this.updatePagination();
  }

  /**
   * Apply quick date filters
   */
  applyQuickFilter(filterType: string): void {
    this.selectedQuickFilter = filterType;
    const now = new Date();
    let fromDate: Date;

    switch (filterType) {
      case 'today':
        fromDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        this.filterForm.patchValue({
          dateFrom: this.formatDateForInput(fromDate),
          dateTo: this.formatDateForInput(now)
        });
        break;
      
      case 'week':
        fromDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        this.filterForm.patchValue({
          dateFrom: this.formatDateForInput(fromDate),
          dateTo: this.formatDateForInput(now)
        });
        break;
      
      case 'month':
        fromDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        this.filterForm.patchValue({
          dateFrom: this.formatDateForInput(fromDate),
          dateTo: this.formatDateForInput(now)
        });
        break;
      
      case 'year':
        fromDate = new Date(now.getFullYear(), 0, 1);
        this.filterForm.patchValue({
          dateFrom: this.formatDateForInput(fromDate),
          dateTo: this.formatDateForInput(now)
        });
        break;
    }
  }

  /**
   * Clear all filters
   */
  clearFilters(): void {
    this.filterForm.reset();
    this.selectedQuickFilter = '';
    this.applyFilters();
  }

  /**
   * Check if there are active filters
   */
  hasActiveFilters(): boolean {
    const filters = this.filterForm.value as FilterOptions;
    return !!(filters.searchQuery || filters.statusFilter || filters.categoryFilter || 
              filters.priorityFilter || filters.dateFrom || filters.dateTo);
  }

  /**
   * Apply sorting to filtered results
   */
  applySorting(): void {
    this.filteredRepairs.sort((a, b) => {
      switch (this.sortBy) {
        case 'date-desc':
          return b.createdDate.getTime() - a.createdDate.getTime();
        
        case 'date-asc':
          return a.createdDate.getTime() - b.createdDate.getTime();
        
        case 'status':
          const statusOrder: {[key: string]: number} = { 'pending': 1, 'assigned': 2, 'progress': 3, 'completed': 4, 'cancelled': 5 };
          return statusOrder[a.status] - statusOrder[b.status];
        
        case 'priority':
          const priorityOrder: {[key: string]: number} = { 'high': 1, 'medium': 2, 'low': 3 };
          return priorityOrder[a.priority] - priorityOrder[b.priority];
        
        case 'title':
          return a.title.localeCompare(b.title, 'th');
        
        default:
          return 0;
      }
    });

    this.updatePagination();
  }

  /**
   * Set view mode
   */
  setViewMode(mode: 'card' | 'list'): void {
    this.viewMode = mode;
  }

  /**
   * Update pagination
   */
  private updatePagination(): void {
    const startIndex = (this.currentPage - 1) * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    this.paginatedRepairs = this.filteredRepairs.slice(startIndex, endIndex);
  }

  /**
   * Go to specific page
   */
  goToPage(page: number): void {
    this.currentPage = page;
    this.updatePagination();
  }

  /**
   * Handle page size change
   */
  onPageSizeChange(): void {
    this.currentPage = 1;
    this.updatePagination();
  }

  /**
   * Get total pages
   */
  getTotalPages(): number {
    return Math.ceil(this.filteredRepairs.length / this.pageSize);
  }

  /**
   * Get visible page numbers for pagination
   */
  getVisiblePages(): number[] {
    const totalPages = this.getTotalPages();
    const visiblePages: number[] = [];
    const maxVisible = 5;
    
    let start = Math.max(1, this.currentPage - Math.floor(maxVisible / 2));
    let end = Math.min(totalPages, start + maxVisible - 1);
    
    if (end - start < maxVisible - 1) {
      start = Math.max(1, end - maxVisible + 1);
    }
    
    for (let i = start; i <= end; i++) {
      visiblePages.push(i);
    }
    
    return visiblePages;
  }

  /**
   * Get start index for pagination info
   */
  getStartIndex(): number {
    return (this.currentPage - 1) * this.pageSize;
  }

  /**
   * Get end index for pagination info
   */
  getEndIndex(): number {
    return Math.min(this.getStartIndex() + this.pageSize, this.filteredRepairs.length);
  }

  /**
   * Get statistics
   */
  getTotalRepairs(): number {
    return this.allRepairs.length;
  }

  getCompletedRepairs(): number {
    return this.allRepairs.filter(r => r.status === 'completed').length;
  }

  getPendingRepairs(): number {
    return this.allRepairs.filter(r => r.status === 'pending' || r.status === 'assigned').length;
  }

  getAverageRating(): number {
    const ratedRepairs = this.allRepairs.filter(r => r.rating);
    if (ratedRepairs.length === 0) return 0;
    
    const total = ratedRepairs.reduce((sum, r) => sum + (r.rating || 0), 0);
    return Math.round((total / ratedRepairs.length) * 10) / 10;
  }

  /**
   * Get status text in Thai
   */
  getStatusText(status: string): string {
    const statusMap: { [key: string]: string } = {
      'pending': 'รอดำเนินการ',
      'assigned': 'มอบหมายแล้ว',
      'progress': 'กำลังซ่อม',
      'completed': 'เสร็จสิ้น',
      'cancelled': 'ยกเลิก'
    };
    return statusMap[status] || status;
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
   * Get priority text in Thai
   */
  getPriorityText(priority: string): string {
    const priorityMap: { [key: string]: string } = {
      'low': 'ต่ำ',
      'medium': 'ปานกลาง',
      'high': 'สูง'
    };
    return priorityMap[priority] || priority;
  }

  /**
   * Get category text in Thai
   */
  getCategoryText(category: string): string {
    const categoryMap: { [key: string]: string } = {
      'electrical': 'ไฟฟ้า',
      'plumbing': 'ประปา/สุขาภิบาล',
      'construction': 'โครงสร้าง',
      'audiovisual': 'โสตทัศนูปกรณ์'
    };
    return categoryMap[category] || category;
  }

  /**
   * Get progress percentage based on status
   */
  getProgressPercentage(status: string): number {
    const progressMap: { [key: string]: number } = {
      'pending': 25,
      'assigned': 50,
      'progress': 75,
      'completed': 100,
      'cancelled': 0
    };
    return progressMap[status] || 0;
  }

  /**
   * Get time ago text
   */
  getTimeAgo(date: Date): string {
    const now = new Date();
    const diffTime = now.getTime() - date.getTime();
    const diffMinutes = Math.floor(diffTime / (1000 * 60));
    const diffHours = Math.floor(diffTime / (1000 * 60 * 60));
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffMinutes < 60) {
      return `${diffMinutes} นาทีที่แล้ว`;
    } else if (diffHours < 24) {
      return `${diffHours} ชั่วโมงที่แล้ว`;
    } else if (diffDays < 30) {
      return `${diffDays} วันที่แล้ว`;
    } else {
      return date.toLocaleDateString('th-TH');
    }
  }

  /**
   * Format date for input field
   */
  private formatDateForInput(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  /**
   * View repair details
   */
  viewRepairDetails(repair: RepairRequest): void {
    console.log('Viewing repair details:', repair.ticketNumber);
    // Navigate to repair details page
    window.location.href = `/repair-status?ticket=${repair.ticketNumber}`;
  }

  /**
   * Download repair report
   */
  downloadReport(repair: RepairRequest): void {
    console.log('Downloading report for:', repair.ticketNumber);
    
    const reportData = {
      ticketNumber: repair.ticketNumber,
      title: repair.title,
      location: repair.location,
      status: this.getStatusText(repair.status),
      priority: this.getPriorityText(repair.priority),
      category: this.getCategoryText(repair.category),
      reporter: repair.reporterName,
      assignedTo: repair.assignedTo || 'ยังไม่ได้มอบหมาย',
      createdDate: repair.createdDate.toLocaleDateString('th-TH'),
      completedDate: repair.completedDate?.toLocaleDateString('th-TH') || 'ยังไม่เสร็จ',
      rating: repair.rating || 'ยังไม่ได้ให้คะแนน',
      totalCost: repair.totalCost || 'ไม่ระบุ',
      description: repair.description
    };

    // Create and download file
    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `repair-report-${repair.ticketNumber}.json`;
    a.click();
    window.URL.revokeObjectURL(url);
  }

  /**
   * Share repair information
   */
  shareRepair(repair: RepairRequest): void {
    const shareText = `สถานะการซ่อม ${repair.ticketNumber}: ${repair.title} - ${this.getStatusText(repair.status)}`;
    
    if (navigator.share) {
      navigator.share({
        title: 'สถานะการซ่อม',
        text: shareText,
        url: window.location.href
      });
    } else {
      // Fallback for browsers that don't support Web Share API
      if (navigator.clipboard) {
        navigator.clipboard.writeText(shareText);
        alert('คัดลอกข้อมูลเรียบร้อยแล้ว');
      }
    }
  }

  /**
   * Open rating modal
   */
  rateRepair(repair: RepairRequest): void {
    if (repair.status !== 'completed') {
      alert('สามารถให้คะแนนได้เฉพาะงานที่เสร็จสิ้นแล้วเท่านั้น');
      return;
    }

    this.ratingModalRepair = repair;
    this.selectedRating = repair.rating || 0;
    this.ratingComment = repair.ratingComment || '';
    this.ratingModalOpen = true;
  }

  /**
   * Close rating modal
   */
  closeRatingModal(): void {
    this.ratingModalOpen = false;
    this.ratingModalRepair = null;
    this.selectedRating = 0;
    this.ratingComment = '';
  }

  /**
   * Set rating value
   */
  setRating(rating: number): void {
    this.selectedRating = rating;
  }

  /**
   * Get rating description
   */
  getRatingDescription(rating: number): string {
    const descriptions = [
      '',
      'ไม่พอใจมาก',
      'ไม่พอใจ',
      'ปานกลาง',
      'พอใจ',
      'พอใจมาก'
    ];
    return descriptions[rating] || '';
  }

  /**
   * Submit rating
   */
  submitRating(): void {
    if (!this.ratingModalRepair || this.selectedRating === 0) {
      alert('กรุณาให้คะแนน');
      return;
    }

    this.repairService.rateRepairRequest(
      this.ratingModalRepair.id,
      this.selectedRating,
      this.ratingComment
    ).subscribe({
      next: (updatedRepair: RepairRequest) => {
        alert('ขอบคุณสำหรับการให้คะแนน!');
        this.closeRatingModal();
        
        // Update the repair in the list
        const index = this.allRepairs.findIndex(r => r.id === updatedRepair.id);
        if (index !== -1) {
          this.allRepairs[index] = updatedRepair;
          this.applyFilters(); // Refresh display
        }
      },
      error: (error: any) => {
        alert('เกิดข้อผิดพลาดในการบันทึกคะแนน');
        console.error('Error submitting rating:', error);
      }
    });
  }

  /**
   * Export history data
   */
  exportHistory(): void {
    console.log('Exporting history data...');
    
    const exportData = this.filteredRepairs.map(repair => ({
      เลขที่คำขอ: repair.ticketNumber,
      หัวข้อ: repair.title,
      สถานที่: repair.location,
      หมวดหมู่: this.getCategoryText(repair.category),
      ความเร่งด่วน: this.getPriorityText(repair.priority),
      สถานะ: this.getStatusText(repair.status),
      ผู้แจ้ง: repair.reporterName,
      ผู้รับผิดชอบ: repair.assignedTo || 'ยังไม่ได้มอบหมาย',
      วันที่แจ้ง: repair.createdDate.toLocaleDateString('th-TH'),
      วันที่เสร็จ: repair.completedDate?.toLocaleDateString('th-TH') || 'ยังไม่เสร็จ',
      คะแนน: repair.rating || 'ยังไม่ได้ให้คะแนน',
      ค่าใช้จ่าย: repair.totalCost || 'ไม่ระบุ'
    }));

    // Convert to CSV format
    const csvHeaders = Object.keys(exportData[0]).join(',');
    const csvRows = exportData.map(row => Object.values(row).join(','));
    const csvContent = [csvHeaders, ...csvRows].join('\n');

    // Download CSV file
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `repair-history-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);

    alert('ส่งออกข้อมูลเรียบร้อยแล้ว');
  }

  /**
   * Create new repair request
   */
  createNewRepair(): void {
    window.location.href = '/repair-form';
  }

  /**
   * Go back to previous page
   */
  goBack(): void {
    window.history.back();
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
   * Get filtered count by status
   */
  getFilteredCountByStatus(status: string): number {
    return this.filteredRepairs.filter(r => r.status === status).length;
  }

  /**
   * Get filtered count by category
   */
  getFilteredCountByCategory(category: string): number {
    return this.filteredRepairs.filter(r => r.category === category).length;
  }

  /**
   * Get filtered count by priority
   */
  getFilteredCountByPriority(priority: string): number {
    return this.filteredRepairs.filter(r => r.priority === priority).length;
  }

  /**
   * Get repairs by date range
   */
  getRepairsByDateRange(days: number): RepairRequest[] {
    const now = new Date();
    const startDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
    
    return this.allRepairs.filter(repair => repair.createdDate >= startDate);
  }

  /**
   * Get completion rate for filtered repairs
   */
  getFilteredCompletionRate(): number {
    const total = this.filteredRepairs.length;
    const completed = this.filteredRepairs.filter(r => r.status === 'completed').length;
    return total > 0 ? Math.round((completed / total) * 100) : 0;
  }

  /**
   * Get average resolution time for completed repairs
   */
  getAverageResolutionTime(): string {
    const completedRepairs = this.filteredRepairs.filter(r => 
      r.status === 'completed' && r.completedDate
    );
    
    if (completedRepairs.length === 0) return 'ไม่มีข้อมูล';

    const totalTime = completedRepairs.reduce((sum, repair) => {
      if (repair.completedDate) {
        return sum + (repair.completedDate.getTime() - repair.createdDate.getTime());
      }
      return sum;
    }, 0);

    const avgTime = totalTime / completedRepairs.length;
    const avgDays = Math.floor(avgTime / (1000 * 60 * 60 * 24));
    const avgHours = Math.floor((avgTime % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

    if (avgDays > 0) {
      return `${avgDays} วัน ${avgHours} ชั่วโมง`;
    } else {
      return `${avgHours} ชั่วโมง`;
    }
  }

  /**
   * Print all visible repairs
   */
  printRepairs(): void {
    const printContent = this.paginatedRepairs.map(repair => `
      <div style="border: 1px solid #ccc; padding: 10px; margin: 10px 0;">
        <h3>${repair.ticketNumber} - ${repair.title}</h3>
        <p><strong>สถานที่:</strong> ${repair.location}</p>
        <p><strong>สถานะ:</strong> ${this.getStatusText(repair.status)}</p>
        <p><strong>ผู้แจ้ง:</strong> ${repair.reporterName}</p>
        <p><strong>วันที่แจ้ง:</strong> ${repair.createdDate.toLocaleDateString('th-TH')}</p>
        <p><strong>รายละเอียด:</strong> ${repair.description}</p>
      </div>
    `).join('');

    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>ประวัติการซ่อม</title>
            <style>
              body { font-family: Arial, sans-serif; padding: 20px; }
              h1 { text-align: center; margin-bottom: 30px; }
            </style>
          </head>
          <body>
            <h1>ประวัติการซ่อม</h1>
            ${printContent}
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.print();
    }
  }

  /**
   * Get repairs created this month
   */
  getMonthlyRepairs(): RepairRequest[] {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    
    return this.allRepairs.filter(repair => repair.createdDate >= startOfMonth);
  }

  /**
   * Get most common category
   */
  getMostCommonCategory(): string {
    const categoryCount: { [key: string]: number } = {};
    
    this.allRepairs.forEach(repair => {
      categoryCount[repair.category] = (categoryCount[repair.category] || 0) + 1;
    });

    let maxCount = 0;
    let mostCommon = '';
    
    Object.entries(categoryCount).forEach(([category, count]) => {
      if (count > maxCount) {
        maxCount = count;
        mostCommon = category;
      }
    });

    return this.getCategoryText(mostCommon);
  }

  /**
   * Get repairs requiring rating
   */
  getRepairsNeedingRating(): RepairRequest[] {
    return this.allRepairs.filter(repair => 
      repair.status === 'completed' && !repair.rating
    );
  }

  /**
   * TrackBy functions for ngFor performance
   */
  trackByRepairId(index: number, repair: RepairRequest): string {
    return repair.id;
  }

  trackByIndex(index: number): number {
    return index;
  }

  /**
   * Handle bulk actions (for future implementation)
   */
  selectAllRepairs(): void {
    // Placeholder for selecting all visible repairs
    console.log('Select all repairs functionality');
  }

  bulkExport(): void {
    // Placeholder for bulk export
    this.exportHistory();
  }

  /**
   * Get quick stats for dashboard widget
   */
  getQuickStats(): { 
    thisWeek: number; 
    thisMonth: number; 
    needsRating: number; 
    overdue: number 
  } {
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    return {
      thisWeek: this.allRepairs.filter(r => r.createdDate >= weekAgo).length,
      thisMonth: this.allRepairs.filter(r => r.createdDate >= monthAgo).length,
      needsRating: this.getRepairsNeedingRating().length,
      overdue: this.allRepairs.filter(r => this.isOverdue(r)).length
    };
  }

  /**
   * Search within current results
   */
  searchInResults(query: string): void {
    this.filterForm.patchValue({ searchQuery: query });
  }

  /**
   * Apply preset filter combinations
   */
  applyPresetFilter(preset: string): void {
    switch (preset) {
      case 'urgent':
        this.filterForm.patchValue({
          priorityFilter: 'high',
          statusFilter: 'pending'
        });
        break;
      case 'completed-today':
        const today = new Date();
        this.filterForm.patchValue({
          statusFilter: 'completed',
          dateFrom: this.formatDateForInput(today),
          dateTo: this.formatDateForInput(today)
        });
        break;
      case 'needs-rating':
        this.filterForm.patchValue({
          statusFilter: 'completed'
        });
        // Additional filter for no rating would need custom logic
        break;
      default:
        this.clearFilters();
    }
  }

  /**
   * Get filter summary text
   */
  getFilterSummary(): string {
    const filters = this.filterForm.value as FilterOptions;
    const parts: string[] = [];

    if (filters.statusFilter) {
      parts.push(`สถานะ: ${this.getStatusText(filters.statusFilter)}`);
    }
    if (filters.categoryFilter) {
      parts.push(`หมวดหมู่: ${this.getCategoryText(filters.categoryFilter)}`);
    }
    if (filters.priorityFilter) {
      parts.push(`ความสำคัญ: ${this.getPriorityText(filters.priorityFilter)}`);
    }
    if (filters.searchQuery) {
      parts.push(`ค้นหา: "${filters.searchQuery}"`);
    }

    return parts.length > 0 ? `กรองด้วย: ${parts.join(', ')}` : 'แสดงทั้งหมด';
  }
}