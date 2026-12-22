import {Injectable} from '@angular/core';
import {HttpClient} from "@angular/common/http";
import {Observable} from "rxjs";
import {PaymentInterfaceRequest, PaymentRowsInterfaceRequest} from "../../models/payments/payment.interface";
import {HttpHelperService} from "../helper/http-helper.service";
import {globals} from "../../../globals/globals";

export interface PaymentsParams {
  year: number,
  group_id?: number | null,
  search?: string,
  student_id?: number | null
}

@Injectable({
  providedIn: 'root'
})
export class PaymentsService {

  private url: string = `${globals.api_url}/api/payments`;

  constructor(private httpClient: HttpClient,
              private httpHelper: HttpHelperService) { }

  getRows(params: PaymentsParams): Observable<PaymentRowsInterfaceRequest> {
    return this.httpClient.get<PaymentRowsInterfaceRequest>(this.url, {params: this.httpHelper.params({...params})});
  }

  save(data: {student_id: number, year: number, month: number, paid: number, required: number}): Observable<PaymentInterfaceRequest> {
    return this.httpClient.put<PaymentInterfaceRequest>(this.url, data);
  }
}
