import {Injectable} from '@angular/core';
import {Router} from "@angular/router";
import {Observable} from "rxjs";
import {
  SalaryHistoryInterface,
  UserInterface,
  UserInterfaceRequest,
  UsersInterfaceRequest
} from "../../models/auth/user.interface";
import {GroupInterface} from "../../models/groups/group.interface";
import {MockDbInterface, MockDbService} from "../mock/mock-db.service";
import {DateHelperService} from "../helper/date-helper.service";

export interface UsersListParams {
  role_ids?: number[],
  group_id?: number | null,
  search?: string,
  trainer_id?: number | null,
  with_inactive?: boolean
}

export interface UserSavePayload extends Partial<UserInterface> {
  salary?: number | null,
  salary_from?: string | null
}

@Injectable({
  providedIn: 'root'
})
export class UserService {

  constructor(private mockDb: MockDbService,
              private dateHelper: DateHelperService,
              private router: Router) { }

  getList(params: UsersListParams = {}): Observable<UsersInterfaceRequest> {
    return this.mockDb.query((db: MockDbInterface) => {
      let list: UserInterface[] = db.users;
      if (params.role_ids !== undefined && params.role_ids.length > 0) {
        list = list.filter((u: UserInterface) => params.role_ids!.includes(u.role_id));
      }
      if (params.group_id !== undefined && params.group_id !== null) {
        list = list.filter((u: UserInterface) => u.group_id === params.group_id);
      }
      if (params.trainer_id !== undefined && params.trainer_id !== null) {
        const groupIds: number[] = db.groups
          .filter((g: GroupInterface) => g.trainer_ids.includes(params.trainer_id!))
          .map((g: GroupInterface) => g.id);
        list = list.filter((u: UserInterface) => u.group_id !== null && groupIds.includes(u.group_id));
      }
      if (!params.with_inactive) {
        list = list.filter((u: UserInterface) => u.inactive === 0);
      }
      if (params.search !== undefined && params.search.trim() !== '') {
        const search: string = params.search.trim().toLowerCase();
        list = list.filter((u: UserInterface) => u.name.toLowerCase().includes(search));
      }
      list = [...list].sort((a: UserInterface, b: UserInterface) => a.name.localeCompare(b.name, 'uk'));
      return {success: true, message: '', data: list.map((u: UserInterface) => this.hidePassword(u)), all_items: list.length};
    });
  }

  getOne(id: number): Observable<UserInterfaceRequest> {
    return this.mockDb.query((db: MockDbInterface) => {
      const user: UserInterface | undefined = db.users.find((u: UserInterface) => u.id === id);
      return {
        success: user !== undefined,
        message: (user === undefined) ? 'Користувача не знайдено' : '',
        data: this.hidePassword(user ?? {} as UserInterface)
      };
    });
  }

  getTrainers(): Observable<UsersInterfaceRequest> {
    return this.getList({role_ids: [3]});
  }

  save(payload: UserSavePayload): Observable<UserInterfaceRequest> {
    return this.mockDb.mutate((db: MockDbInterface) => {
      const loginError: string | null = this.checkLogin(db, payload.login ?? '', null);
      if (loginError !== null) {
        return {success: false, message: loginError, data: {} as UserInterface};
      }
      const {salary, salary_from, ...data} = payload;
      const user: UserInterface = {
        ...data,
        id: this.mockDb.nextId(db, 'users'),
        inactive: 0
      } as UserInterface;
      if (this.isStaff(user)) {
        const start: string = user.start_date || this.dateHelper.today();
        user.start_date = start;
        user.salary_history = [{from: start.substring(0, 7), amount: Number(salary ?? 0)}];
        user.sick_days_left = user.sick_days_per_year ?? 0;
        user.vacation_days_left = user.vacation_days_per_year ?? 0;
        user.leave_renewed_at = start;
      }
      db.users.push(user);
      return {success: true, message: 'Користувача створено', data: this.hidePassword(user)};
    });
  }

  update(id: number, payload: UserSavePayload): Observable<UserInterfaceRequest> {
    return this.mockDb.mutate((db: MockDbInterface) => {
      const user: UserInterface | undefined = db.users.find((u: UserInterface) => u.id === id);
      if (user === undefined) {
        return {success: false, message: 'Користувача не знайдено', data: {} as UserInterface};
      }
      const loginError: string | null = this.checkLogin(db, payload.login ?? '', id);
      if (loginError !== null) {
        return {success: false, message: loginError, data: {} as UserInterface};
      }
      const {salary, salary_from, password, ...data} = payload;
      Object.assign(user, data);
      if (password !== undefined && password !== '') {
        user.password = password;
      }
      if (this.isStaff(user) && salary !== undefined && salary !== null && salary_from) {
        user.salary_history = this.applySalary(user.salary_history ?? [], Number(salary), salary_from);
      }
      return {success: true, message: 'Зміни збережено', data: this.hidePassword(user)};
    });
  }

  updateTrainerNotes(id: number, notes: string): Observable<UserInterfaceRequest> {
    return this.update(id, {trainer_notes: notes});
  }

  setActivity(id: number, inactive: number): Observable<UserInterfaceRequest> {
    return this.update(id, {inactive});
  }

  applySalary(history: SalaryHistoryInterface[], amount: number, from: string): SalaryHistoryInterface[] {
    const result: SalaryHistoryInterface[] = history
      .filter((h: SalaryHistoryInterface) => h.from < from)
      .sort((a: SalaryHistoryInterface, b: SalaryHistoryInterface) => a.from.localeCompare(b.from));
    const last: SalaryHistoryInterface | undefined = result[result.length - 1];
    if (last === undefined || last.amount !== amount) {
      result.push({from, amount});
    }
    return result;
  }

  salaryFor(history: SalaryHistoryInterface[] = [], ymKey: string): number {
    const sorted: SalaryHistoryInterface[] = [...history].sort((a, b) => a.from.localeCompare(b.from));
    let amount: number = 0;
    sorted.forEach((h: SalaryHistoryInterface) => {
      if (h.from <= ymKey) {
        amount = h.amount;
      }
    });
    return amount;
  }

  isStaff(user: Partial<UserInterface>): boolean {
    return user.role_id !== undefined && [2, 3, 5, 6].includes(user.role_id);
  }

  redirectSuccess(id: number): void {
    this.router.navigate(['/', 'users', id]);
  }

  private checkLogin(db: MockDbInterface, login: string, id: number | null): string | null {
    if (login.trim() === '') {
      return null;
    }
    const exists: boolean = db.users.some((u: UserInterface) => u.login === login.trim() && u.id !== id);
    return exists ? 'Такий логін уже зайнятий' : null;
  }

  private hidePassword(user: UserInterface): UserInterface {
    const {password, ...rest} = user;
    return rest as UserInterface;
  }
}
