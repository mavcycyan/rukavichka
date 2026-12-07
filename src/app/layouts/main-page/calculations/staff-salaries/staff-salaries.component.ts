import {ChangeDetectionStrategy, Component, ElementRef, OnDestroy, OnInit, ViewChild} from '@angular/core';
import {Subscription} from "rxjs";
import {SalaryCellInterface, StaffRowInterface, StaffRowsInterfaceRequest} from "../../../../models/staff/staff.interface";
import {StaffService} from "../../../../services/staff/staff.service";
import {MainService} from "../../../../services/main/main.service";
import {DateHelperService} from "../../../../services/helper/date-helper.service";

@Component({
  selector: 'app-staff-salaries',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './staff-salaries.component.html',
  styleUrls: ['./staff-salaries.component.scss']
})
export class StaffSalariesComponent implements OnInit, OnDestroy {
  @ViewChild('tblWrap') tblWrap!: ElementRef<HTMLElement>;

  rows: StaffRowInterface[] = [];
  selectedYear: number;
  search: string = '';
  currentMonthIndex: number;

  private sub$: Subscription = new Subscription();

  constructor(private staffService: StaffService,
              private mainService: MainService,
              public dateHelper: DateHelperService) {
    this.selectedYear = this.dateHelper.currentYear();
    this.currentMonthIndex = this.dateHelper.currentMonthIndex();
  }

  ngOnInit(): void {
    this.dataLoad(true);
    this.scrollToCurrent();
  }

  dataLoad(preloader: boolean = false): void {
    if (preloader) {
      this.mainService.setPreloaderState(true);
    }
    this.sub$.unsubscribe();
    this.sub$ = this.staffService.getRows(this.selectedYear, this.search).subscribe((data: StaffRowsInterfaceRequest) => {
      this.rows = data.data;
      this.mainService.setPreloaderState(false);
      this.scrollToCurrent();
    });
  }

  changeYear(step: number): void {
    this.selectedYear += step;
    this.dataLoad(true);
  }

  isCurrent(month: number): boolean {
    return this.dateHelper.monthIndex(this.selectedYear, month) === this.currentMonthIndex;
  }

  get needRenewal(): StaffRowInterface[] {
    return this.rows.filter((r: StaffRowInterface) => r.needs_leave_renewal);
  }

  monthTotal(index: number): {actual: number, expected: number} {
    return this.rows.reduce((acc, row: StaffRowInterface) => {
      const cell: SalaryCellInterface = row.cells[index];
      acc.actual += cell.actual;
      acc.expected += cell.expected;
      return acc;
    }, {actual: 0, expected: 0});
  }

  scrollToCurrent(): void {
    setTimeout(() => {
      const wrap: HTMLElement | undefined = this.tblWrap?.nativeElement;
      const current: HTMLElement | null = wrap?.querySelector('thead th.current') ?? null;
      if (wrap && current) {
        wrap.scrollLeft = Math.max(0, current.offsetLeft - wrap.clientWidth + current.offsetWidth + 20);
      }
    });
  }

  ngOnDestroy(): void {
    this.sub$.unsubscribe();
  }
}
