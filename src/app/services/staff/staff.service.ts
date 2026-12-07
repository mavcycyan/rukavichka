import {Injectable} from '@angular/core';
import {Observable} from "rxjs";
import {
  SalaryCellInterface,
  SalaryCellState,
  StaffAbsenceInterface,
  StaffAbsenceType,
  StaffCardInterface,
  StaffCardInterfaceRequest,
  StaffRowInterface,
  StaffRowsInterfaceRequest
} from "../../models/staff/staff.interface";
import {UserInterface} from "../../models/auth/user.interface";
import {ApiResponseInterface} from "../../models/api/api-response.interface";
import {MockDbInterface, MockDbService} from "../mock/mock-db.service";
import {DateHelperService} from "../helper/date-helper.service";
import {UserService} from "../auth/user.service";

const STAFF_ROLES: number[] = [2, 3, 5, 6];

@Injectable({
  providedIn: 'root'
})
export class StaffService {

  absenceNames: Record<StaffAbsenceType, string> = {
    unpaid: 'Відгул за свій рахунок',
    sick: 'Лікарняний',
    vacation: 'Відпустка'
  };

  constructor(private mockDb: MockDbService,
              private dateHelper: DateHelperService,
              private userService: UserService) { }

  getRows(year: number, search: string = ''): Observable<StaffRowsInterfaceRequest> {
    return this.mockDb.query((db: MockDbInterface) => {
      const rows: StaffRowInterface[] = this.staffList(db)
        .filter((u: UserInterface) => search.trim() === '' || u.name.toLowerCase().includes(search.trim().toLowerCase()))
        .map((user: UserInterface) => ({
          user,
          cells: this.buildCells(db, user, year),
          current_salary: this.currentSalary(user),
          needs_leave_renewal: this.needsLeaveRenewal(user)
        }));
      return {success: true, message: '', data: rows, all_items: rows.length};
    });
  }

  getCard(id: number, year: number): Observable<StaffCardInterfaceRequest> {
    return this.mockDb.query((db: MockDbInterface) => {
      const user: UserInterface | undefined = db.users.find((u: UserInterface) => u.id === id && STAFF_ROLES.includes(u.role_id));
      if (user === undefined) {
        return {success: false, message: 'Співробітника не знайдено', data: {} as StaffCardInterface};
      }
      const {password, ...safeUser} = user;
      return {
        success: true,
        message: '',
        data: {
          user: safeUser as UserInterface,
          current_salary: this.currentSalary(user),
          needs_leave_renewal: this.needsLeaveRenewal(user),
          work_year_start: this.dateHelper.workYearStart(user.start_date),
          absences: db.staff_absences.filter((a: StaffAbsenceInterface) => a.user_id === id),
          cells: this.buildCells(db, user, year)
        }
      };
    });
  }

  setAbsence(userId: number, date: string, type: StaffAbsenceType | null): Observable<ApiResponseInterface> {
    return this.mockDb.mutate((db: MockDbInterface) => {
      const user: UserInterface | undefined = db.users.find((u: UserInterface) => u.id === userId);
      if (user === undefined) {
        return {success: false, message: 'Співробітника не знайдено'};
      }
      const index: number = db.staff_absences.findIndex((a: StaffAbsenceInterface) => a.user_id === userId && a.date === date);
      const previous: StaffAbsenceType | null = (index > -1) ? db.staff_absences[index].type : null;
      if (previous === type) {
        return {success: true, message: ''};
      }
      const countsToBalance: boolean = !user.leave_renewed_at || date >= user.leave_renewed_at;
      if (countsToBalance && type !== null && type !== 'unpaid') {
        const left: number = (type === 'sick') ? (user.sick_days_left ?? 0) : (user.vacation_days_left ?? 0);
        if (left <= 0) {
          return {success: false, message: `${this.absenceNames[type]}: ліміт на цей робочий рік вичерпано`};
        }
      }
      if (countsToBalance) {
        this.changeBalance(user, previous, +1);
        this.changeBalance(user, type, -1);
      }
      if (type === null) {
        db.staff_absences.splice(index, 1);
      } else if (index > -1) {
        db.staff_absences[index].type = type;
      } else {
        db.staff_absences.push({id: this.mockDb.nextId(db, 'staff_absences'), user_id: userId, date, type});
      }
      return {success: true, message: (type === null) ? 'Відмітку знято' : 'Відмітку збережено'};
    });
  }

  renewLeave(userId: number): Observable<ApiResponseInterface> {
    return this.mockDb.mutate((db: MockDbInterface) => {
      const user: UserInterface | undefined = db.users.find((u: UserInterface) => u.id === userId);
      if (user === undefined) {
        return {success: false, message: 'Співробітника не знайдено'};
      }
      user.sick_days_left = user.sick_days_per_year ?? 0;
      user.vacation_days_left = user.vacation_days_per_year ?? 0;
      user.leave_renewed_at = this.dateHelper.today();
      return {success: true, message: 'Лікарняні та відпускні оновлено'};
    });
  }

  needsLeaveRenewal(user: UserInterface): boolean {
    const workYearStart: string | null = this.dateHelper.workYearStart(user.start_date);
    if (workYearStart === null || workYearStart === user.start_date) {
      return false;
    }
    return !user.leave_renewed_at || user.leave_renewed_at < workYearStart;
  }

  currentSalary(user: UserInterface): number {
    return this.userService.salaryFor(user.salary_history, this.dateHelper.ymKey(this.dateHelper.currentYear(), this.dateHelper.currentMonth()));
  }

  private staffList(db: MockDbInterface): UserInterface[] {
    return db.users
      .filter((u: UserInterface) => STAFF_ROLES.includes(u.role_id) && u.inactive === 0)
      .sort((a: UserInterface, b: UserInterface) => a.role_id - b.role_id || a.name.localeCompare(b.name, 'uk'))
      .map((u: UserInterface) => {
        const {password, ...rest} = u;
        return rest as UserInterface;
      });
  }

  private buildCells(db: MockDbInterface, user: UserInterface, year: number): SalaryCellInterface[] {
    const startIndex: number = user.start_date ? this.dateHelper.dateMonthIndex(user.start_date) : 0;
    const currentIndex: number = this.dateHelper.currentMonthIndex();
    const cells: SalaryCellInterface[] = [];
    for (let month: number = 1; month <= 12; month++) {
      const index: number = this.dateHelper.monthIndex(year, month);
      const prefix: string = this.dateHelper.ymKey(year, month);
      const absences: StaffAbsenceInterface[] = db.staff_absences.filter((a: StaffAbsenceInterface) =>
        a.user_id === user.id && a.date.startsWith(prefix)
      );
      const expected: number = this.userService.salaryFor(user.salary_history, prefix);
      const workingDays: number = this.dateHelper.workingDays(year, month, db.holidays);
      const unpaid: number = absences.filter((a: StaffAbsenceInterface) => a.type === 'unpaid').length;
      const deduction: number = (workingDays > 0) ? Math.round(expected / workingDays * unpaid) : 0;

      let state: SalaryCellState = 'future';
      if (index < startIndex) {
        state = 'none';
      } else if (index < currentIndex) {
        state = 'fixed';
      } else if (index === currentIndex) {
        state = 'current';
      }

      cells.push({
        year,
        month,
        expected: (state === 'none') ? 0 : expected,
        actual: (state === 'none') ? 0 : Math.max(expected - deduction, 0),
        working_days: workingDays,
        unpaid_days: unpaid,
        sick_days: absences.filter((a: StaffAbsenceInterface) => a.type === 'sick').length,
        vacation_days: absences.filter((a: StaffAbsenceInterface) => a.type === 'vacation').length,
        state
      });
    }
    return cells;
  }

  private changeBalance(user: UserInterface, type: StaffAbsenceType | null, delta: number): void {
    if (type === 'sick') {
      user.sick_days_left = (user.sick_days_left ?? 0) + delta;
    } else if (type === 'vacation') {
      user.vacation_days_left = (user.vacation_days_left ?? 0) + delta;
    }
  }
}
