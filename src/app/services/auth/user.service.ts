import {Injectable} from '@angular/core';
import {HttpClient} from "@angular/common/http";
import {Router} from "@angular/router";
import {Observable} from "rxjs";
import {
  SalaryHistoryInterface,
  UserInterface,
  UserInterfaceRequest,
  UsersInterfaceRequest
} from "../../models/auth/user.interface";
import {HttpHelperService} from "../helper/http-helper.service";
import {globals} from "../../../globals/globals";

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

  private url: string = `${globals.api_url}/api/users`;

  constructor(private httpClient: HttpClient,
              private httpHelper: HttpHelperService,
              private router: Router) { }

  getList(params: UsersListParams = {}): Observable<UsersInterfaceRequest> {
    return this.httpClient.get<UsersInterfaceRequest>(this.url, {
      params: this.httpHelper.params({...params, with_inactive: params.with_inactive ? 1 : null})
    });
  }

  getOne(id: number): Observable<UserInterfaceRequest> {
    return this.httpClient.get<UserInterfaceRequest>(`${this.url}/${id}`)
      .pipe(this.httpHelper.unavailableAs({} as UserInterface));
  }

  getTrainers(): Observable<UsersInterfaceRequest> {
    return this.getList({role_ids: [3]});
  }

  save(payload: UserSavePayload): Observable<UserInterfaceRequest> {
    return this.httpClient.post<UserInterfaceRequest>(this.url, payload);
  }

  update(id: number, payload: UserSavePayload): Observable<UserInterfaceRequest> {
    return this.httpClient.put<UserInterfaceRequest>(`${this.url}/${id}`, payload);
  }

  updateTrainerNotes(id: number, notes: string): Observable<UserInterfaceRequest> {
    return this.httpClient.patch<UserInterfaceRequest>(`${this.url}/${id}/notes`, {trainer_notes: notes});
  }

  setActivity(id: number, inactive: number): Observable<UserInterfaceRequest> {
    return this.httpClient.patch<UserInterfaceRequest>(`${this.url}/${id}/activity`, {inactive});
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
}
