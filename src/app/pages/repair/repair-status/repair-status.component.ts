import { Component, OnInit, OnDestroy } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Subscription } from 'rxjs';
import { RepairService, RepairRequest, RepairImage, TimelineEvent } from '../../../services/repair.service';


// Interfaces
interface TimelineStep {
  id: string;
  type: 'created' | 'assigned' | 'started' | 'progress' | 'completed' | 'cancelled';
  title: string;
  date?: Date;
  note?: string;
  completed: boolean;
  current: boolean;
}

interface SearchFormData {
  searchType: 'ticket' | 'phone';
  searchQuery: string;
}

@Component({
  selector: 'app-repair-status',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './repair-status.component.html',
  styleUrls: ['./repair-status.component.css']
})
export class RepairStatusComponent implements OnInit, OnDestroy {
  
  searchForm!: FormGroup;
  isSearching = false;
  hasSearched = false;
  searchResults: RepairRequest[] = [];
  selectedRepair: RepairRequest | null = null;
  allRepairs: RepairRequest[] = [];

  // Rating modal
  ratingModalOpen = false;
  selectedRating = 0;
  ratingComment = '';

  // Subscriptions
  private subscriptions: Subscription[] = [];

  constructor(
    private fb: FormBuilder,
    private repairService: RepairService,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.initializeForm();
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
        // Update search results if we have searched
        if (this.hasSearched) {
          this.refreshCurrentSearch();
        }
      },
      error: (error: any) => {
        console.error('Error loading repairs:', error);
      }
    });
    this.subscriptions.push(repairsSub);
  }

  /**
   * Check for query parameters (direct ticket access)
   */
  private checkQueryParams(): void {
    this.route.queryParams.subscribe(params => {
      const ticketParam = params['ticket'];
      if (ticketParam) {
        // Auto-search for ticket
        this.searchForm.patchValue({
          searchType: 'ticket',
          searchQuery: ticketParam
        });
        this.onSearch();
      }
    });
  }

  /**
   * Initialize search form
   */
  private initializeForm(): void {
    this.searchForm = this.fb.group({
      searchType: ['ticket', Validators.required],
      searchQuery: ['', [Validators.required, Validators.minLength(3)]]
    });

    // Update validation when search type changes
    this.searchForm.get('searchType')?.valueChanges.subscribe(() => {
      this.updateSearchValidation();
    });
  }

  /**
   * Update validation based on search type
   */
  private updateSearchValidation(): void {
    const searchType = this.searchForm.get('searchType')?.value;
    const searchQueryControl = this.searchForm.get('searchQuery');

    if (searchType === 'ticket') {
      searchQueryControl?.setValidators([
        Validators.required,
        Validators.pattern(/^R\d{4}-\d{6}$/)
      ]);
    } else if (searchType === 'phone') {
      searchQueryControl?.setValidators([
        Validators.required,
        Validators.pattern(/^[0-9-]{10,12}$/)
      ]);
    }

    searchQueryControl?.updateValueAndValidity();
  }

  /**
   * Get placeholder text based on search type
   */
  getPlaceholder(): string {
    const searchType = this.searchForm.get('searchType')?.value;
    return searchType === 'ticket' 
      ? 'เช่น R2024-001234' 
      : 'เช่น 081-234-5678';
  }

  /**
   * Check if form field has error
   */
  hasError(fieldName: string): boolean {
    const field = this.searchForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  /**
   * Get error message for field
   */
  getErrorMessage(fieldName: string): string {
    const field = this.searchForm.get(fieldName);
    if (!field || !field.errors) return '';

    const searchType = this.searchForm.get('searchType')?.value;
    
    if (field.errors['required']) return 'กรุณากรอกข้อมูล';
    if (field.errors['minlength']) return 'ข้อมูลสั้นเกินไป';
    if (field.errors['pattern']) {
      if (searchType === 'ticket') {
        return 'รูปแบบเลขที่คำขอไม่ถูกต้อง (R####-######)';
      } else {
        return 'รูปแบบเบอร์โทรศัพท์ไม่ถูกต้อง';
      }
    }
    
    return 'ข้อมูลไม่ถูกต้อง';
  }

  /**
   * Handle search form submission
   */
  onSearch(): void {
    if (this.searchForm.invalid) {
      this.markFormAsTouched();
      return;
    }

    this.isSearching = true;
    const formData = this.searchForm.value as SearchFormData;

    // Simulate API delay for better UX
    setTimeout(() => {
      this.performSearch(formData);
      this.isSearching = false;
      this.hasSearched = true;
    }, 800);
  }

  /**
   * Perform search based on criteria
   */
  private performSearch(searchData: SearchFormData): void {
    const { searchType, searchQuery } = searchData;
    
    if (searchType === 'ticket') {
      const repair = this.repairService.getRepairRequestByTicketNumber(searchQuery);
      this.searchResults = repair ? [repair] : [];
    } else {
      this.searchResults = this.repairService.getRepairRequestsByPhone(searchQuery);
    }

    console.log('Search performed:', searchData);
    console.log('Results found:', this.searchResults.length);
  }

  /**
   * Refresh current search results
   */
  private refreshCurrentSearch(): void {
    if (this.hasSearched && this.searchForm.valid) {
      const formData = this.searchForm.value as SearchFormData;
      this.performSearch(formData);
    }
  }

  /**
   * Mark form as touched to show validation errors
   */
  private markFormAsTouched(): void {
    Object.keys(this.searchForm.controls).forEach(key => {
      this.searchForm.get(key)?.markAsTouched();
    });
  }

  /**
   * Refresh search results
   */
  refreshResults(): void {
    if (this.hasSearched) {
      console.log('Refreshing results...');
      this.onSearch();
    }
  }

  /**
   * Clear search and reset form
   */
  clearSearch(): void {
    this.searchForm.reset({ searchType: 'ticket' });
    this.searchResults = [];
    this.hasSearched = false;
    this.selectedRepair = null;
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
   * Convert timeline events to display format
   */
  getTimelineSteps(repair: RepairRequest): TimelineStep[] {
    const steps: TimelineStep[] = [
      {
        id: '1',
        type: 'created',
        title: 'รับแจ้งซ่อม',
        completed: true,
        current: false
      },
      {
        id: '2',
        type: 'assigned',
        title: 'มอบหมายงาน',
        completed: repair.status !== 'pending',
        current: repair.status === 'assigned'
      },
      {
        id: '3',
        type: 'progress',
        title: 'กำลังดำเนินการ',
        completed: repair.status === 'progress' || repair.status === 'completed',
        current: repair.status === 'progress'
      },
      {
        id: '4',
        type: 'completed',
        title: 'เสร็จสิ้น',
        completed: repair.status === 'completed',
        current: false
      }
    ];

    // Add actual timeline data
    steps.forEach(step => {
      const timelineEvent = repair.timeline.find((event: TimelineEvent) => event.type === step.type);
      if (timelineEvent) {
        step.date = timelineEvent.date;
        step.note = timelineEvent.note;
      }
    });

    return steps;
  }

  /**
   * Track timeline events by id
   */
  trackByTimelineId(index: number, step: TimelineStep): string {
    return step.id;
  }

  /**
   * Get timeline icon based on step type and completion
   */
  getTimelineIcon(type: string, completed: boolean): string {
    if (!completed) {
      return 'fas fa-circle';
    }

    const iconMap: { [key: string]: string } = {
      'created': 'fas fa-check',
      'assigned': 'fas fa-user-check',
      'started': 'fas fa-cog',
      'completed': 'fas fa-check-circle',
      'cancelled': 'fas fa-times'
    };
    return iconMap[type] || 'fas fa-check';
  }

  /**
   * View repair details in modal
   */
  viewRepairDetails(repair: RepairRequest): void {
    this.selectedRepair = repair;
    console.log('Viewing repair details:', repair.ticketNumber);
  }

  /**
   * Close detail modal
   */
  closeModal(): void {
    this.selectedRepair = null;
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
      updatedDate: repair.updatedDate.toLocaleDateString('th-TH'),
      completedDate: repair.completedDate?.toLocaleDateString('th-TH') || 'ยังไม่เสร็จ',
      description: repair.description,
      rating: repair.rating || 'ยังไม่ได้ให้คะแนน',
      totalCost: repair.totalCost || 'ไม่ระบุ'
    };

    // Create and download file
    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `repair-report-${repair.ticketNumber}.json`;
    a.click();
    window.URL.revokeObjectURL(url);

    alert(`ดาวน์โหลดรายงาน ${repair.ticketNumber} เรียบร้อยแล้ว`);
  }

  /**
   * View image in larger size
   */
  viewImage(image: RepairImage): void {
    console.log('Viewing image:', image.name);
    // In real app, this could open image in lightbox
    window.open(image.url, '_blank');
  }

  /**
   * Rate repair (open modal)
   */
  rateRepair(repair: RepairRequest): void {
    if (repair.status !== 'completed') {
      alert('สามารถให้คะแนนได้เฉพาะงานที่เสร็จสิ้นแล้วเท่านั้น');
      return;
    }

    this.selectedRepair = repair;
    this.selectedRating = repair.rating || 0;
    this.ratingComment = repair.ratingComment || '';
    this.ratingModalOpen = true;
  }

  /**
   * Close rating modal
   */
  closeRatingModal(): void {
    this.ratingModalOpen = false;
    this.selectedRepair = null;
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
    if (!this.selectedRepair || this.selectedRating === 0) {
      alert('กรุณาให้คะแนน');
      return;
    }

    this.repairService.rateRepairRequest(
      this.selectedRepair.id,
      this.selectedRating,
      this.ratingComment
    ).subscribe({
      next: (updatedRepair: RepairRequest) => {
        alert('ขอบคุณสำหรับการให้คะแนน!');
        this.closeRatingModal();
        
        // Update the repair in search results
        const index = this.searchResults.findIndex(r => r.id === updatedRepair.id);
        if (index !== -1) {
          this.searchResults[index] = updatedRepair;
        }
      },
      error: (error: any) => {
        alert('เกิดข้อผิดพลาดในการบันทึกคะแนน');
        console.error('Error submitting rating:', error);
      }
    });
  }

  /**
   * Contact support
   */
  contactSupport(): void {
    const phone = '02-123-4567';
    if (confirm(`ต้องการโทรหาเจ้าหน้าที่ ${phone} หรือไม่?`)) {
      window.location.href = `tel:${phone}`;
    }
  }

  /**
   * Navigate to new repair request
   */
  newRepairRequest(): void {
    window.location.href = '/repair-form';
  }

  /**
   * Go back to previous page
   */
  goBack(): void {
    window.history.back();
  }

  /**
   * TrackBy functions for ngFor performance
   */
  trackByRepairId(index: number, repair: RepairRequest): string {
    return repair.id;
  }

  trackByImageId(index: number, image: RepairImage): string {
    return image.id;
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
   * Get estimated completion text
   */
  getEstimatedCompletionText(repair: RepairRequest): string {
    if (!repair.estimatedCompletion) return 'ไม่ระบุ';
    
    const now = new Date();
    const estimated = repair.estimatedCompletion;
    const diffTime = estimated.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return `เกินกำหนด ${Math.abs(diffDays)} วัน`;
    } else if (diffDays === 0) {
      return 'วันนี้';
    } else if (diffDays === 1) {
      return 'พรุ่งนี้';
    } else {
      return `อีก ${diffDays} วัน`;
    }
  }

  /**
   * Format date for display
   */
  formatDate(date: Date): string {
    return date.toLocaleDateString('th-TH', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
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
    } else {
      return `${diffDays} วันที่แล้ว`;
    }
  }

  /**
   * Share repair status / Rate repair
   */
  shareRepairStatus(repair: RepairRequest): void {
    if (repair.status === 'completed') {
      this.rateRepair(repair);
    } else {
      const shareText = `สถานะการซ่อม ${repair.ticketNumber}: ${repair.title} - สถานะ: ${this.getStatusText(repair.status)}`;

      if (navigator.share) {
        navigator.share({
          title: `สถานะการซ่อม - ${repair.ticketNumber}`,
          text: shareText,
          url: window.location.href
        });
      } else {
        // Fallback for browsers that don't support Web Share API
        if (navigator.clipboard) {
          navigator.clipboard.writeText(shareText);
          alert('คัดลอกข้อมูลสถานะเรียบร้อยแล้ว');
        }
      }
    }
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
   * Print repair details
   */
  printRepairDetails(repair: RepairRequest): void {
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(`
        <html>
          <head>
            <title>รายละเอียดการซ่อม - ${repair.ticketNumber}</title>
            <style>
              body { font-family: Arial, sans-serif; padding: 20px; }
              .header { border-bottom: 2px solid #ccc; padding-bottom: 10px; margin-bottom: 20px; }
              .section { margin-bottom: 20px; }
              .label { font-weight: bold; }
            </style>
          </head>
          <body>
            <div class="header">
              <h1>รายละเอียดการซ่อม</h1>
              <p>เลขที่: ${repair.ticketNumber}</p>
            </div>
            <div class="section">
              <p><span class="label">หัวข้อ:</span> ${repair.title}</p>
              <p><span class="label">สถานที่:</span> ${repair.location}</p>
              <p><span class="label">สถานะ:</span> ${this.getStatusText(repair.status)}</p>
              <p><span class="label">ผู้แจ้ง:</span> ${repair.reporterName}</p>
              <p><span class="label">วันที่แจ้ง:</span> ${this.formatDate(repair.createdDate)}</p>
              ${repair.assignedTo ? `<p><span class="label">ผู้รับผิดชอบ:</span> ${repair.assignedTo}</p>` : ''}
              ${repair.completedDate ? `<p><span class="label">วันที่เสร็จ:</span> ${this.formatDate(repair.completedDate)}</p>` : ''}
            </div>
            <div class="section">
              <p><span class="label">รายละเอียดปัญหา:</span></p>
              <p>${repair.description}</p>
            </div>
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.print();
    }
  }

  /**
   * Get next step in timeline
   */
  getNextStep(repair: RepairRequest): string {
    switch (repair.status) {
      case 'pending':
        return 'รอการมอบหมายงาน';
      case 'assigned':
        return 'รอเริ่มดำเนินการ';
      case 'progress':
        return 'กำลังดำเนินการซ่อม';
      case 'completed':
        return 'งานเสร็จสิ้นแล้ว';
      case 'cancelled':
        return 'งานถูกยกเลิก';
      default:
        return 'ไม่ทราบสถานะ';
    }
  }

  /**
   * Can user rate this repair
   */
  canRateRepair(repair: RepairRequest): boolean {
    return repair.status === 'completed' && !repair.rating;
  }

  /**
   * Get repair progress text
   */
  getProgressText(repair: RepairRequest): string {
    const progress = this.getProgressPercentage(repair.status);
    return `${progress}% เสร็จสิ้น`;
  }

  /**
   * Get estimated time remaining
   */
  getTimeRemaining(repair: RepairRequest): string {
    if (!repair.estimatedCompletion || repair.status === 'completed') {
      return '';
    }

    const now = new Date();
    const estimated = repair.estimatedCompletion;
    const diffTime = estimated.getTime() - now.getTime();
    const diffHours = Math.ceil(diffTime / (1000 * 60 * 60));

    if (diffHours < 0) {
      return `เกินเวลา ${Math.abs(diffHours)} ชั่วโมง`;
    } else if (diffHours < 24) {
      return `เหลือ ${diffHours} ชั่วโมง`;
    } else {
      const diffDays = Math.ceil(diffHours / 24);
      return `เหลือ ${diffDays} วัน`;
    }
  }

  /**
   * Show search tips
   */
  showSearchTips(): void {
    alert('เคล็ดลับการค้นหา:\n' +
          '- เลขที่คำขอ: R2024-xxxxxx\n' +
          '- เบอร์โทรศัพท์: 081-234-5678\n' +
          '- ใช้เครื่องหมาย - ในเบอร์โทรได้');
  }

  /**
   * Get repair statistics for display
   */
  getRepairStats(): { total: number; completed: number; pending: number } {
    return {
      total: this.allRepairs.length,
      completed: this.allRepairs.filter(r => r.status === 'completed').length,
      pending: this.allRepairs.filter(r => r.status === 'pending' || r.status === 'assigned').length
    };
  }

  /**
   * Navigate to repair history
   */
  viewAllRepairs(): void {
    window.location.href = '/repair-history';
  }

  /**
   * Get recent repairs (last 5)
   */
  getRecentRepairs(): RepairRequest[] {
    return this.allRepairs
      .sort((a, b) => b.createdDate.getTime() - a.createdDate.getTime())
      .slice(0, 5);
  }

  /**
   * Check if has any search results
   */
  get hasResults(): boolean {
    return this.searchResults.length > 0;
  }

  /**
   * Check if search found no results
   */
  get noResults(): boolean {
    return this.hasSearched && this.searchResults.length === 0;
  }

  /**
   * Get search result summary text
   */
  getResultSummary(): string {
    if (!this.hasSearched) return '';
    
    const count = this.searchResults.length;
    const searchType = this.searchForm.get('searchType')?.value;
    
    if (count === 0) {
      return searchType === 'ticket' ? 
        'ไม่พบรายการซ่อมที่มีเลขที่ตรงกัน' : 
        'ไม่พบรายการซ่อมที่มีเบอร์โทรศัพท์ตรงกัน';
    } else if (count === 1) {
      return 'พบรายการซ่อม 1 รายการ';
    } else {
      return `พบรายการซ่อม ${count} รายการ`;
    }
  }

  /**
   * Auto-format phone input
   */
  onPhoneInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    let value = input.value.replace(/\D/g, '');
    
    // Format phone number with dashes
    if (value.length > 3 && value.length <= 6) {
      value = value.slice(0, 3) + '-' + value.slice(3);
    } else if (value.length > 6) {
      value = value.slice(0, 3) + '-' + value.slice(3, 6) + '-' + value.slice(6, 10);
    }
    
    input.value = value;
    this.searchForm.get('searchQuery')?.setValue(value, { emitEvent: false });
  }

  /**
   * Handle search by voice (placeholder)
   */
  searchByVoice(): void {
    alert('ฟีเจอร์ค้นหาด้วยเสียงจะพร้อมในเร็วๆ นี้');
  }

  /**
   * Handle search suggestions
   */
  getSearchSuggestions(): string[] {
    const searchType = this.searchForm.get('searchType')?.value;
    const query = this.searchForm.get('searchQuery')?.value || '';
    
    if (!query || query.length < 2) return [];
    
    if (searchType === 'ticket') {
      // Suggest ticket numbers
      return this.allRepairs
        .filter(r => r.ticketNumber.toLowerCase().includes(query.toLowerCase()))
        .map(r => r.ticketNumber)
        .slice(0, 5);
    } else {
      // Suggest phone numbers
      const cleanQuery = query.replace(/\D/g, '');
      return this.allRepairs
        .filter(r => r.reporterPhone.replace(/\D/g, '').includes(cleanQuery))
        .map(r => r.reporterPhone)
        .filter((phone, index, arr) => arr.indexOf(phone) === index) // Remove duplicates
        .slice(0, 5);
    }
  }

  /**
   * Apply suggestion to search
   */
  applySuggestion(suggestion: string): void {
    this.searchForm.patchValue({ searchQuery: suggestion });
    this.onSearch();
  }
}