import {ApiDataResponseInterface} from "../api/api-response.interface";

export type RoleId = 1 | 2 | 3 | 4 | 5 | 6;

export interface SalaryHistoryInterface {
  from: string,
  amount: number
}

export interface UserInterface {
  id: number,
  name: string,
  login: string,
  password?: string,
  role_id: RoleId,
  group_id: number | null,
  birthday: string,
  phone: string,
  address: string,
  email: string,
  inactive: number,
  start_date?: string,

  parent_name?: string,
  parent_phone?: string,
  monthly_fee?: number | null,
  fee_note?: string,
  trainer_notes?: string,

  position?: string,
  salary_history?: SalaryHistoryInterface[],
  sick_days_per_year?: number,
  vacation_days_per_year?: number,
  sick_days_left?: number,
  vacation_days_left?: number,
  leave_renewed_at?: string
}

export type UserInterfaceRequest = ApiDataResponseInterface<UserInterface>;
export type UsersInterfaceRequest = ApiDataResponseInterface<UserInterface[]>;
