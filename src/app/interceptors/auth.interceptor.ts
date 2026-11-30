import {Injectable} from '@angular/core';
import {HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest} from '@angular/common/http';
import {catchError, Observable, throwError} from 'rxjs';
import {Router} from "@angular/router";
import {AuthService} from "../services/auth/auth.service";
import {globals} from "../../globals/globals";

@Injectable()
export class AuthInterceptor implements HttpInterceptor {

  constructor(private authService: AuthService,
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
        if (requestError.status === 401) {
          alert('Не авторизовано. Пройдіть повторну авторизацію.');
          this.authService.logout();
          this.router.navigate(['/login']);
        } else {
          const message: string = (requestError.error?.message === 'Access Denied') ? 'Доступ до цих даних заборонено' : (requestError.error?.message ?? '');
          alert('Помилка на сервері. ' + message);
        }
        return throwError(() => new Error(requestError.message));
      })
    );
  }
}
