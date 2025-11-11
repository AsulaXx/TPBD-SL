// ===== 6. NAVBAR COMPONENT (Example) =====
// src/app/components/navbar/navbar.component.ts
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthFacadeService } from '../../services/auth-facade.service';
import { User } from '../../services/api/token-storage.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <nav class="navbar">
      <div class="navbar-brand">
        <a routerLink="/">โรงเรียนทวีธาภิเศก</a>
      </div>
      
      <div class="navbar-menu">
        <ng-container *ngIf="isAuthenticated$ | async; else loginButton">
          <div class="user-info" *ngIf="currentUser$ | async as user">
            <span class="user-name">{{ user.name }}</span>
            <span class="user-role">{{ getRoleDisplayName(user.role) }}</span>
            <button class="btn-logout" (click)="logout()">ออกจากระบบ</button>
          </div>
        </ng-container>
        
        <ng-template #loginButton>
          <a routerLink="/login" class="btn-login">เข้าสู่ระบบ</a>
        </ng-template>
      </div>
    </nav>
  `,
  styles: [`
    .navbar {
      background: #fff;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
      padding: 0 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      height: 60px;
    }

    .navbar-brand a {
      font-size: 20px;
      font-weight: 600;
      color: #333;
      text-decoration: none;
    }

    .user-info {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .user-name {
      font-weight: 600;
      color: #333;
    }

    .user-role {
      background: #e3f2fd;
      color: #1976d2;
      padding: 4px 8px;
      border-radius: 12px;
      font-size: 12px;
      font-weight: 500;
    }

    .btn-logout, .btn-login {
      background: #667eea;
      color: white;
      border: none;
      padding: 8px 16px;
      border-radius: 6px;
      cursor: pointer;
      text-decoration: none;
      font-size: 14px;
      transition: background-color 0.3s ease;
    }

    .btn-logout:hover, .btn-login:hover {
      background: #5a6fd8;
    }
  `]
})
export class NavbarComponent implements OnInit {
  currentUser$ = this.authFacade.currentUser$;
  isAuthenticated$ = this.authFacade.isAuthenticated$;

  constructor(private authFacade: AuthFacadeService) {}

  ngOnInit(): void {}

  logout(): void {
    this.authFacade.logout();
  }

  getRoleDisplayName(role: string): string {
    const roleMap: { [key: string]: string } = {
      'admin': 'ผู้ดูแลระบบ',
      'teacher': 'ครู',
      'student': 'นักเรียน',
      'parent': 'ผู้ปกครอง'
    };
    return roleMap[role] || role;
  }
}