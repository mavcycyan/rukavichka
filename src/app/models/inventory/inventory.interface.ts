import {ApiDataResponseInterface} from "../api/api-response.interface";

export type InventoryCondition = 'new' | 'good' | 'service' | 'replace';

export interface InventoryCategoryInterface {
  id: number,
  name: string,
  icon: string,
  description: string,
  total?: number,
  conditions?: Record<InventoryCondition, number>
}

export interface InventoryItemInterface {
  id: number,
  category_id: number,
  name: string,
  number: string,
  manufacturer: string,
  condition: InventoryCondition,
  note: string
}

export type InventoryCategoriesInterfaceRequest = ApiDataResponseInterface<InventoryCategoryInterface[]>;
export type InventoryCategoryInterfaceRequest = ApiDataResponseInterface<InventoryCategoryInterface>;
export type InventoryItemsInterfaceRequest = ApiDataResponseInterface<InventoryItemInterface[]>;
export type InventoryItemInterfaceRequest = ApiDataResponseInterface<InventoryItemInterface>;
