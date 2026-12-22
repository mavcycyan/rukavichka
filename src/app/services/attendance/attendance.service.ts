import {Injectable} from '@angular/core';
import {HttpClient} from "@angular/common/http";
import {map, Observable, shareReplay} from "rxjs";
import {
  AttendanceInterfaceRequest,
  AttendanceListInterfaceRequest,
  AttendanceStatus,
  HolidaysInterfaceRequest
} from "../../models/attendance/attendance.interface";
import {ApiDataResponseInterface} from "../../models/api/api-response.interface";
import {HttpHelperService} from "../helper/http-helper.service";
import {globals} from "../../../globals/globals";

@Injectable({
  providedIn: 'root'
})
export class AttendanceService {

  private url: string = `${globals.api_url}/api/attendance`;
  private holidays$: Observable<HolidaysInterfaceRequest>;

  constructor(private httpClient: HttpClient,
              private httpHelper: HttpHelperService) {
    this.holidays$ = this.httpClient.get<HolidaysInterfaceRequest>(`${globals.api_url}/api/holidays`).pipe(shareReplay(1));
  }

  getMonth(studentId: number, year: number, month: number): Observable<AttendanceListInterfaceRequest> {
    return this.httpClient.get<AttendanceListInterfaceRequest>(this.url, {
      params: this.httpHelper.params({student_id: studentId, year, month})
    });
  }

  getMonthStats(year: number, month: number): Observable<Record<number, Record<AttendanceStatus, number>>> {
    return this.httpClient.get<ApiDataResponseInterface<Record<number, Record<AttendanceStatus, number>>>>(`${this.url}/stats`, {
      params: this.httpHelper.params({year, month})
    }).pipe(
      map((res: ApiDataResponseInterface<Record<number, Record<AttendanceStatus, number>>>) => res.data)
    );
  }

  mark(studentId: number, date: string, status: AttendanceStatus | null, note: string = ''): Observable<AttendanceInterfaceRequest> {
    return this.httpClient.put<AttendanceInterfaceRequest>(this.url, {student_id: studentId, date, status, note});
  }

  getHolidays(): Observable<HolidaysInterfaceRequest> {
    return this.holidays$;
  }
}
