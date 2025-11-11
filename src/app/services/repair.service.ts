import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of } from 'rxjs';

// ===== INTERFACES =====
export interface User {
  id: string;
  name: string;
  role: string;
  email: string;
  phone?: string;
  department?: string;
  permissions?: string[];
}

export interface RepairRequest {
  id: string;
  ticketNumber: string;
  title: string;
  description: string;
  location: string;
  category: string;
  priority: 'low' | 'medium' | 'high';
  status: 'pending' | 'assigned' | 'progress' | 'completed' | 'cancelled';
  reporterName: string;
  reporterPhone: string;
  assignedTo?: string;
  createdDate: Date;
  updatedDate: Date;
  completedDate?: Date;
  estimatedCompletion?: Date;
  rating?: number;
  ratingComment?: string;
  totalCost?: number;
  timeline: TimelineEvent[];
  images?: RepairImage[];
}

export interface TimelineEvent {
  id: string;
  type: 'created' | 'assigned' | 'started' | 'progress' | 'completed' | 'cancelled';
  title?: string;  // เพิ่ม property นี้
  date: Date;
  note?: string;
  userId?: string;
}

export interface RepairImage {
  id: string;
  name: string;
  url: string;
  uploadDate: Date;
}

export interface Activity {
  id: string;
  type: string;  // เพิ่ม property นี้
  description: string;
  timestamp: Date;
  status: string;
  repairId?: string;
}

export interface DashboardStats {
  totalRequests: number;
  completedRequests: number;
  pendingRequests: number;
  progressRequests: number;
  urgentRequests: number;
  averagePerDay: number;
  averageTime: number;
  completionRate: number;
  onTimeRate: number;
  satisfactionScore: number;
}

export interface Technician {
  id: string;
  name: string;
  email: string;
  phone?: string;
  specialties: string[];
  specialty?: string;  // เพิ่ม property นี้ (single specialty)
  status: 'available' | 'busy' | 'offline';
  currentWorkload: number;
  maxWorkload: number;
  avatar?: string;  // เพิ่ม property นี้
  monthlyCompleted?: number;  // เพิ่ม property นี้
  averageRating?: number;  // เพิ่ม property นี้
  currentTasks?: Task[];  // เพิ่ม property นี้
}

export interface Task {
  id: string;
  title: string;
  description: string;
  assignedTo: string;
  status: string;
  location?: string;  // เพิ่ม property นี้
  dueDate?: Date;
}

export interface RepairFormData {
  reporterName: string;
  reporterPhone: string;
  position: string;
  otherPosition?: string;
  department: string;
  repairCategory: string;
  repairSubCategory: string;
  otherSubCategory?: string;
  location: string;
  assetCode?: string;
  description: string;
  images?: File[];
}

// ===== SERVICE =====
@Injectable({
  providedIn: 'root'
})
export class RepairService {
  private currentUser: User | null = null;
  
  // BehaviorSubjects for reactive data
  private repairRequestsSubject = new BehaviorSubject<RepairRequest[]>([]);
  private techniciansSubject = new BehaviorSubject<Technician[]>([]);
  private activitiesSubject = new BehaviorSubject<Activity[]>([]);
  private dashboardStatsSubject = new BehaviorSubject<DashboardStats>({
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
  });

  // Public observables
  public repairRequests$ = this.repairRequestsSubject.asObservable();
  public technicians$ = this.techniciansSubject.asObservable();
  public activities$ = this.activitiesSubject.asObservable();
  public dashboardStats$ = this.dashboardStatsSubject.asObservable();

  constructor() {
    this.initializeMockData();
  }

  private initializeMockData(): void {
    // Initialize with sample data
    const sampleRequests: RepairRequest[] = [
      {
        id: 'repair-1',
        ticketNumber: 'R2024-000001',
        title: 'ไฟฟ้า - ห้องเรียน 101',
        description: 'หลอดไฟเสีย ไม่สว่าง',
        location: 'ห้องเรียน 101 อาคาร A',
        category: 'electrical',
        priority: 'medium',
        status: 'pending',
        reporterName: 'ครูสมชาย',
        reporterPhone: '081-234-5678',
        createdDate: new Date(),
        updatedDate: new Date(),
        timeline: [{
          id: 'timeline-1',
          type: 'created',
          title: 'รับแจ้งซ่อม',  // เพิ่ม property
          date: new Date(),
          note: 'แจ้งซ่อมเข้าระบบ'
        }]
      }
    ];

    const sampleTechnicians: Technician[] = [
      {
        id: 'tech-1',
        name: 'ช่างสมศักดิ์',
        email: 'somsak@tpbd.ac.th',
        phone: '081-111-2222',
        specialties: ['electrical', 'plumbing'],
        specialty: 'ไฟฟ้า',  // เพิ่ม property
        status: 'available',
        currentWorkload: 2,
        maxWorkload: 5,
        avatar: '/assets/images/avatar-placeholder.png',  // เพิ่ม property
        monthlyCompleted: 12,  // เพิ่ม property
        averageRating: 4.5,  // เพิ่ม property
        currentTasks: [  // เพิ่ม property
          {
            id: 'task-1',
            title: 'ซ่อมไฟฟ้า ห้อง 101',
            description: 'หลอดไฟเสีย',
            assignedTo: 'tech-1',
            status: 'progress',
            location: 'ห้องเรียน 101'  // เพิ่ม property
          }
        ]
      }
    ];

    const sampleActivities: Activity[] = [
      {
        id: 'activity-1',
        type: 'request_created',  // เพิ่ม property
        description: 'แจ้งซ่อมใหม่: ไฟฟ้า - ห้องเรียน 101',
        timestamp: new Date(),
        status: 'created',
        repairId: 'repair-1'
      }
    ];

    this.repairRequestsSubject.next(sampleRequests);
    this.techniciansSubject.next(sampleTechnicians);
    this.activitiesSubject.next(sampleActivities);
    this.updateDashboardStats();
  }

  // ===== USER MANAGEMENT =====
  setCurrentUser(user: User | null): void {
    this.currentUser = user;
  }

  getCurrentUser(): User | null {
    return this.currentUser;
  }

  // ===== REPAIR REQUESTS =====
  createRepairRequest(formData: RepairFormData): Observable<any> {
    return new Observable(observer => {
      setTimeout(() => {
        const ticketNumber = this.generateTicketNumber();
        const newRepair: RepairRequest = {
          id: 'repair-' + Date.now(),
          ticketNumber: ticketNumber,
          title: `${this.getCategoryText(formData.repairCategory)} - ${formData.location}`,
          description: formData.description,
          location: formData.location,
          category: formData.repairCategory,
          priority: 'medium',
          status: 'pending',
          reporterName: formData.reporterName,
          reporterPhone: formData.reporterPhone,
          createdDate: new Date(),
          updatedDate: new Date(),
          timeline: [{
            id: 'timeline-' + Date.now(),
            type: 'created',
            title: 'รับแจ้งซ่อม',  // เพิ่ม property
            date: new Date(),
            note: 'แจ้งซ่อมเข้าระบบ'
          }]
        };

        const currentRequests = this.repairRequestsSubject.value;
        this.repairRequestsSubject.next([...currentRequests, newRepair]);
        
        // Add activity
        const newActivity: Activity = {
          id: 'activity-' + Date.now(),
          type: 'request_created',  // เพิ่ม property
          description: `แจ้งซ่อมใหม่: ${newRepair.title}`,
          timestamp: new Date(),
          status: 'created',
          repairId: newRepair.id
        };
        const currentActivities = this.activitiesSubject.value;
        this.activitiesSubject.next([...currentActivities, newActivity]);
        
        this.updateDashboardStats();

        observer.next({ ticketNumber: ticketNumber });
        observer.complete();
      }, 1000);
    });
  }

  getRepairRequestByTicketNumber(ticketNumber: string): RepairRequest | null {
    const requests = this.repairRequestsSubject.value;
    return requests.find(r => r.ticketNumber === ticketNumber) || null;
  }

  getRepairRequestsByPhone(phone: string): RepairRequest[] {
    const requests = this.repairRequestsSubject.value;
    const cleanPhone = phone.replace(/\D/g, '');
    return requests.filter(r => r.reporterPhone.replace(/\D/g, '').includes(cleanPhone));
  }

  assignRepairToTechnician(repairId: string, technicianId: string, estimatedCompletion?: Date, notes?: string): Observable<RepairRequest> {
    return new Observable(observer => {
      const requests = this.repairRequestsSubject.value;
      const repairIndex = requests.findIndex(r => r.id === repairId);
      
      if (repairIndex !== -1) {
        const technicians = this.techniciansSubject.value;
        const technician = technicians.find(t => t.id === technicianId);
        
        requests[repairIndex].status = 'assigned';
        requests[repairIndex].assignedTo = technician?.name || 'Unknown';
        requests[repairIndex].estimatedCompletion = estimatedCompletion;
        requests[repairIndex].updatedDate = new Date();
        
        // Add timeline event
        requests[repairIndex].timeline.push({
          id: 'timeline-' + Date.now(),
          type: 'assigned',
          title: `มอบหมายงาน`,  // เพิ่ม property
          date: new Date(),
          note: notes || `มอบหมายให้ ${technician?.name}`
        });

        this.repairRequestsSubject.next([...requests]);
        this.updateDashboardStats();
        
        observer.next(requests[repairIndex]);
        observer.complete();
      } else {
        observer.error('Repair request not found');
      }
    });
  }

  updateRepairStatus(repairId: string, status: RepairRequest['status'], note?: string, totalCost?: number): Observable<RepairRequest> {
    return new Observable(observer => {
      const requests = this.repairRequestsSubject.value;
      const repairIndex = requests.findIndex(r => r.id === repairId);
      
      if (repairIndex !== -1) {
        requests[repairIndex].status = status;
        requests[repairIndex].updatedDate = new Date();
        
        if (status === 'completed') {
          requests[repairIndex].completedDate = new Date();
        }
        
        if (totalCost !== undefined) {
          requests[repairIndex].totalCost = totalCost;
        }
        
        // Add timeline event
        requests[repairIndex].timeline.push({
          id: 'timeline-' + Date.now(),
          type: status === 'completed' ? 'completed' : 'progress',
          title: `อัพเดทสถานะ`,  // เพิ่ม property
          date: new Date(),
          note: note || `อัพเดทสถานะเป็น ${this.getStatusText(status)}`
        });

        this.repairRequestsSubject.next([...requests]);
        this.updateDashboardStats();
        
        observer.next(requests[repairIndex]);
        observer.complete();
      } else {
        observer.error('Repair request not found');
      }
    });
  }

  rateRepairRequest(repairId: string, rating: number, comment: string): Observable<RepairRequest> {
    return new Observable(observer => {
      const requests = this.repairRequestsSubject.value;
      const repairIndex = requests.findIndex(r => r.id === repairId);
      
      if (repairIndex !== -1) {
        requests[repairIndex].rating = rating;
        requests[repairIndex].ratingComment = comment;
        requests[repairIndex].updatedDate = new Date();

        this.repairRequestsSubject.next([...requests]);
        this.updateDashboardStats();
        
        observer.next(requests[repairIndex]);
        observer.complete();
      } else {
        observer.error('Repair request not found');
      }
    });
  }

  // ===== ACTIVITIES =====
  getRecentActivities(limit: number = 10): Activity[] {
    const activities = this.activitiesSubject.value;
    return activities
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, limit);
  }

  // ===== DASHBOARD STATS =====
  private updateDashboardStats(): void {
    const requests = this.repairRequestsSubject.value;
    
    const stats: DashboardStats = {
      totalRequests: requests.length,
      completedRequests: requests.filter(r => r.status === 'completed').length,
      pendingRequests: requests.filter(r => r.status === 'pending').length,
      progressRequests: requests.filter(r => r.status === 'progress' || r.status === 'assigned').length,
      urgentRequests: requests.filter(r => r.priority === 'high' && r.status !== 'completed').length,
      averagePerDay: requests.length > 0 ? requests.length / 30 : 0,
      averageTime: 24,
      completionRate: requests.length > 0 ? (requests.filter(r => r.status === 'completed').length / requests.length) * 100 : 0,
      onTimeRate: 85,
      satisfactionScore: 4.2
    };

    this.dashboardStatsSubject.next(stats);
  }

  // ===== EXPORT FUNCTIONALITY =====
  exportRepairRequests(format: 'csv' | 'excel' | 'pdf'): string {
    const requests = this.repairRequestsSubject.value;
    
    if (format === 'csv') {
      const headers = ['Ticket Number', 'Title', 'Status', 'Reporter', 'Created Date', 'Location'];
      const rows = requests.map(r => [
        r.ticketNumber,
        r.title,
        r.status,
        r.reporterName,
        r.createdDate.toLocaleDateString(),
        r.location
      ]);
      
      return [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    }
    
    return 'Export format not supported';
  }

  // ===== UTILITY METHODS =====
  private generateTicketNumber(): string {
    const year = new Date().getFullYear();
    const randomNum = Math.floor(Math.random() * 999999).toString().padStart(6, '0');
    return `R${year}-${randomNum}`;
  }

  private getCategoryText(category: string): string {
    const categoryMap: { [key: string]: string } = {
      'electrical': 'ไฟฟ้า',
      'plumbing': 'ประปา/สุขาภิบาล',
      'construction': 'โครงสร้าง',
      'audiovisual': 'โสตทัศนูปกรณ์'
    };
    return categoryMap[category] || category;
  }

  private getStatusText(status: string): string {
    const statusMap: { [key: string]: string } = {
      'pending': 'รอดำเนินการ',
      'assigned': 'มอบหมายแล้ว',
      'progress': 'กำลังซ่อม',
      'completed': 'เสร็จสิ้น',
      'cancelled': 'ยกเลิก'
    };
    return statusMap[status] || status;
  }

  clearAllData(): void {
    this.repairRequestsSubject.next([]);
    this.techniciansSubject.next([]);
    this.activitiesSubject.next([]);
    this.updateDashboardStats();
  }
}