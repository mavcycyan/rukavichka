import {Injectable} from '@angular/core';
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
import {MockDbInterface, MockDbService} from "../mock/mock-db.service";

@Injectable({
  providedIn: 'root'
})
export class InventoryService {

  conditions: Array<{slug: InventoryCondition, name: string, color: string}> = [
    {slug: 'new', name: 'Новий', color: 'green'},
    {slug: 'good', name: 'Задовільний', color: 'yellow'},
    {slug: 'service', name: 'Потребує обслуговування', color: 'orange'},
    {slug: 'replace', name: 'Потребує заміни', color: 'red'}
  ];

  constructor(private mockDb: MockDbService) { }

  getCategories(): Observable<InventoryCategoriesInterfaceRequest> {
    return this.mockDb.query((db: MockDbInterface) => ({
      success: true,
      message: '',
      data: db.inventory_categories.map((c: InventoryCategoryInterface) => this.withStats(db, c))
    }));
  }

  getCategory(id: number): Observable<InventoryCategoryInterfaceRequest> {
    return this.mockDb.query((db: MockDbInterface) => {
      const category: InventoryCategoryInterface | undefined = db.inventory_categories.find((c: InventoryCategoryInterface) => c.id === id);
      return {
        success: category !== undefined,
        message: (category === undefined) ? 'Категорію не знайдено' : '',
        data: category ? this.withStats(db, category) : {} as InventoryCategoryInterface
      };
    });
  }

  saveCategory(data: Partial<InventoryCategoryInterface>, id: number | null = null): Observable<InventoryCategoryInterfaceRequest> {
    return this.mockDb.mutate((db: MockDbInterface) => {
      const {total, conditions, ...rest} = data;
      let category: InventoryCategoryInterface | undefined;
      if (id !== null) {
        category = db.inventory_categories.find((c: InventoryCategoryInterface) => c.id === id);
        if (category !== undefined) {
          Object.assign(category, rest);
        }
      } else {
        category = {name: '', icon: '🥊', description: '', ...rest, id: this.mockDb.nextId(db, 'inventory_categories')} as InventoryCategoryInterface;
        db.inventory_categories.push(category);
      }
      return {
        success: category !== undefined,
        message: (category !== undefined) ? 'Категорію збережено' : 'Категорію не знайдено',
        data: category ? this.withStats(db, category) : {} as InventoryCategoryInterface
      };
    });
  }

  removeCategory(id: number): Observable<ApiResponseInterface> {
    return this.mockDb.mutate((db: MockDbInterface) => {
      db.inventory_categories = db.inventory_categories.filter((c: InventoryCategoryInterface) => c.id !== id);
      db.inventory_items = db.inventory_items.filter((i: InventoryItemInterface) => i.category_id !== id);
      return {success: true, message: 'Категорію видалено'};
    });
  }

  getItems(categoryId: number): Observable<InventoryItemsInterfaceRequest> {
    return this.mockDb.query((db: MockDbInterface) => ({
      success: true,
      message: '',
      data: db.inventory_items
        .filter((i: InventoryItemInterface) => i.category_id === categoryId)
        .sort((a: InventoryItemInterface, b: InventoryItemInterface) => a.number.localeCompare(b.number, 'uk'))
    }));
  }

  saveItem(data: Partial<InventoryItemInterface>, id: number | null = null): Observable<InventoryItemInterfaceRequest> {
    return this.mockDb.mutate((db: MockDbInterface) => {
      let item: InventoryItemInterface | undefined;
      if (id !== null) {
        item = db.inventory_items.find((i: InventoryItemInterface) => i.id === id);
        if (item !== undefined) {
          Object.assign(item, data);
        }
      } else {
        item = {name: '', number: '', manufacturer: '', condition: 'new', note: '', ...data, id: this.mockDb.nextId(db, 'inventory_items')} as InventoryItemInterface;
        db.inventory_items.push(item);
      }
      return {
        success: item !== undefined,
        message: (item !== undefined) ? 'Збережено' : 'Елемент не знайдено',
        data: item ?? {} as InventoryItemInterface
      };
    });
  }

  removeItem(id: number): Observable<ApiResponseInterface> {
    return this.mockDb.mutate((db: MockDbInterface) => {
      db.inventory_items = db.inventory_items.filter((i: InventoryItemInterface) => i.id !== id);
      return {success: true, message: 'Елемент видалено'};
    });
  }

  private withStats(db: MockDbInterface, category: InventoryCategoryInterface): InventoryCategoryInterface {
    const items: InventoryItemInterface[] = db.inventory_items.filter((i: InventoryItemInterface) => i.category_id === category.id);
    const conditions: Record<InventoryCondition, number> = {new: 0, good: 0, service: 0, replace: 0};
    items.forEach((i: InventoryItemInterface) => conditions[i.condition]++);
    return {...category, total: items.length, conditions};
  }
}
