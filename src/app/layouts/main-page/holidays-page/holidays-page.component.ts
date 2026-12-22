import {ChangeDetectionStrategy, Component, OnDestroy, OnInit} from '@angular/core';
import {FormControl, FormGroup, Validators} from "@angular/forms";
import {finalize, Subscription} from "rxjs";
import {HolidayInterface, HolidayInterfaceRequest, HolidaysInterfaceRequest} from "../../../models/attendance/attendance.interface";
import {ApiResponseInterface} from "../../../models/api/api-response.interface";
import {AttendanceService} from "../../../services/attendance/attendance.service";
import {MainService} from "../../../services/main/main.service";
import {DateHelperService} from "../../../services/helper/date-helper.service";

@Component({
  selector: 'app-holidays-page',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './holidays-page.component.html',
  styleUrls: ['./holidays-page.component.scss']
})
export class HolidaysPageComponent implements OnInit, OnDestroy {
  holidays: HolidayInterface[] = [];
  selectedYear: number;
  today: string;
  loaded: boolean = false;
  removing: string | null = null;

  modal: boolean = false;
  modalPending: boolean = false;
  error: string = '';
  form: FormGroup = new FormGroup({
    date: new FormControl('', [Validators.required, Validators.pattern(/^20\d{2}-\d{2}-\d{2}$/)]),
    name: new FormControl('', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(255)])
  });

  private sub$: Subscription = new Subscription();

  constructor(private attendanceService: AttendanceService,
              private mainService: MainService,
              public dateHelper: DateHelperService) {
    this.selectedYear = this.dateHelper.currentYear();
    this.today = this.dateHelper.today();
  }

  ngOnInit(): void {
    this.mainService.setPreloaderState(true);
    this.dataLoad();
  }

  dataLoad(): void {
    this.sub$.unsubscribe();
    this.sub$ = this.attendanceService.getHolidays(true).subscribe((res: HolidaysInterfaceRequest) => {
      this.holidays = res.data;
      this.loaded = true;
      this.mainService.setPreloaderState(false);
    });
  }

  get yearHolidays(): HolidayInterface[] {
    return this.holidays.filter((h: HolidayInterface) => h.date.startsWith(`${this.selectedYear}-`));
  }

  changeYear(step: number): void {
    this.selectedYear += step;
  }

  isPast(date: string): boolean {
    return date < this.today;
  }

  invalid(name: string): boolean {
    return this.form.controls[name].touched && this.form.controls[name].invalid;
  }

  openModal(): void {
    this.form.reset({date: '', name: ''});
    this.error = '';
    this.modal = true;
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const date: string = this.form.value.date;
    this.error = '';
    this.modalPending = true;
    this.attendanceService.saveHoliday(date, this.form.value.name.trim())
      .pipe(finalize(() => this.modalPending = false))
      .subscribe((res: HolidayInterfaceRequest) => {
        if (!res.success) {
          this.error = res.message;
          return;
        }
        this.modal = false;
        this.selectedYear = parseInt(date.substring(0, 4), 10);
        this.mainService.showToast(res.message);
        this.dataLoad();
      });
  }

  remove(holiday: HolidayInterface): void {
    const date: string = holiday.date.split('-').reverse().join('.');
    const warning: string = this.isPast(holiday.date) ? ' Дата вже минула: зарплата за той місяць може перерахуватися.' : '';
    if (!confirm(`Видалити свято «${holiday.name}» (${date})?${warning}`)) {
      return;
    }
    this.removing = holiday.date;
    this.attendanceService.removeHoliday(holiday.date)
      .pipe(finalize(() => this.removing = null))
      .subscribe((res: ApiResponseInterface) => {
        this.mainService.showToast(res.message);
        this.dataLoad();
      });
  }

  ngOnDestroy(): void {
    this.sub$.unsubscribe();
  }
}
