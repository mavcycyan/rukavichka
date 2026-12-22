import {ChangeDetectionStrategy, Component, OnDestroy, OnInit} from '@angular/core';
import {ActivatedRoute, Params} from "@angular/router";
import {finalize, Subscription} from "rxjs";
import {StaffCardInterface, StaffCardInterfaceRequest} from "../../../../models/staff/staff.interface";
import {SalaryHistoryInterface, UserInterfaceRequest} from "../../../../models/auth/user.interface";
import {ApiResponseInterface} from "../../../../models/api/api-response.interface";
import {StaffService} from "../../../../services/staff/staff.service";
import {UserService} from "../../../../services/auth/user.service";
import {MainService} from "../../../../services/main/main.service";
import {DateHelperService} from "../../../../services/helper/date-helper.service";
import {AuthService} from "../../../../services/auth/auth.service";

@Component({
  selector: 'app-staff-card-page',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './staff-card-page.component.html',
  styleUrls: ['./staff-card-page.component.scss']
})
export class StaffCardPageComponent implements OnInit, OnDestroy {
  id: number | null = null;
  card: StaffCardInterface | null = null;
  selectedYear: number;
  isManager: boolean = false;

  salaryEdit: boolean = false;
  salaryAmount: number = 0;
  salaryFrom: string = '';
  salaryFromOptions: Array<{value: string, name: string}> = [];
  salaryPending: boolean = false;

  private sub$: Subscription = new Subscription();

  constructor(private route: ActivatedRoute,
              private staffService: StaffService,
              private userService: UserService,
              private mainService: MainService,
              private authService: AuthService,
              public dateHelper: DateHelperService) {
    this.selectedYear = this.dateHelper.currentYear();
    this.isManager = this.authService.isManager();
    for (let i: number = 0; i < 4; i++) {
      const m = this.dateHelper.shiftMonth(this.dateHelper.currentYear(), this.dateHelper.currentMonth(), i);
      this.salaryFromOptions.push({value: this.dateHelper.ymKey(m.year, m.month), name: this.dateHelper.monthTitle(m.year, m.month)});
    }
    this.salaryFrom = this.salaryFromOptions[0].value;
  }

  ngOnInit(): void {
    this.sub$ = this.route.params.subscribe((params: Params) => {
      this.id = parseInt(params['id'], 10);
      const year: string | null = this.route.snapshot.queryParamMap.get('year');
      if (year !== null) {
        this.selectedYear = parseInt(year, 10);
      }
      this.dataLoad(true);
    });
  }

  dataLoad(preloader: boolean = false): void {
    if (this.id === null) {
      return;
    }
    if (preloader) {
      this.mainService.setPreloaderState(true);
    }
    this.staffService.getCard(this.id, this.selectedYear).subscribe((res: StaffCardInterfaceRequest) => {
      this.card = res.success ? res.data : null;
      if (this.card !== null) {
        this.salaryAmount = this.card.current_salary;
      }
      this.mainService.setPreloaderState(false);
    });
  }

  changeYear(step: number): void {
    this.selectedYear += step;
    this.dataLoad();
  }

  get experience(): string {
    if (!this.card?.user.start_date) {
      return '';
    }
    const start: Date = new Date(this.card.user.start_date);
    const now: Date = new Date();
    let months: number = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
    if (now.getDate() < start.getDate()) {
      months--;
    }
    const years: number = Math.floor(months / 12);
    const rest: number = months % 12;
    return `${years} р. ${rest} міс.`;
  }

  get history(): SalaryHistoryInterface[] {
    return [...(this.card?.user.salary_history ?? [])].sort((a, b) => b.from.localeCompare(a.from));
  }

  get yearTotal(): {actual: number, expected: number} {
    return (this.card?.cells ?? []).reduce((acc, c) => {
      acc.actual += c.actual;
      acc.expected += c.expected;
      return acc;
    }, {actual: 0, expected: 0});
  }

  percent(left: number | undefined, total: number | undefined): number {
    if (!total) {
      return 0;
    }
    return Math.max(0, Math.min(100, Math.round((left ?? 0) / total * 100)));
  }

  monthFromKey(key: string): string {
    const [y, m] = key.split('-').map((v: string) => parseInt(v, 10));
    return this.dateHelper.monthTitle(y, m);
  }

  renew(): void {
    if (this.id === null) {
      return;
    }
    this.staffService.renewLeave(this.id).subscribe((res: ApiResponseInterface) => {
      this.mainService.showToast(res.message);
      this.dataLoad();
    });
  }

  saveSalary(): void {
    if (this.id === null || this.salaryAmount < 0) {
      return;
    }
    this.salaryPending = true;
    this.userService.update(this.id, {salary: Number(this.salaryAmount), salary_from: this.salaryFrom})
      .pipe(finalize(() => this.salaryPending = false))
      .subscribe((res: UserInterfaceRequest) => {
        this.salaryEdit = false;
        this.mainService.showToast(res.message);
        this.dataLoad();
      });
  }

  ngOnDestroy(): void {
    this.sub$.unsubscribe();
  }
}
