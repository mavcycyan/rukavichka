import {ChangeDetectionStrategy, Component, ElementRef, OnDestroy, OnInit, ViewChild} from '@angular/core';
import {finalize, forkJoin, Subscription} from "rxjs";
import {FormControl, FormGroup, Validators} from "@angular/forms";
import {
  PaymentCellInterface,
  PaymentInterfaceRequest,
  PaymentRowInterface,
  PaymentRowsInterfaceRequest
} from "../../../../models/payments/payment.interface";
import {GroupInterface, GroupsInterfaceRequest} from "../../../../models/groups/group.interface";
import {UserInterface, UserInterfaceRequest} from "../../../../models/auth/user.interface";
import {PaymentsService} from "../../../../services/payments/payments.service";
import {GroupsService} from "../../../../services/groups/groups.service";
import {UserService} from "../../../../services/auth/user.service";
import {MainService} from "../../../../services/main/main.service";
import {DateHelperService} from "../../../../services/helper/date-helper.service";

@Component({
  selector: 'app-students-payments',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './students-payments.component.html',
  styleUrls: ['./students-payments.component.scss']
})
export class StudentsPaymentsComponent implements OnInit, OnDestroy {
  @ViewChild('tblWrap') tblWrap!: ElementRef<HTMLElement>;

  rows: PaymentRowInterface[] = [];
  groups: GroupInterface[] = [];
  selectedYear: number;
  groupId: number | null = null;
  search: string = '';
  currentMonthIndex: number;

  payModal: boolean = false;
  payModalPending: boolean = false;
  payCell: PaymentCellInterface | null = null;
  payRow: PaymentRowInterface | null = null;
  form: FormGroup = new FormGroup({
    paid: new FormControl(0, [Validators.required, Validators.min(0)]),
    required: new FormControl(0, [Validators.required, Validators.min(0)])
  });

  studentModal: boolean = false;
  student: UserInterface | null = null;
  studentGroup: GroupInterface | null = null;

  private sub$: Subscription = new Subscription();

  constructor(private paymentsService: PaymentsService,
              private groupsService: GroupsService,
              private userService: UserService,
              private mainService: MainService,
              public dateHelper: DateHelperService) {
    this.selectedYear = this.dateHelper.currentYear();
    this.currentMonthIndex = this.dateHelper.currentMonthIndex();
  }

  ngOnInit(): void {
    this.mainService.setPreloaderState(true);
    forkJoin([
      this.groupsService.getList('students'),
      this.paymentsService.getRows({year: this.selectedYear})
    ]).subscribe(([groups, rows]: [GroupsInterfaceRequest, PaymentRowsInterfaceRequest]) => {
      this.groups = groups.data;
      this.rows = rows.data;
      this.mainService.setPreloaderState(false);
      this.scrollToCurrent();
    });
  }

  dataLoad(preloader: boolean = false): void {
    if (preloader) {
      this.mainService.setPreloaderState(true);
    }
    this.sub$.unsubscribe();
    this.sub$ = this.paymentsService.getRows({year: this.selectedYear, group_id: this.groupId, search: this.search})
      .subscribe((data: PaymentRowsInterfaceRequest) => {
        this.rows = data.data;
        this.mainService.setPreloaderState(false);
      });
  }

  changeYear(step: number): void {
    this.selectedYear += step;
    this.dataLoad(true);
    this.scrollToCurrent();
  }

  isCurrent(month: number): boolean {
    return this.dateHelper.monthIndex(this.selectedYear, month) === this.currentMonthIndex;
  }

  monthTotal(monthIdx: number): {paid: number, required: number} {
    return this.rows.reduce((acc, row: PaymentRowInterface) => {
      const cell: PaymentCellInterface = row.cells[monthIdx];
      if (cell.state !== 'none' && cell.state !== 'future') {
        acc.paid += cell.paid;
        acc.required += cell.required;
      }
      return acc;
    }, {paid: 0, required: 0});
  }

  get totalDebt(): number {
    return this.rows.reduce((sum: number, row: PaymentRowInterface) => sum + row.debt, 0);
  }

  get debtorsCount(): number {
    return this.rows.filter((row: PaymentRowInterface) => row.debt > 0).length;
  }

  openPay(row: PaymentRowInterface, cell: PaymentCellInterface): void {
    this.payRow = row;
    this.payCell = cell;
    this.form.setValue({paid: cell.paid, required: cell.required});
    this.payModal = true;
  }

  closePay(): void {
    this.payModal = false;
  }

  setPaid(value: number): void {
    this.form.controls['paid'].setValue(value);
  }

  submitPay(): void {
    if (this.form.invalid || this.payCell === null) {
      this.form.markAllAsTouched();
      return;
    }
    this.payModalPending = true;
    this.paymentsService.save({
      student_id: this.payCell.student_id,
      year: this.payCell.year,
      month: this.payCell.month,
      paid: Number(this.form.value.paid),
      required: Number(this.form.value.required)
    }).pipe(finalize(() => this.payModalPending = false)).subscribe((res: PaymentInterfaceRequest) => {
      this.payModal = false;
      this.mainService.showToast(res.message);
      this.dataLoad();
    });
  }

  openStudent(row: PaymentRowInterface): void {
    this.studentModal = true;
    this.student = null;
    this.userService.getOne(row.student_id).subscribe((res: UserInterfaceRequest) => {
      this.student = res.data;
      this.studentGroup = this.groups.find((g: GroupInterface) => g.id === res.data.group_id) ?? null;
    });
  }

  closeStudent(): void {
    this.studentModal = false;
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
