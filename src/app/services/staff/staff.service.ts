import {Injectable} from '@angular/core';
import {HttpClient} from "@angular/common/http";
import {Observable} from "rxjs";
import {
  StaffAbsenceType,
  StaffCardInterface,
  StaffCardInterfaceRequest,
  StaffRowsInterfaceRequest
} from "../../models/staff/staff.interface";
import {ApiResponseInterface} from "../../models/api/api-response.interface";
import {HttpHelperService} from "../helper/http-helper.service";
import {globals} from "../../../globals/globals";

@Injectable({
  providedIn: 'root'
})
export class StaffService {

  private url: string = `${globals.api_url}/api/staff`;

  constructor(private httpClient: HttpClient,
              private httpHelper: HttpHelperService) { }

  getRows(year: number, search: string = ''): Observable<StaffRowsInterfaceRequest> {
    return this.httpClient.get<StaffRowsInterfaceRequest>(this.url, {params: this.httpHelper.params({year, search})});
  }

  getCard(id: number, year: number): Observable<StaffCardInterfaceRequest> {
    return this.httpClient.get<StaffCardInterfaceRequest>(`${this.url}/${id}`, {params: this.httpHelper.params({year})})
      .pipe(this.httpHelper.unavailableAs({} as StaffCardInterface));
  }

  setAbsence(userId: number, date: string, type: StaffAbsenceType | null): Observable<ApiResponseInterface> {
    return this.httpClient.put<ApiResponseInterface>(`${this.url}/${userId}/absences`, {date, type});
  }

  renewLeave(userId: number): Observable<ApiResponseInterface> {
    return this.httpClient.post<ApiResponseInterface>(`${this.url}/${userId}/renew-leave`, {});
  }
}
