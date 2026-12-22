import {Injectable} from '@angular/core';
import {HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest} from '@angular/common/http';
import {catchError, Observable, throwError} from 'rxjs';
import {Router} from "@angular/router";
import {AuthService} from "../services/auth/auth.service";
import {MainService} from "../services/main/main.service";
import {globals} from "../../globals/globals";

@Injectable()
export class AuthInterceptor implements HttpInterceptor {

  constructor(private authService: AuthService,
              private mainService: MainService,
              private router: Router) {}

  intercept(request: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    if (!request.url.startsWith(globals.api_url)) {
      return next.handle(request);
    }
    if (this.authService.checkUser()) {
      request = request.clone({
        setHeaders: {
          Authorization: `Bearer ${this.authService.getToken()}`
        }
      });
    }
    return next.handle(request).pipe(
      catchError((requestError: HttpErrorResponse) => {
        this.mainService.setPreloaderState(false);
        this.mainService.showToast(this.errorText(requestError));
        if (requestError.status === 401) {
          this.authService.logout();
          this.router.navigate(['/login']);
        }
        return throwError(() => requestError);
      })
    );
  }

  private errorText(requestError: HttpErrorResponse): string {
    const message: string = requestError.error?.message ?? '';
    if (requestError.status === 0) {
      return 'Немає зв\'язку із сервером';
    }
    if (requestError.status === 401) {
      return 'Не авторизовано. Пройдіть повторну авторизацію.';
    }
    if (requestError.status === 403) {
      return 'Доступ до цих даних заборонено';
    }
    if (requestError.status >= 500 || message === '') {
      return 'Помилка на сервері. ' + message;
    }
    return message;
  }
}
