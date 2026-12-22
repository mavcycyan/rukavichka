import {ChangeDetectionStrategy, Component, OnDestroy, OnInit} from '@angular/core';
import {Subscription} from "rxjs";
import {MainService} from "./services/main/main.service";

@Component({
  selector: 'app-root',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent implements OnInit, OnDestroy {
  title: string = 'rukavichka';
  toast: string = '';

  private subToast: Subscription = new Subscription();

  constructor(private mainService: MainService) {
  }

  ngOnInit(): void {
    this.subToast = this.mainService.getToastObservable().subscribe((message: string) => {
      this.toast = message;
    });
  }

  ngOnDestroy(): void {
    this.subToast.unsubscribe();
  }
}
