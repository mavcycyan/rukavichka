import {Injectable} from '@angular/core';
import {HttpClient} from "@angular/common/http";
import {Observable} from "rxjs";
import {GroupInterface, GroupInterfaceRequest, GroupsInterfaceRequest} from "../../models/groups/group.interface";
import {HttpHelperService} from "../helper/http-helper.service";
import {globals} from "../../../globals/globals";

@Injectable({
  providedIn: 'root'
})
export class GroupsService {

  private url: string = `${globals.api_url}/api/groups`;

  constructor(private httpClient: HttpClient,
              private httpHelper: HttpHelperService) { }

  getList(type: 'students' | 'staff' | null = null): Observable<GroupsInterfaceRequest> {
    return this.httpClient.get<GroupsInterfaceRequest>(this.url, {params: this.httpHelper.params({type})});
  }

  getOne(id: number): Observable<GroupInterfaceRequest> {
    return this.httpClient.get<GroupInterfaceRequest>(`${this.url}/${id}`)
      .pipe(this.httpHelper.unavailableAs({} as GroupInterface));
  }

  save(data: Partial<GroupInterface>): Observable<GroupInterfaceRequest> {
    return this.httpClient.post<GroupInterfaceRequest>(this.url, data);
  }

  update(id: number, data: Partial<GroupInterface>): Observable<GroupInterfaceRequest> {
    return this.httpClient.put<GroupInterfaceRequest>(`${this.url}/${id}`, data);
  }
}
