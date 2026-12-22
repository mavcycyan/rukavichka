import {ChangeDetectionStrategy, Component, EventEmitter, OnDestroy, Output} from '@angular/core';
import {FormControl, FormGroup, Validators} from "@angular/forms";
import {Router} from "@angular/router";
import {Subscription} from "rxjs";
import {AuthService} from "../../../services/auth/auth.service";
import {ResponseHttpLogin} from "../../../models/auth/response.http.login.interface";
import {globals} from "../../../../globals/globals";

@Component({
  selector: 'app-login',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent implements OnDestroy {
  @Output() sendLoadingState: EventEmitter<boolean> = new EventEmitter<boolean>();

  isSubmitted: boolean = false;
  error: string = '';
  showDemo: boolean = globals.show_demo_accounts;

  demoAccounts: Array<{login: string, password: string, role: string}> = [
    {login: 'admin', password: 'admin123', role: 'Супер-адмін'},
    {login: 'director', password: 'director123', role: 'Директор'},
    {login: 'trainer1', password: 'trainer123', role: 'Тренер'},
    {login: 'buh', password: 'buh123', role: 'Бухгалтер'},
    {login: 'student', password: 'student123', role: 'Учень'}
  ];

  form: FormGroup = new FormGroup({
    login: new FormControl('', Validators.required),
    password: new FormControl('', Validators.required)
  });

  aSub: Subscription = new Subscription();

  constructor(private authService: AuthService,
              private router: Router) {
  }

  onSubmit(): void {
    this.isSubmitted = true;
    this.error = '';
    if (this.form.invalid) {
      return;
    }
    this.updateLoadingState(true);
    this.aSub = this.authService.login(this.form.value.login, this.form.value.password)
      .subscribe({
        next: (data: ResponseHttpLogin | null) => {
          this.updateLoadingState(false);
          if (data === null) {
            this.error = 'Некоректні логін або пароль';
          } else {
            this.router.navigate(['']);
          }
        },
        error: () => {
          this.error = 'Не вдалося авторизуватися';
          this.updateLoadingState(false);
        }
      });
  }

  fillDemo(login: string, password: string): void {
    this.form.setValue({login, password});
  }

  updateLoadingState(state: boolean = false): void {
    this.sendLoadingState.emit(state);
  }

  ngOnDestroy(): void {
    this.aSub.unsubscribe();
  }
}
