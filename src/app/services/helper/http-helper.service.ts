import {Injectable} from '@angular/core';
import {HttpErrorResponse, HttpParams} from "@angular/common/http";
import {catchError, MonoTypeOperatorFunction, of, throwError} from "rxjs";
import {ApiDataResponseInterface} from "../../models/api/api-response.interface";

export type QueryParamValue = string | number | number[] | null | undefined;

@Injectable({
  providedIn: 'root'
})
export class HttpHelperService {

  params(values: Record<string, QueryParamValue>): HttpParams {
    let params: HttpParams = new HttpParams();
    Object.entries(values).forEach(([key, value]: [string, QueryParamValue]) => {
      const text: string = (value ?? '').toString().trim();
      if (text !== '') {
        params = params.set(key, text);
      }
    });
    return params;
  }

  unavailableAs<T>(data: T): MonoTypeOperatorFunction<ApiDataResponseInterface<T>> {
    return catchError((error: HttpErrorResponse) => {
      if (error.status === 403 || error.status === 404) {
        return of({success: false, message: error.error?.message ?? '', data});
      }
      return throwError(() => error);
    });
  }
}
