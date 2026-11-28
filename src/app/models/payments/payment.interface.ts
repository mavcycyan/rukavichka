import {ApiDataResponseInterface} from "../api/api-response.interface";

export interface PaymentInterface {
  id: number,
  student_id: number,
  year: number,
  month: number,
  paid: number,
  required: number
}

export type PaymentCellState = 'none' | 'future' | 'red' | 'yellow' | 'green';

export interface PaymentCellInterface {
  id: number | null,
  student_id: number,
  year: number,
  month: number,
  paid: number,
  required: number,
  state: PaymentCellState
}

export interface PaymentRowInterface {
  student_id: number,
  name: string,
  group_id: number | null,
  group_name: string,
  inactive: number,
  fee_note: string,
  cells: PaymentCellInterface[],
  debt: number
}

export type PaymentRowsInterfaceRequest = ApiDataResponseInterface<PaymentRowInterface[]>;
export type PaymentInterfaceRequest = ApiDataResponseInterface<PaymentInterface>;
