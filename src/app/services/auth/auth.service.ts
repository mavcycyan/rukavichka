import {Injectable} from '@angular/core';
import {HttpClient} from "@angular/common/http";
import {UrlSegment} from "@angular/router";
import {map, Observable} from "rxjs";
import {ResponseHttpLogin} from "../../models/auth/response.http.login.interface";
import {RoleId} from "../../models/auth/user.interface";
import {ApiDataResponseInterface} from "../../models/api/api-response.interface";
import {globals} from "../../../globals/globals";

const ROLE_SECTIONS: Record<number, string[]> = {
  1: ['users', 'groups', 'students', 'calculations', 'inventory', 'holidays', 'edit'],
  2: ['users', 'groups', 'students', 'calculations', 'inventory', 'holidays', 'edit'],
  3: ['students'],
  4: [],
  5: ['calculations']
};

const ROLE_HOME_REDIRECT: Record<number, string[]> = {
  3: ['students'],
  5: ['calculations', 'students']
};

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  constructor(private httpClient: HttpClient) { }

  login(login: string, password: string): Observable<ResponseHttpLogin | null> {
    return this.httpClient.post<ApiDataResponseInterface<ResponseHttpLogin>>(`${globals.api_url}/api/login`, {login: login.trim(), password}).pipe(
      map((res: ApiDataResponseInterface<ResponseHttpLogin>) => {
        if (!res.success) {
          return null;
        }
        this.setUserId(res.data.user.id);
        this.setUser(res.data.user.name);
        this.setToken(res.data.token);
        this.setUserType(res.data.user.role_id);
        return res.data;
      })
    );
  }

  logout(): boolean {
    sessionStorage.removeItem('userId');
    sessionStorage.removeItem('currentUser');
    sessionStorage.removeItem('userToken');
    sessionStorage.removeItem('userType');
    return true;
  }

  checkUser(): boolean {
    return !!(sessionStorage.getItem('userToken') && sessionStorage.getItem('currentUser'));
  }

  getName(): string {
    return sessionStorage.getItem('currentUser') ?? '';
  }

  getUserId(): number | null {
    const id: string | null = sessionStorage.getItem('userId');
    return (id !== null && id !== '') ? parseInt(id, 10) : null;
  }

  getUserType(): RoleId | null {
    const userType: string | null = sessionStorage.getItem('userType');
    if (userType !== null && userType !== '') {
      return parseInt(userType, 10) as RoleId;
    }
    return null;
  }

  getToken(): string | null {
    return this.checkUser() ? sessionStorage.getItem('userToken') : '';
  }

  isManager(): boolean {
    const userType: RoleId | null = this.getUserType();
    return userType === 1 || userType === 2;
  }

  hasSection(section: string): boolean {
    const userType: RoleId | null = this.getUserType();
    return userType !== null && (ROLE_SECTIONS[userType] ?? []).includes(section);
  }

  checkPermission(urlSegment: UrlSegment[]): {permission: boolean, redirect?: string[]} {
    const userType: RoleId | null = this.getUserType();
    if (userType === null) {
      return {permission: false, redirect: ['login']};
    }
    if (urlSegment.length === 0) {
      if (ROLE_HOME_REDIRECT[userType] !== undefined) {
        return {permission: false, redirect: ROLE_HOME_REDIRECT[userType]};
      }
      return {permission: true};
    }
    if (this.hasSection(urlSegment[0].path)) {
      return {permission: true};
    }
    return {permission: false, redirect: ROLE_HOME_REDIRECT[userType] ?? ['']};
  }

  private setUserId(userId: number): void {
    sessionStorage.setItem('userId', userId.toString());
  }

  private setUser(user: string): void {
    sessionStorage.setItem('currentUser', user);
  }

  private setToken(token: string): void {
    sessionStorage.setItem('userToken', token);
  }

  private setUserType(userType: number): void {
    sessionStorage.setItem('userType', userType.toString());
  }
}
