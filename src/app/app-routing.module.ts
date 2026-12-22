import {NgModule} from '@angular/core';
import {RouterModule, Routes} from '@angular/router';
import {AuthGuard} from "./guards/auth/auth.guard";
import {PermissionsGuard} from "./guards/permissions/permissions.guard";
import {AuthPageComponent} from "./layouts/auth-page/auth-page.component";
import {MainPageComponent} from "./layouts/main-page/main-page.component";
import {HomePageComponent} from "./layouts/main-page/home-page/home-page.component";
import {UsersPageComponent} from "./layouts/main-page/users-page/users-page.component";
import {UsersCardPageComponent} from "./layouts/main-page/users-page/users-card-page/users-card-page.component";
import {GroupsPageComponent} from "./layouts/main-page/groups-page/groups-page.component";
import {StudentsPageComponent} from "./layouts/main-page/students/students-page/students-page.component";
import {StudentCardPageComponent} from "./layouts/main-page/students/student-card-page/student-card-page.component";
import {
  StudentsPaymentsComponent
} from "./layouts/main-page/calculations/students-payments/students-payments.component";
import {StaffSalariesComponent} from "./layouts/main-page/calculations/staff-salaries/staff-salaries.component";
import {StaffCardPageComponent} from "./layouts/main-page/calculations/staff-card-page/staff-card-page.component";
import {InventoryPageComponent} from "./layouts/main-page/inventory/inventory-page/inventory-page.component";
import {
  InventoryCategoryPageComponent
} from "./layouts/main-page/inventory/inventory-category-page/inventory-category-page.component";
import {HolidaysPageComponent} from "./layouts/main-page/holidays-page/holidays-page.component";
import {EditUserPageComponent} from "./layouts/edit-page/edit-user-page/edit-user-page.component";

const routes: Routes = [
  {
    path: '', component: MainPageComponent, canActivate: [AuthGuard], children: [
      {path: '', component: HomePageComponent, canActivate: [PermissionsGuard]},
      {path: 'users', component: UsersPageComponent, canActivate: [PermissionsGuard]},
      {path: 'users/:id', component: UsersCardPageComponent, canActivate: [PermissionsGuard]},
      {path: 'groups', component: GroupsPageComponent, canActivate: [PermissionsGuard]},
      {path: 'students', component: StudentsPageComponent, canActivate: [PermissionsGuard]},
      {path: 'students/:id', component: StudentCardPageComponent, canActivate: [PermissionsGuard]},
      {
        path: 'calculations', children: [
          {path: 'students', component: StudentsPaymentsComponent, canActivate: [PermissionsGuard]},
          {path: 'staff', component: StaffSalariesComponent, canActivate: [PermissionsGuard]},
          {path: 'staff/:id', component: StaffCardPageComponent, canActivate: [PermissionsGuard]},
          {path: '', redirectTo: 'students', pathMatch: 'full'},
        ]
      },
      {path: 'inventory', component: InventoryPageComponent, canActivate: [PermissionsGuard]},
      {path: 'inventory/:id', component: InventoryCategoryPageComponent, canActivate: [PermissionsGuard]},
      {path: 'holidays', component: HolidaysPageComponent, canActivate: [PermissionsGuard]},
      {
        path: 'edit', children: [
          {path: 'user', component: EditUserPageComponent, canActivate: [PermissionsGuard]},
          {path: 'user/:id', component: EditUserPageComponent, canActivate: [PermissionsGuard]},
        ]
      },
    ]
  },
  {
    path: 'login', component: AuthPageComponent
  },
  {
    path: '**', redirectTo: ''
  }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
