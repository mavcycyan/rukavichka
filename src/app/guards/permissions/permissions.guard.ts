import {Injectable} from '@angular/core';
import {ActivatedRouteSnapshot, CanActivate, Router, RouterStateSnapshot, UrlTree} from '@angular/router';
import {AuthService} from "../../services/auth/auth.service";

@Injectable({
  providedIn: 'root'
})
export class PermissionsGuard implements CanActivate {

  constructor(private router: Router,
              private authService: AuthService) {
  }

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean | UrlTree {
    const segments = route.pathFromRoot.flatMap((r: ActivatedRouteSnapshot) => r.url);
    const permission: {permission: boolean, redirect?: string[]} = this.authService.checkPermission(segments);
    if (permission.permission) {
      return true;
    }
    return this.router.createUrlTree(permission.redirect ?? ['']);
  }
}
