import {Injectable} from '@angular/core';
import {HttpClient} from "@angular/common/http";
import {Observable} from "rxjs";
import {
  InventoryCategoriesInterfaceRequest,
  InventoryCategoryInterface,
  InventoryCategoryInterfaceRequest,
  InventoryCondition,
  InventoryItemInterface,
  InventoryItemInterfaceRequest,
  InventoryItemsInterfaceRequest
} from "../../models/inventory/inventory.interface";
import {ApiResponseInterface} from "../../models/api/api-response.interface";
import {HttpHelperService} from "../helper/http-helper.service";
import {globals} from "../../../globals/globals";

@Injectable({
  providedIn: 'root'
})
export class InventoryService {

  private url: string = `${globals.api_url}/api/inventory`;

  conditions: Array<{slug: InventoryCondition, name: string, color: string}> = [
    {slug: 'new', name: 'Новий', color: 'green'},
    {slug: 'good', name: 'Задовільний', color: 'yellow'},
    {slug: 'service', name: 'Потребує обслуговування', color: 'orange'},
    {slug: 'replace', name: 'Потребує заміни', color: 'red'}
  ];

  constructor(private httpClient: HttpClient,
              private httpHelper: HttpHelperService) { }

  getCategories(): Observable<InventoryCategoriesInterfaceRequest> {
    return this.httpClient.get<InventoryCategoriesInterfaceRequest>(`${this.url}/categories`);
  }

  getCategory(id: number): Observable<InventoryCategoryInterfaceRequest> {
    return this.httpClient.get<InventoryCategoryInterfaceRequest>(`${this.url}/categories/${id}`)
      .pipe(this.httpHelper.unavailableAs({} as InventoryCategoryInterface));
  }

  saveCategory(data: Partial<InventoryCategoryInterface>, id: number | null = null): Observable<InventoryCategoryInterfaceRequest> {
    if (id === null) {
      return this.httpClient.post<InventoryCategoryInterfaceRequest>(`${this.url}/categories`, data);
    }
    return this.httpClient.put<InventoryCategoryInterfaceRequest>(`${this.url}/categories/${id}`, data);
  }

  removeCategory(id: number): Observable<ApiResponseInterface> {
    return this.httpClient.delete<ApiResponseInterface>(`${this.url}/categories/${id}`);
  }

  getItems(categoryId: number): Observable<InventoryItemsInterfaceRequest> {
    return this.httpClient.get<InventoryItemsInterfaceRequest>(`${this.url}/categories/${categoryId}/items`)
      .pipe(this.httpHelper.unavailableAs([] as InventoryItemInterface[]));
  }

  saveItem(data: Partial<InventoryItemInterface>, id: number | null = null): Observable<InventoryItemInterfaceRequest> {
    if (id === null) {
      return this.httpClient.post<InventoryItemInterfaceRequest>(`${this.url}/items`, data);
    }
    return this.httpClient.put<InventoryItemInterfaceRequest>(`${this.url}/items/${id}`, data);
  }

  removeItem(id: number): Observable<ApiResponseInterface> {
    return this.httpClient.delete<ApiResponseInterface>(`${this.url}/items/${id}`);
  }
}
