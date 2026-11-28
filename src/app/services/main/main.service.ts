import {Injectable} from '@angular/core';
import {BehaviorSubject, Observable} from "rxjs";

@Injectable({
  providedIn: 'root'
})
export class MainService {

  private preloader: boolean = false;
  private subjectPreloader = new BehaviorSubject<boolean>(this.preloader);

  private toast: string = '';
  private subjectToast = new BehaviorSubject<string>(this.toast);
  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  getPreloaderStateObservable(): Observable<boolean> {
    return this.subjectPreloader.asObservable();
  }

  setPreloaderState(state: boolean = false): void {
    this.preloader = state;
    this.subjectPreloader.next(this.preloader);
  }

  getToastObservable(): Observable<string> {
    return this.subjectToast.asObservable();
  }

  showToast(message: string): void {
    this.subjectToast.next(message);
    if (this.toastTimer !== null) {
      clearTimeout(this.toastTimer);
    }
    this.toastTimer = setTimeout(() => this.subjectToast.next(''), 2500);
  }
}
