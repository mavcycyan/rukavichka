import {ChangeDetectionStrategy, Component, OnInit} from '@angular/core';
import {forkJoin} from "rxjs";
import {RoleId, UserInterface, UserInterfaceRequest} from "../../../models/auth/user.interface";
import {GroupInterface, GroupsInterfaceRequest} from "../../../models/groups/group.interface";
import {PaymentCellInterface, PaymentRowInterface, PaymentRowsInterfaceRequest} from "../../../models/payments/payment.interface";
import {StaffRowInterface, StaffRowsInterfaceRequest} from "../../../models/staff/staff.interface";
import {InventoryCategoriesInterfaceRequest, InventoryCategoryInterface} from "../../../models/inventory/inventory.interface";
import {AuthService} from "../../../services/auth/auth.service";
import {UserService} from "../../../services/auth/user.service";
import {GroupsService} from "../../../services/groups/groups.service";
import {PaymentsService} from "../../../services/payments/payments.service";
import {StaffService} from "../../../services/staff/staff.service";
import {InventoryService} from "../../../services/inventory/inventory.service";
import {MainService} from "../../../services/main/main.service";
import {MockDbService} from "../../../services/mock/mock-db.service";
import {DateHelperService} from "../../../services/helper/date-helper.service";
import {globals} from "../../../../globals/globals";

@Component({
  selector: 'app-home-page',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './home-page.component.html',
  styleUrls: ['./home-page.component.scss']
})
export class HomePageComponent implements OnInit {
  userType: RoleId | null = null;
  name: string = '';
  today: string;
  todayWeekday: number;
  isMock: boolean = globals.use_mock;
  loaded: boolean = false;

  groups: GroupInterface[] = [];
  paymentRows: PaymentRowInterface[] = [];
  staffRows: StaffRowInterface[] = [];
  inventory: InventoryCategoryInterface[] = [];

  me: UserInterface | null = null;
  myGroup: GroupInterface | null = null;
  myPayments: PaymentCellInterface[] = [];

  constructor(private authService: AuthService,
              private userService: UserService,
              private groupsService: GroupsService,
              private paymentsService: PaymentsService,
              private staffService: StaffService,
              private inventoryService: InventoryService,
              private mainService: MainService,
              private mockDb: MockDbService,
              public dateHelper: DateHelperService) {
    this.today = this.dateHelper.today();
    const day: number = new Date().getDay();
    this.todayWeekday = (day === 0) ? 7 : day;
  }

  ngOnInit(): void {
    this.userType = this.authService.getUserType();
    const parts: string[] = this.authService.getName().split(' ');
    this.name = (parts.length === 3) ? parts[1] : this.authService.getName();
    this.mainService.setPreloaderState(true);
    if (this.userType === 4) {
      this.loadStudent();
    } else {
      this.loadManager();
    }
  }

  loadManager(): void {
    const year: number = this.dateHelper.currentYear();
    forkJoin([
      this.groupsService.getList(),
      this.paymentsService.getRows({year}),
      this.staffService.getRows(year),
      this.inventoryService.getCategories()
    ]).subscribe(([groups, payments, staff, inventory]: [GroupsInterfaceRequest, PaymentRowsInterfaceRequest, StaffRowsInterfaceRequest, InventoryCategoriesInterfaceRequest]) => {
      this.groups = groups.data;
      this.paymentRows = payments.data.filter((r: PaymentRowInterface) => r.inactive === 0);
      this.staffRows = staff.data;
      this.inventory = inventory.data;
      this.loaded = true;
      this.mainService.setPreloaderState(false);
    });
  }

  loadStudent(): void {
    const id: number | null = this.authService.getUserId();
    if (id === null) {
      return;
    }
    forkJoin([
      this.userService.getOne(id),
      this.groupsService.getList('students'),
      this.paymentsService.getRows({year: this.dateHelper.currentYear(), student_id: id})
    ]).subscribe(([user, groups, payments]: [UserInterfaceRequest, GroupsInterfaceRequest, PaymentRowsInterfaceRequest]) => {
      this.me = user.data;
      this.myGroup = groups.data.find((g: GroupInterface) => g.id === user.data.group_id) ?? null;
      this.myPayments = payments.data[0]?.cells ?? [];
      this.loaded = true;
      this.mainService.setPreloaderState(false);
    });
  }

  get studentGroups(): GroupInterface[] {
    return this.groups.filter((g: GroupInterface) => g.type === 'students');
  }

  get studentsCount(): number {
    return this.studentGroups.reduce((sum: number, g: GroupInterface) => sum + (g.members_count ?? 0), 0);
  }

  get todayGroups(): GroupInterface[] {
    return this.studentGroups.filter((g: GroupInterface) => g.schedule.includes(this.todayWeekday));
  }

  get currentMonthCells(): PaymentCellInterface[] {
    const month: number = this.dateHelper.currentMonth();
    return this.paymentRows.map((r: PaymentRowInterface) => r.cells[month - 1]).filter((c: PaymentCellInterface) => c.state !== 'none');
  }

  get monthPaid(): number {
    return this.currentMonthCells.reduce((s: number, c: PaymentCellInterface) => s + c.paid, 0);
  }

  get monthRequired(): number {
    return this.currentMonthCells.reduce((s: number, c: PaymentCellInterface) => s + c.required, 0);
  }

  get monthPercent(): number {
    return this.monthRequired ? Math.round(this.monthPaid / this.monthRequired * 100) : 0;
  }

  get unpaidThisMonth(): number {
    return this.currentMonthCells.filter((c: PaymentCellInterface) => c.state === 'red' || c.state === 'yellow').length;
  }

  get topDebtors(): PaymentRowInterface[] {
    return [...this.paymentRows].filter((r: PaymentRowInterface) => r.debt > 0).sort((a, b) => b.debt - a.debt).slice(0, 5);
  }

  get needRenewal(): StaffRowInterface[] {
    return this.staffRows.filter((r: StaffRowInterface) => r.needs_leave_renewal);
  }

  get inventoryAlerts(): InventoryCategoryInterface[] {
    return this.inventory.filter((c: InventoryCategoryInterface) => (c.conditions?.replace ?? 0) + (c.conditions?.service ?? 0) > 0)
      .sort((a, b) => (b.conditions?.replace ?? 0) - (a.conditions?.replace ?? 0));
  }

  get myDebt(): number {
    return this.myPayments.filter(c => c.state === 'red' || c.state === 'yellow').reduce((s, c) => s + c.required - c.paid, 0);
  }

  resetData(): void {
    if (!confirm('Повернути всі тестові дані до початкового стану? Усі зміни буде втрачено.')) {
      return;
    }
    this.mainService.setPreloaderState(true);
    this.mockDb.reset().subscribe(() => {
      this.mainService.showToast('Тестові дані відновлено');
      this.loadManager();
    });
  }
}
