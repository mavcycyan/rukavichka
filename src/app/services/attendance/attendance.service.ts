import {Injectable} from '@angular/core';
import {Observable} from "rxjs";
import {
  AttendanceInterface,
  AttendanceInterfaceRequest,
  AttendanceListInterfaceRequest,
  AttendanceStatus,
  HolidaysInterfaceRequest
} from "../../models/attendance/attendance.interface";
import {MockDbInterface, MockDbService} from "../mock/mock-db.service";

@Injectable({
  providedIn: 'root'
})
export class AttendanceService {

  constructor(private mockDb: MockDbService) { }

  getMonth(studentId: number, year: number, month: number): Observable<AttendanceListInterfaceRequest> {
    const prefix: string = `${year}-${String(month).padStart(2, '0')}`;
    return this.mockDb.query((db: MockDbInterface) => {
      const list: AttendanceInterface[] = db.attendance.filter((a: AttendanceInterface) =>
        a.student_id === studentId && a.date.startsWith(prefix)
      );
      return {success: true, message: '', data: list};
    });
  }

  getMonthStats(year: number, month: number): Observable<Record<number, Record<AttendanceStatus, number>>> {
    const prefix: string = `${year}-${String(month).padStart(2, '0')}`;
    return this.mockDb.query((db: MockDbInterface) => {
      const stats: Record<number, Record<AttendanceStatus, number>> = {};
      db.attendance
        .filter((a: AttendanceInterface) => a.date.startsWith(prefix))
        .forEach((a: AttendanceInterface) => {
          stats[a.student_id] = stats[a.student_id] ?? {present: 0, absent: 0, absent_no_reason: 0};
          stats[a.student_id][a.status]++;
        });
      return stats;
    });
  }

  getDay(date: string): Observable<AttendanceListInterfaceRequest> {
    return this.mockDb.query((db: MockDbInterface) => ({
      success: true,
      message: '',
      data: db.attendance.filter((a: AttendanceInterface) => a.date === date)
    }));
  }

  mark(studentId: number, date: string, status: AttendanceStatus | null, note: string = ''): Observable<AttendanceInterfaceRequest> {
    return this.mockDb.mutate((db: MockDbInterface) => {
      const index: number = db.attendance.findIndex((a: AttendanceInterface) => a.student_id === studentId && a.date === date);
      if (status === null) {
        if (index > -1) {
          db.attendance.splice(index, 1);
        }
        return {success: true, message: 'Відмітку видалено', data: null};
      }
      if (index > -1) {
        db.attendance[index].status = status;
        db.attendance[index].note = note;
        return {success: true, message: 'Відмітку збережено', data: db.attendance[index]};
      }
      const item: AttendanceInterface = {id: this.mockDb.nextId(db, 'attendance'), student_id: studentId, date, status, note};
      db.attendance.push(item);
      return {success: true, message: 'Відмітку збережено', data: item};
    });
  }

  getHolidays(): Observable<HolidaysInterfaceRequest> {
    return this.mockDb.query((db: MockDbInterface) => ({success: true, message: '', data: db.holidays}));
  }
}
