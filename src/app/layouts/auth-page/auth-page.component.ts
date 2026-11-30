import {ChangeDetectionStrategy, Component} from '@angular/core';

@Component({
  selector: 'app-auth-page',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './auth-page.component.html',
  styleUrls: ['./auth-page.component.scss']
})
export class AuthPageComponent {
  preloader: boolean = false;

  checkPreloader(event: boolean = false): void {
    this.preloader = event;
  }
}
