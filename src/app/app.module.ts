import {LOCALE_ID, NgModule, provideBrowserGlobalErrorListeners, provideZoneChangeDetection} from '@angular/core';
import {BrowserModule} from '@angular/platform-browser';
import {FormsModule, ReactiveFormsModule} from "@angular/forms";
import {HTTP_INTERCEPTORS, provideHttpClient, withInterceptorsFromDi} from "@angular/common/http";
import {registerLocaleData} from "@angular/common";
import localeUk from '@angular/common/locales/uk';

import {AppRoutingModule} from './app-routing.module';
import {AppComponent} from './app.component';
import {AuthInterceptor} from "./interceptors/auth.interceptor";

import {AuthPageComponent} from './layouts/auth-page/auth-page.component';
import {MainPageComponent} from './layouts/main-page/main-page.component';
import {HomePageComponent} from './layouts/main-page/home-page/home-page.component';
import {UsersPageComponent} from './layouts/main-page/users-page/users-page.component';
import {UsersCardPageComponent} from './layouts/main-page/users-page/users-card-page/users-card-page.component';
import {GroupsPageComponent} from './layouts/main-page/groups-page/groups-page.component';
import {StudentsPageComponent} from './layouts/main-page/students/students-page/students-page.component';
import {StudentCardPageComponent} from './layouts/main-page/students/student-card-page/student-card-page.component';
import {StudentsPaymentsComponent} from './layouts/main-page/calculations/students-payments/students-payments.component';
import {StaffSalariesComponent} from './layouts/main-page/calculations/staff-salaries/staff-salaries.component';
import {StaffCardPageComponent} from './layouts/main-page/calculations/staff-card-page/staff-card-page.component';
import {InventoryPageComponent} from './layouts/main-page/inventory/inventory-page/inventory-page.component';
import {InventoryCategoryPageComponent} from './layouts/main-page/inventory/inventory-category-page/inventory-category-page.component';
import {HolidaysPageComponent} from './layouts/main-page/holidays-page/holidays-page.component';
import {EditUserPageComponent} from './layouts/edit-page/edit-user-page/edit-user-page.component';

import {LoginComponent} from './components/auth-page/login/login.component';
import {TableComponent} from './components/global/table/table.component';
import {AttendanceCalendarComponent} from './components/global/attendance-calendar/attendance-calendar.component';
import {StaffCalendarComponent} from './components/global/staff-calendar/staff-calendar.component';
import {StudentInfoComponent} from './components/global/student-info/student-info.component';
import {CategoryIconComponent} from './components/global/category-icon/category-icon.component';

import {RolenamePipe} from './pipes/rolename/rolename.pipe';
import {ConditionPipe} from './pipes/condition/condition.pipe';
import {AbsencePipe} from './pipes/absence/absence.pipe';
import {MoneyPipe} from './pipes/money/money.pipe';

registerLocaleData(localeUk);

@NgModule({
  declarations: [
    AppComponent,
    AuthPageComponent,
    MainPageComponent,
    HomePageComponent,
    UsersPageComponent,
    UsersCardPageComponent,
    GroupsPageComponent,
    StudentsPageComponent,
    StudentCardPageComponent,
    StudentsPaymentsComponent,
    StaffSalariesComponent,
    StaffCardPageComponent,
    InventoryPageComponent,
    InventoryCategoryPageComponent,
    HolidaysPageComponent,
    EditUserPageComponent,
    LoginComponent,
    TableComponent,
    AttendanceCalendarComponent,
    StaffCalendarComponent,
    StudentInfoComponent,
    CategoryIconComponent,
    RolenamePipe,
    ConditionPipe,
    AbsencePipe,
    MoneyPipe
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    FormsModule,
    ReactiveFormsModule
  ],
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({eventCoalescing: true}),
    provideHttpClient(withInterceptorsFromDi()),
    {provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true},
    {provide: LOCALE_ID, useValue: 'uk'}
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }
