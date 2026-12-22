import {ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, OnDestroy, Output, SimpleChanges} from '@angular/core';
import {finalize, forkJoin, Subscription} from "rxjs";
import {
  AttendanceInterface,
  AttendanceInterfaceRequest,
  AttendanceListInterfaceRequest,
  AttendanceStatus,
  CalendarDayInterface,
  HolidayInterface,
  HolidaysInterfaceRequest
} from "../../../models/attendance/attendance.interface";
import {AttendanceService} from "../../../services/attendance/attendance.service";
import {DateHelperService} from "../../../services/helper/date-helper.service";
import {MainService} from "../../../services/main/main.service";

@Component({
  selector: 'app-attendance-calendar',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './attendance-calendar.component.html',
  styleUrls: ['./attendance-calendar.component.scss']
})
export class AttendanceCalendarComponent implements OnChanges, OnDestroy {
  @Input() studentId: number | null = null;
  @Input() mode: 'edit' | 'simple' = 'simple';
  @Input() schedule: number[] = [];
  @Input() parentPhone: string = '';
  @Output() changed: EventEmitter<void> = new EventEmitter<void>();

  year: number;
  month: number;
  weeks: Array<Array<CalendarDayInterface | null>> = [];
  records: Record<string, AttendanceInterface> = {};
  holidays: HolidayInterface[] = [];
  loading: boolean = false;

  stats: {present: number, absent: number, absent_no_reason: number} = {present: 0, absent: 0, absent_no_reason: 0};

  modal: boolean = false;
  modalDay: CalendarDayInterface | null = null;
  modalStatus: AttendanceStatus | null = null;
  modalNote: string = '';
  modalPending: boolean = false;

  statuses: Array<{slug: AttendanceStatus, name: string, cls: string}> = [
    {slug: 'present', name: 'Був', cls: 'present'},
    {slug: 'absent', name: 'Відсутній', cls: 'absent'},
    {slug: 'absent_no_reason', name: 'Відсутній без причини', cls: 'no_reason'}
  ];

  private sub$: Subscription = new Subscription();

  constructor(private attendanceService: AttendanceService,
              public dateHelper: DateHelperService,
              private mainService: MainService) {
    this.year = this.dateHelper.currentYear();
    this.month = this.dateHelper.currentMonth();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['studentId']) {
      this.load();
    }
  }

  get title(): string {
    return this.dateHelper.monthTitle(this.year, this.month);
  }

  shift(step: number): void {
    const next = this.dateHelper.shiftMonth(this.year, this.month, step);
    this.year = next.year;
    this.month = next.month;
    this.load();
  }

  load(): void {
    if (this.studentId === null) {
      return;
    }
    this.sub$.unsubscribe();
    this.loading = true;
    this.sub$ = forkJoin([
      this.attendanceService.getMonth(this.studentId, this.year, this.month),
      this.attendanceService.getHolidays()
    ]).pipe(finalize(() => this.loading = false)).subscribe(([list, holidays]: [AttendanceListInterfaceRequest, HolidaysInterfaceRequest]) => {
      this.holidays = holidays.data;
      this.records = {};
      list.data.forEach((a: AttendanceInterface) => this.records[a.date] = a);
      this.weeks = this.dateHelper.calendarWeeks(this.year, this.month, this.holidays);
      this.countStats();
    });
  }

  isTrainingDay(day: CalendarDayInterface): boolean {
    return this.schedule.includes(day.weekday) && day.holiday === null;
  }

  cellClass(day: CalendarDayInterface): Record<string, boolean> {
    const record: AttendanceInterface | undefined = this.records[day.date];
    const status: AttendanceStatus | null = record?.status ?? null;
    const simple: boolean = this.mode === 'simple';
    return {
      'acal-day': true,
      'st-green': status === 'present',
      'st-gray': status === 'absent' || (simple && status === 'absent_no_reason'),
      'st-red': !simple && status === 'absent_no_reason',
      'st-blue': status === null && day.holiday !== null,
      'holiday': day.holiday !== null,
      'training': status === null && this.isTrainingDay(day) && !day.isFuture,
      'today': day.isToday,
      'future': day.isFuture,
      'clickable': this.mode === 'edit' && !day.isFuture
    };
  }

  dayTitle(day: CalendarDayInterface): string {
    const parts: string[] = [];
    if (day.holiday !== null) {
      parts.push(day.holiday.name);
    }
    const record: AttendanceInterface | undefined = this.records[day.date];
    if (record !== undefined) {
      if (this.mode === 'simple') {
        parts.push(record.status === 'present' ? 'Ходив' : 'Не ходив');
      } else {
        parts.push(this.statuses.find(s => s.slug === record.status)?.name ?? '');
        if (record.note) {
          parts.push(record.note);
        }
      }
    }
    return parts.join(' · ');
  }

  openDay(day: CalendarDayInterface): void {
    if (this.mode !== 'edit' || day.isFuture) {
      return;
    }
    const record: AttendanceInterface | undefined = this.records[day.date];
    this.modalDay = day;
    this.modalStatus = record?.status ?? null;
    this.modalNote = record?.note ?? '';
    this.modal = true;
  }

  closeModal(): void {
    this.modal = false;
  }

  save(status: AttendanceStatus | null = this.modalStatus): void {
    if (this.modalDay === null || this.studentId === null) {
      return;
    }
    this.modalPending = true;
    this.attendanceService.mark(this.studentId, this.modalDay.date, status, this.modalNote.trim())
      .pipe(finalize(() => this.modalPending = false))
      .subscribe((res: AttendanceInterfaceRequest) => {
        this.mainService.showToast(res.message);
        if (status !== 'absent_no_reason') {
          this.modal = false;
        } else {
          this.modalStatus = status;
        }
        this.changed.emit();
        this.load();
      });
  }

  private countStats(): void {
    this.stats = {present: 0, absent: 0, absent_no_reason: 0};
    Object.values(this.records).forEach((a: AttendanceInterface) => this.stats[a.status]++);
  }

  ngOnDestroy(): void {
    this.sub$.unsubscribe();
  }
}
