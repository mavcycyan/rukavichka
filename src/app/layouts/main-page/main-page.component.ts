import {ChangeDetectionStrategy, ChangeDetectorRef, Component, OnDestroy, OnInit} from '@angular/core';
import {Router} from "@angular/router";
import {Subscription} from "rxjs";
import {AuthService} from "../../services/auth/auth.service";
import {MainService} from "../../services/main/main.service";
import {RoleId} from "../../models/auth/user.interface";

interface MenuItemInterface {
  link: string[],
  text: string,
  icon: string,
  roles: RoleId[],
  exact?: boolean
}

@Component({
  selector: 'app-main-page',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './main-page.component.html',
  styleUrls: ['./main-page.component.scss']
})
export class MainPageComponent implements OnInit, OnDestroy {
  preloader: boolean = false;
  toast: string = '';
  name: string = '';
  userType: RoleId | null = null;
  mobMenuState: boolean = false;

  menu: MenuItemInterface[] = [
    {link: [''], text: 'Головна', icon: '🏠', roles: [1, 2], exact: true},
    {link: [''], text: 'Мій кабінет', icon: '🏠', roles: [4], exact: true},
    {link: ['users'], text: 'Користувачі', icon: '👥', roles: [1, 2]},
    {link: ['groups'], text: 'Групи', icon: '🗂️', roles: [1, 2]},
    {link: ['students'], text: 'Учні', icon: '🥊', roles: [1, 2, 3]},
    {link: ['calculations', 'students'], text: 'Оплати учнів', icon: '💳', roles: [1, 2, 5]},
    {link: ['calculations', 'staff'], text: 'Персонал і зарплати', icon: '📋', roles: [1, 2, 5]},
    {link: ['inventory'], text: 'Інвентар', icon: '🎒', roles: [1, 2]}
  ];

  private subPreloader!: Subscription;
  private subToast!: Subscription;

  constructor(private authService: AuthService,
              private router: Router,
              private mainService: MainService,
              private cdr: ChangeDetectorRef) {
  }

  ngOnInit(): void {
    this.name = this.authService.getName();
    this.userType = this.authService.getUserType();
    this.subPreloader = this.mainService.getPreloaderStateObservable().subscribe((state: boolean) => {
      this.preloader = state;
      this.cdr.detectChanges();
    });
    this.subToast = this.mainService.getToastObservable().subscribe((message: string) => {
      this.toast = message;
    });
  }

  get menuItems(): MenuItemInterface[] {
    return this.menu.filter((item: MenuItemInterface) => this.userType !== null && item.roles.includes(this.userType));
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  mobMenuAction(state: boolean = true): void {
    this.mobMenuState = state;
  }

  ngOnDestroy(): void {
    this.subPreloader?.unsubscribe();
    this.subToast?.unsubscribe();
  }
}
