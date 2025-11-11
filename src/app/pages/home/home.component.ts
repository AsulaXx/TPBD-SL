import { Component, OnInit, ViewEncapsulation } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css'],
  encapsulation: ViewEncapsulation.None
})
export class HomeComponent implements OnInit {

  // Statistics data
  stats = {
    completedRepairs: 150,
    satisfactionRate: 95,
    averageResponseTime: 24,
    servicePoints: 50
  };

  // Service cards data
  services = [
    {
      id: 'repair-system',
      icon: 'fas fa-tools',
      title: 'ระบบแจ้งซ่อม',
      description: 'แจ้งปัญหาและขอรับการซ่อมแซมอุปกรณ์ต่างๆ ภายในโรงเรียน พร้อมติดตามสถานะงานแบบเรียลไทม์',
      buttonText: 'แจ้งซ่อมเลย',
      buttonIcon: 'fas fa-wrench',
      available: true,
      route: '/repair'
    },
    {
      id: 'booking-system',
      icon: 'fas fa-calendar-check',
      title: 'ระบบจองอาคารสถานที่',
      description: 'จองใช้ห้องประชุม หอประชุม และสถานที่ต่างๆ ภายในโรงเรียน (กำลังพัฒนา)',
      buttonText: 'เร็วๆ นี้',
      buttonIcon: 'fas fa-clock',
      available: false,
      route: '/booking'
    }
  ];

  // Quick actions data
  quickActions = [
    {
      id: 'new-repair',
      icon: 'fas fa-plus-circle',
      title: 'แจ้งซ่อมใหม่',
      description: 'สร้างรายการแจ้งซ่อมใหม่',
      action: 'navigate',
      route: '/repair-form'
    },
    {
      id: 'view-stats',
      icon: 'fas fa-chart-bar',
      title: 'ดูสถิติการซ่อม',
      description: 'ตรวจสอบสถิติและรายงาน',
      action: 'navigate',
      route: '/admin/dashboard'
    },
    {
      id: 'manage-repairs',
      icon: 'fas fa-tasks',
      title: 'จัดการงานซ่อม',
      description: 'สำหรับเจ้าหน้าที่',
      action: 'navigate',
      route: '/admin/repairs'
    },
    {
      id: 'emergency-contact',
      icon: 'fas fa-phone',
      title: 'ติดต่อด่วน',
      description: 'โทร: 02-XXX-XXXX',
      action: 'phone',
      phone: '02-XXX-XXXX'
    }
  ];

  // Contact information
  contactInfo = {
    department: 'หน่วยงานอาคารสถานที่',
    school: 'โรงเรียนทวีธาภิเศก',
    phone: '02-XXX-XXXX',
    email: 'tpbd@school.ac.th',
    workingHours: {
      weekdays: 'จันทร์ - ศุกร์: 08:00 - 16:30',
      weekend: 'เสาร์ - อาทิตย์: ปิดทำการ',
      emergency: '(กรณีฉุกเฉินโทรหาเจ้าหน้าที่)'
    }
  };

  constructor(private router: Router) { }

  ngOnInit(): void {
    // Initialize component
    this.loadStatistics();
    this.setupAnimations();
  }

  /**
   * Navigate to repair system
   */
  goToRepairSystem(): void {
    this.router.navigate(['/repair-form']);
  }

  /**
   * Navigate to admin panel
   */
  goToAdminPanel(): void {
    this.router.navigate(['/admin/dashboard']);
  }

  /**
   * Handle service card click
   */
  onServiceClick(service: any): void {
    if (service.available) {
      this.router.navigate([service.route]);
    } else {
      this.showComingSoonMessage();
    }
  }

  /**
   * Handle quick action click
   */
  onQuickActionClick(action: any): void {
    switch (action.action) {
      case 'navigate':
        this.router.navigate([action.route]);
        break;
      case 'phone':
        this.makePhoneCall(action.phone);
        break;
      default:
        console.log('Unknown action:', action);
    }
  }

  /**
   * Navigate to specific section
   */
  navigateToSection(sectionId: string): void {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ 
        behavior: 'smooth', 
        block: 'start' 
      });
    }
  }

  /**
   * Make phone call (mobile devices)
   */
  private makePhoneCall(phoneNumber: string): void {
    if (this.isMobileDevice()) {
      window.location.href = `tel:${phoneNumber}`;
    } else {
      alert(`เบอร์โทรศัพท์: ${phoneNumber}`);
    }
  }

  /**
   * Show coming soon message
   */
  private showComingSoonMessage(): void {
    alert('ฟีเจอร์นี้กำลังอยู่ระหว่างการพัฒนา โปรดติดตามอีกครั้งในเร็วๆ นี้');
  }

  /**
   * Check if device is mobile
   */
  private isMobileDevice(): boolean {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
  }

  /**
   * Load statistics from service (mock data for now)
   */
  private loadStatistics(): void {
    // In real app, this would call a service to get actual stats
    // For now, using mock data
    
    // Simulate loading delay
    setTimeout(() => {
      this.animateCounters();
    }, 500);
  }

  /**
   * Animate counter numbers
   */
  private animateCounters(): void {
    const duration = 2000; // 2 seconds
    const steps = 60;
    const stepDuration = duration / steps;

    // Animate completed repairs
    this.animateCounter(0, this.stats.completedRepairs, stepDuration, (value) => {
      this.stats.completedRepairs = value;
    });

    // Animate satisfaction rate
    this.animateCounter(0, 95, stepDuration, (value) => {
      this.stats.satisfactionRate = value;
    });

    // Animate response time
    this.animateCounter(0, 24, stepDuration, (value) => {
      this.stats.averageResponseTime = value;
    });

    // Animate service points
    this.animateCounter(0, 50, stepDuration, (value) => {
      this.stats.servicePoints = value;
    });
  }

  /**
   * Animate single counter
   */
  private animateCounter(start: number, end: number, stepDuration: number, callback: (value: number) => void): void {
    const increment = (end - start) / 60;
    let current = start;

    const timer = setInterval(() => {
      current += increment;
      if (current >= end) {
        current = end;
        clearInterval(timer);
      }
      callback(Math.floor(current));
    }, stepDuration);
  }

  /**
   * Setup animations and effects
   */
  private setupAnimations(): void {
    // Add intersection observer for scroll animations
    if (typeof IntersectionObserver !== 'undefined') {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('animate-in');
          }
        });
      }, {
        threshold: 0.1
      });

      // Observe elements for animation
      setTimeout(() => {
        const elements = document.querySelectorAll('.service-card, .action-item, .stat-item');
        elements.forEach(el => observer.observe(el));
      }, 100);
    }
  }

  /**
   * Handle window scroll for navbar effects
   */
  onWindowScroll(): void {
    const scrollY = window.scrollY;
    const navbar = document.querySelector('.header');
    
    if (navbar) {
      if (scrollY > 50) {
        navbar.classList.add('scrolled');
      } else {
        navbar.classList.remove('scrolled');
      }
    }
  }

  /**
   * Get current year for footer
   */
  getCurrentYear(): number {
    return new Date().getFullYear();
  }

  /**
   * Handle search functionality (for future use)
   */
  onSearch(query: string): void {
    // Implement search functionality
    console.log('Searching for:', query);
  }

  /**
   * Track by function for ngFor performance
   */
  trackByServiceId(index: number, service: any): string {
    return service.id;
  }

  trackByActionId(index: number, action: any): string {
    return action.id;
  }
}