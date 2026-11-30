import {Injectable} from '@angular/core';
import {UrlSegment} from "@angular/router";
import {map, Observable} from "rxjs";
import {ResponseHttpLogin} from "../../models/auth/response.http.login.interface";
import {RoleId, UserInterface} from "../../models/auth/user.interface";
import {MockDbInterface, MockDbService} from "../mock/mock-db.service";

const ROLE_SECTIONS: Record<number, string[]> = {
  1: ['users', 'groups', 'students', 'calculations', 'inventory', 'edit'],
  2: ['users', 'groups', 'students', 'calculations', 'inventory', 'edit'],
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

  constructor(private mockDb: MockDbService) { }

  login(login: string, password: string): Observable<ResponseHttpLogin | null> {
    return this.mockDb.query((db: MockDbInterface) => {
      const user: UserInterface | undefined = db.users.find((u: UserInterface) =>
        u.login !== '' && u.login === login.trim() && u.password === password && u.inactive === 0 && u.role_id !== 6
      );
      if (user === undefined) {
        return null;
      }
      return {
        user: {id: user.id, name: user.name, login: user.login, role_id: user.role_id},
        token: btoa(`${user.id}:${Date.now()}`)
      } as ResponseHttpLogin;
    }).pipe(
      map((data: ResponseHttpLogin | null) => {
        if (data !== null) {
          this.setUserId(data.user.id);
          this.setUser(data.user.name);
          this.setToken(data.token);
          this.setUserType(data.user.role_id);
        }
        return data;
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
