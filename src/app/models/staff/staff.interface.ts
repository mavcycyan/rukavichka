import {ApiDataResponseInterface} from "../api/api-response.interface";
import {UserInterface} from "../auth/user.interface";

export type StaffAbsenceType = 'unpaid' | 'sick' | 'vacation';

export interface StaffAbsenceInterface {
  id: number,
  user_id: number,
  date: string,
  type: StaffAbsenceType
}

export type SalaryCellState = 'none' | 'fixed' | 'current' | 'future';

export interface SalaryCellInterface {
  year: number,
  month: number,
  expected: number,
  actual: number,
  working_days: number,
  unpaid_days: number,
  sick_days: number,
  vacation_days: number,
  state: SalaryCellState
}

export interface StaffRowInterface {
  user: UserInterface,
  cells: SalaryCellInterface[],
  current_salary: number,
  needs_leave_renewal: boolean
}

export interface StaffCardInterface {
  user: UserInterface,
  current_salary: number,
  needs_leave_renewal: boolean,
  work_year_start: string | null,
  absences: StaffAbsenceInterface[],
  cells: SalaryCellInterface[]
}

export type StaffRowsInterfaceRequest = ApiDataResponseInterface<StaffRowInterface[]>;
export type StaffCardInterfaceRequest = ApiDataResponseInterface<StaffCardInterface>;
