import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { Router } from '@angular/router';
import { TokenStorageService, User } from './api/token-storage.service';

@Injectable({
  providedIn: 'root'
})
export class AuthFacadeService {
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  private isAuthenticatedSubject = new BehaviorSubject<boolean>(false);

  public currentUser$ = this.currentUserSubject.asObservable();
  public isAuthenticated$ = this.isAuthenticatedSubject.asObservable();

  constructor(
    private tokenStorage: TokenStorageService,
    private router: Router
  ) {
    this.initializeAuth();
  }

  private initializeAuth(): void {
    const user = this.tokenStorage.getUser();
    const isLoggedIn = this.tokenStorage.isLoggedIn();
    
    if (user && isLoggedIn) {
      this.currentUserSubject.next(user);
      this.isAuthenticatedSubject.next(true);
    }
  }

  login(username: string, password: string): Observable<any> {
    return new Observable(observer => {
      setTimeout(() => {
        if (username && password) {
          const mockUser: User = {
            id: 'mock-user-' + Date.now(),
            user_id: username,
            name: username === 'admin' ? 'ผู้ดูแลระบบ' : 'ครูตัวอย่าง',
            role: username === 'admin' ? 'admin' : 'teacher',
            email: `${username}@tpbd.ac.th`,
            phone: '081-234-5678',
            department: 'admin',
            permissions: username === 'admin' ? ['view_admin', 'manage_repairs'] : ['create_repair'],
            academic_year: '2567',
            semester: '1'
          };

          const mockResponse = {
            token: 'mock-token-' + Date.now(),
            refreshToken: 'mock-refresh-token',
            user: mockUser
          };

          this.tokenStorage.saveToken(mockResponse.token);
          this.tokenStorage.saveRefreshToken(mockResponse.refreshToken);
          this.tokenStorage.saveUser(mockUser);
          
          this.currentUserSubject.next(mockUser);
          this.isAuthenticatedSubject.next(true);

          observer.next(mockResponse);
          observer.complete();
        } else {
          observer.error({ message: 'กรุณากรอกชื่อผู้ใช้และรหัสผ่าน' });
        }
      }, 1000);
    });
  }

  logout(): void {
    this.tokenStorage.signOut();
    this.currentUserSubject.next(null);
    this.isAuthenticatedSubject.next(false);
    this.router.navigate(['/login']);
  }

  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }

  isAuthenticated(): boolean {
    return this.isAuthenticatedSubject.value;
  }

  hasPermission(permission: string): boolean {
    const user = this.getCurrentUser();
    return user?.permissions?.includes(permission) || false;
  }

  hasRole(role: string): boolean {
    const user = this.getCurrentUser();
    return user?.role === role;
  }

  isAdmin(): boolean {
    return this.hasRole('admin');
  }

  canViewAdmin(): boolean {
    return this.hasPermission('view_admin') || this.isAdmin();
  }
}