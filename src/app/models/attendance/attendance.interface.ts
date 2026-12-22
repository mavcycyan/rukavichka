import {ApiDataResponseInterface} from "../api/api-response.interface";

export type AttendanceStatus = 'present' | 'absent' | 'absent_no_reason';

export interface AttendanceInterface {
  id: number,
  student_id: number,
  date: string,
  status: AttendanceStatus,
  note: string
}

export interface HolidayInterface {
  date: string,
  name: string
}

export interface CalendarDayInterface {
  date: string,
  day: number,
  weekday: number,
  isToday: boolean,
  isFuture: boolean,
  holiday: HolidayInterface | null
}

export type AttendanceListInterfaceRequest = ApiDataResponseInterface<AttendanceInterface[]>;
export type AttendanceInterfaceRequest = ApiDataResponseInterface<AttendanceInterface | null>;
export type HolidayInterfaceRequest = ApiDataResponseInterface<HolidayInterface>;
export type HolidaysInterfaceRequest = ApiDataResponseInterface<HolidayInterface[]>;
