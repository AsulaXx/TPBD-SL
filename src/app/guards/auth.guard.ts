// ===== 4. AUTH GUARD =====
// src/app/guards/auth.guard.ts
import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, RouterStateSnapshot, Router } from '@angular/router';
import { Observable } from 'rxjs';
import { AuthFacadeService } from '../services/auth-facade.service';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {
  constructor(
    private authFacade: AuthFacadeService,
    private router: Router
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Observable<boolean> | Promise<boolean> | boolean {
    if (this.authFacade.isAuthenticated()) {
      // Check for specific role requirements
      const requiredRole = route.data?.['role'];
      const requiredPermission = route.data?.['permission'];
      
      if (requiredRole && !this.authFacade.hasRole(requiredRole)) {
        this.router.navigate(['/unauthorized']);
        return false;
      }
      
      if (requiredPermission && !this.authFacade.hasPermission(requiredPermission)) {
        this.router.navigate(['/unauthorized']);
        return false;
      }
      
      return true;
    }

    // Store the attempted URL for redirecting after login
    this.router.navigate(['/login'], { queryParams: { returnUrl: state.url } });
    return false;
  }
}