import {Injectable} from '@angular/core';
import {Observable} from "rxjs";
import {
  PaymentCellInterface,
  PaymentCellState,
  PaymentInterface,
  PaymentInterfaceRequest,
  PaymentRowInterface,
  PaymentRowsInterfaceRequest
} from "../../models/payments/payment.interface";
import {UserInterface} from "../../models/auth/user.interface";
import {GroupInterface} from "../../models/groups/group.interface";
import {MockDbInterface, MockDbService} from "../mock/mock-db.service";
import {DateHelperService} from "../helper/date-helper.service";

export interface PaymentsParams {
  year: number,
  group_id?: number | null,
  search?: string,
  student_id?: number | null
}

@Injectable({
  providedIn: 'root'
})
export class PaymentsService {

  constructor(private mockDb: MockDbService,
              private dateHelper: DateHelperService) { }

  getRows(params: PaymentsParams): Observable<PaymentRowsInterfaceRequest> {
    return this.mockDb.query((db: MockDbInterface) => {
      let students: UserInterface[] = db.users.filter((u: UserInterface) => u.role_id === 4);
      if (params.student_id !== undefined && params.student_id !== null) {
        students = students.filter((u: UserInterface) => u.id === params.student_id);
      }
      if (params.group_id !== undefined && params.group_id !== null) {
        students = students.filter((u: UserInterface) => u.group_id === params.group_id);
      }
      if (params.search !== undefined && params.search.trim() !== '') {
        const search: string = params.search.trim().toLowerCase();
        students = students.filter((u: UserInterface) => u.name.toLowerCase().includes(search));
      }

      const rows: PaymentRowInterface[] = students
        .map((student: UserInterface) => this.buildRow(db, student, params.year))
        .filter((row: PaymentRowInterface) => row.inactive === 0 || row.cells.some((c: PaymentCellInterface) => c.id !== null))
        .sort((a: PaymentRowInterface, b: PaymentRowInterface) =>
          (a.group_id ?? 0) - (b.group_id ?? 0) || a.name.localeCompare(b.name, 'uk')
        );
      return {success: true, message: '', data: rows, all_items: rows.length};
    });
  }

  save(data: {student_id: number, year: number, month: number, paid: number, required: number}): Observable<PaymentInterfaceRequest> {
    return this.mockDb.mutate((db: MockDbInterface) => {
      let payment: PaymentInterface | undefined = db.payments.find((p: PaymentInterface) =>
        p.student_id === data.student_id && p.year === data.year && p.month === data.month
      );
      if (payment === undefined) {
        payment = {...data, id: this.mockDb.nextId(db, 'payments')};
        db.payments.push(payment);
      } else {
        payment.paid = data.paid;
        payment.required = data.required;
      }
      return {success: true, message: 'Оплату збережено', data: payment};
    });
  }

  cellState(year: number, month: number, paid: number, required: number): PaymentCellState {
    if (this.dateHelper.monthIndex(year, month) > this.dateHelper.currentMonthIndex()) {
      return 'future';
    }
    if (paid <= 0 && required > 0) {
      return 'red';
    }
    if (paid < required) {
      return 'yellow';
    }
    return 'green';
  }

  studentFee(db: MockDbInterface, student: UserInterface): number {
    if (student.monthly_fee !== undefined && student.monthly_fee !== null) {
      return student.monthly_fee;
    }
    const group: GroupInterface | undefined = db.groups.find((g: GroupInterface) => g.id === student.group_id);
    return group?.monthly_fee ?? 0;
  }

  private buildRow(db: MockDbInterface, student: UserInterface, year: number): PaymentRowInterface {
    const group: GroupInterface | undefined = db.groups.find((g: GroupInterface) => g.id === student.group_id);
    const fee: number = this.studentFee(db, student);
    const startIndex: number = student.start_date ? this.dateHelper.dateMonthIndex(student.start_date) : 0;
    const payments: PaymentInterface[] = db.payments.filter((p: PaymentInterface) => p.student_id === student.id && p.year === year);

    let debt: number = 0;
    const cells: PaymentCellInterface[] = [];
    for (let month: number = 1; month <= 12; month++) {
      const payment: PaymentInterface | undefined = payments.find((p: PaymentInterface) => p.month === month);
      const index: number = this.dateHelper.monthIndex(year, month);
      let state: PaymentCellState;
      if (payment === undefined && (index < startIndex || student.inactive === 1)) {
        state = 'none';
      } else {
        state = this.cellState(year, month, payment?.paid ?? 0, payment?.required ?? fee);
      }
      const cell: PaymentCellInterface = {
        id: payment?.id ?? null,
        student_id: student.id,
        year,
        month,
        paid: payment?.paid ?? 0,
        required: payment?.required ?? fee,
        state
      };
      if (state === 'red' || state === 'yellow') {
        debt += cell.required - cell.paid;
      }
      cells.push(cell);
    }

    return {
      student_id: student.id,
      name: student.name,
      group_id: student.group_id,
      group_name: group?.name ?? '',
      inactive: student.inactive,
      fee_note: student.fee_note ?? '',
      cells,
      debt
    };
  }
}
