import {Injectable} from '@angular/core';
import {HttpClient} from "@angular/common/http";
import {delay, forkJoin, map, Observable, of, shareReplay, switchMap, tap} from "rxjs";
import {UserInterface} from "../../models/auth/user.interface";
import {GroupInterface} from "../../models/groups/group.interface";
import {PaymentInterface} from "../../models/payments/payment.interface";
import {AttendanceInterface, HolidayInterface} from "../../models/attendance/attendance.interface";
import {StaffAbsenceInterface} from "../../models/staff/staff.interface";
import {InventoryCategoryInterface, InventoryItemInterface} from "../../models/inventory/inventory.interface";
import {globals} from "../../../globals/globals";

export interface MockDbInterface {
  users: UserInterface[],
  groups: GroupInterface[],
  payments: PaymentInterface[],
  attendance: AttendanceInterface[],
  holidays: HolidayInterface[],
  staff_absences: StaffAbsenceInterface[],
  inventory_categories: InventoryCategoryInterface[],
  inventory_items: InventoryItemInterface[]
}

type MockTable = keyof MockDbInterface;

const STORAGE_KEY: string = 'rukavichka_mock_db_v1';

@Injectable({
  providedIn: 'root'
})
export class MockDbService {

  private db: MockDbInterface | null = null;
  private loader$: Observable<MockDbInterface> | null = null;

  private files: Record<MockTable, string> = {
    users: 'users',
    groups: 'groups',
    payments: 'payments',
    attendance: 'attendance',
    holidays: 'holidays',
    staff_absences: 'staff-absences',
    inventory_categories: 'inventory-categories',
    inventory_items: 'inventory-items'
  };

  constructor(private httpClient: HttpClient) { }

  query<T>(fn: (db: MockDbInterface) => T): Observable<T> {
    return this.load().pipe(
      map((db: MockDbInterface) => this.clone(fn(db))),
      delay(globals.mock_delay)
    );
  }

  mutate<T>(fn: (db: MockDbInterface) => T): Observable<T> {
    return this.load().pipe(
      map((db: MockDbInterface) => {
        const result: T = fn(db);
        this.save();
        return this.clone(result);
      }),
      delay(globals.mock_delay)
    );
  }

  nextId(db: MockDbInterface, table: MockTable): number {
    const list = db[table] as Array<{id?: number}>;
    return list.reduce((max: number, item: {id?: number}) => Math.max(max, item.id ?? 0), 0) + 1;
  }

  reset(): Observable<boolean> {
    localStorage.removeItem(STORAGE_KEY);
    this.db = null;
    this.loader$ = null;
    return this.load().pipe(map(() => true));
  }

  private load(): Observable<MockDbInterface> {
    if (this.db !== null) {
      return of(this.db);
    }
    if (this.loader$ === null) {
      const stored: MockDbInterface | null = this.readStorage();
      const source$: Observable<MockDbInterface> = (stored !== null) ? of(stored) : this.loadFiles();
      this.loader$ = source$.pipe(
        tap((db: MockDbInterface) => {
          this.db = db;
          this.save();
        }),
        shareReplay(1)
      );
    }
    return this.loader$.pipe(switchMap(() => of(this.db as MockDbInterface)));
  }

  private loadFiles(): Observable<MockDbInterface> {
    const requests: Record<string, Observable<unknown>> = {};
    (Object.keys(this.files) as MockTable[]).forEach((table: MockTable) => {
      requests[table] = this.httpClient.get(`assets/data/${this.files[table]}.json`);
    });
    return forkJoin(requests) as unknown as Observable<MockDbInterface>;
  }

  private readStorage(): MockDbInterface | null {
    try {
      const raw: string | null = localStorage.getItem(STORAGE_KEY);
      if (raw !== null) {
        const parsed = JSON.parse(raw) as MockDbInterface;
        const valid: boolean = (Object.keys(this.files) as MockTable[]).every((table: MockTable) => Array.isArray(parsed[table]));
        return valid ? parsed : null;
      }
    } catch (e) {
      console.warn('Mock DB: не вдалося прочитати localStorage', e);
    }
    return null;
  }

  private save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.db));
    } catch (e) {
      console.warn('Mock DB: не вдалося зберегти в localStorage', e);
    }
  }

  private clone<T>(data: T): T {
    return (data === undefined) ? data : JSON.parse(JSON.stringify(data));
  }
}
