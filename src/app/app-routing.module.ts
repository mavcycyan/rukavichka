import {NgModule} from '@angular/core';
import {RouterModule, Routes} from '@angular/router';
import {AuthGuard} from "./guards/auth/auth.guard";
import {AuthPageComponent} from "./layouts/auth-page/auth-page.component";
import {MainPageComponent} from "./layouts/main-page/main-page.component";

const routes: Routes = [
  {
    path: '', component: MainPageComponent, canActivate: [AuthGuard], children: [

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
