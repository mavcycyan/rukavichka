import {ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges} from '@angular/core';
import {finalize} from "rxjs";
import {CalendarDayInterface, HolidayInterface, HolidaysInterfaceRequest} from "../../../models/attendance/attendance.interface";
import {StaffAbsenceInterface, StaffAbsenceType} from "../../../models/staff/staff.interface";
import {ApiResponseInterface} from "../../../models/api/api-response.interface";
import {DateHelperService} from "../../../services/helper/date-helper.service";
import {AttendanceService} from "../../../services/attendance/attendance.service";
import {StaffService} from "../../../services/staff/staff.service";
import {MainService} from "../../../services/main/main.service";

@Component({
  selector: 'app-staff-calendar',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './staff-calendar.component.html',
  styleUrls: ['./staff-calendar.component.scss']
})
export class StaffCalendarComponent implements OnInit, OnChanges {
  @Input() userId: number | null = null;
  @Input() absences: StaffAbsenceInterface[] = [];
  @Input() sickLeft: number = 0;
  @Input() vacationLeft: number = 0;
  @Input() startDate: string = '';
  @Output() changed: EventEmitter<void> = new EventEmitter<void>();

  year: number;
  month: number;
  weeks: Array<Array<CalendarDayInterface | null>> = [];
  holidays: HolidayInterface[] = [];
  map: Record<string, StaffAbsenceType> = {};

  modal: boolean = false;
  modalDay: CalendarDayInterface | null = null;
  modalType: StaffAbsenceType | null = null;
  modalPending: boolean = false;
  modalError: string = '';

  types: Array<{slug: StaffAbsenceType, name: string, cls: string}> = [
    {slug: 'unpaid', name: 'Відгул за свій рахунок', cls: 'st-orange'},
    {slug: 'sick', name: 'Лікарняний', cls: 'st-yellow'},
    {slug: 'vacation', name: 'Відпустка', cls: 'st-blue'}
  ];

  constructor(public dateHelper: DateHelperService,
              private attendanceService: AttendanceService,
              private staffService: StaffService,
              private mainService: MainService) {
    this.year = this.dateHelper.currentYear();
    this.month = this.dateHelper.currentMonth();
  }

  ngOnInit(): void {
    this.attendanceService.getHolidays().subscribe((res: HolidaysInterfaceRequest) => {
      this.holidays = res.data;
      this.build();
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['absences']) {
      this.map = {};
      this.absences.forEach((a: StaffAbsenceInterface) => this.map[a.date] = a.type);
    }
  }

  get title(): string {
    return this.dateHelper.monthTitle(this.year, this.month);
  }

  get monthCounts(): Record<StaffAbsenceType, number> {
    const prefix: string = this.dateHelper.ymKey(this.year, this.month);
    const counts: Record<StaffAbsenceType, number> = {unpaid: 0, sick: 0, vacation: 0};
    Object.keys(this.map).filter((d: string) => d.startsWith(prefix)).forEach((d: string) => counts[this.map[d]]++);
    return counts;
  }

  shift(step: number): void {
    const next = this.dateHelper.shiftMonth(this.year, this.month, step);
    this.year = next.year;
    this.month = next.month;
    this.build();
  }

  build(): void {
    this.weeks = this.dateHelper.calendarWeeks(this.year, this.month, this.holidays);
  }

  typeClass(day: CalendarDayInterface): string {
    const type: StaffAbsenceType | undefined = this.map[day.date];
    return this.types.find(t => t.slug === type)?.cls ?? '';
  }

  isOff(day: CalendarDayInterface): boolean {
    return day.weekday > 5 || day.holiday !== null || (this.startDate !== '' && day.date < this.startDate);
  }

  openDay(day: CalendarDayInterface): void {
    if (this.startDate !== '' && day.date < this.startDate) {
      return;
    }
    this.modalDay = day;
    this.modalType = this.map[day.date] ?? null;
    this.modalError = '';
    this.modal = true;
  }

  closeModal(): void {
    this.modal = false;
  }

  save(type: StaffAbsenceType | null): void {
    if (this.userId === null || this.modalDay === null) {
      return;
    }
    this.modalPending = true;
    this.modalError = '';
    this.staffService.setAbsence(this.userId, this.modalDay.date, type).pipe(finalize(() => this.modalPending = false)).subscribe((res: ApiResponseInterface) => {
      if (!res.success) {
        this.modalError = res.message;
        return;
      }
      if (res.message) {
        this.mainService.showToast(res.message);
      }
      this.modal = false;
      this.changed.emit();
    });
  }
}
