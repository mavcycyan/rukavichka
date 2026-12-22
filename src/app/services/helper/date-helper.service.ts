import {Injectable} from '@angular/core';
import {CalendarDayInterface, HolidayInterface} from "../../models/attendance/attendance.interface";

@Injectable({
  providedIn: 'root'
})
export class DateHelperService {

  months: string[] = ['Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень', 'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'];
  monthsShort: string[] = ['Січ', 'Лют', 'Бер', 'Кві', 'Тра', 'Чер', 'Лип', 'Сер', 'Вер', 'Жов', 'Лис', 'Гру'];
  weekdays: string[] = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];

  monthIndex(year: number, month: number): number {
    return year * 12 + (month - 1);
  }

  currentMonthIndex(): number {
    const now: Date = new Date();
    return this.monthIndex(now.getFullYear(), now.getMonth() + 1);
  }

  currentYear(): number {
    return new Date().getFullYear();
  }

  currentMonth(): number {
    return new Date().getMonth() + 1;
  }

  toIso(date: Date): string {
    const y: number = date.getFullYear();
    const m: string = String(date.getMonth() + 1).padStart(2, '0');
    const d: string = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  today(): string {
    return this.toIso(new Date());
  }

  weekday(isoDate: string): number {
    const [y, m, d] = isoDate.split('-').map((v: string) => parseInt(v, 10));
    const day: number = new Date(y, m - 1, d).getDay();
    return (day === 0) ? 7 : day;
  }

  ymKey(year: number, month: number): string {
    return `${year}-${String(month).padStart(2, '0')}`;
  }

  monthKeyIndex(ymKey: string): number {
    const [y, m] = ymKey.split('-').map((v: string) => parseInt(v, 10));
    return this.monthIndex(y, m);
  }

  dateMonthIndex(isoDate: string): number {
    return this.monthKeyIndex(isoDate.substring(0, 7));
  }

  monthTitle(year: number, month: number): string {
    return `${this.months[month - 1]} ${year}`;
  }

  shiftMonth(year: number, month: number, step: number): {year: number, month: number} {
    const index: number = this.monthIndex(year, month) + step;
    return {year: Math.floor(index / 12), month: (index % 12) + 1};
  }

  daysInMonth(year: number, month: number): number {
    return new Date(year, month, 0).getDate();
  }

  monthDays(year: number, month: number, holidays: HolidayInterface[] = []): CalendarDayInterface[] {
    const today: string = this.today();
    const days: CalendarDayInterface[] = [];
    for (let day: number = 1; day <= this.daysInMonth(year, month); day++) {
      const date: Date = new Date(year, month - 1, day);
      const iso: string = this.toIso(date);
      days.push({
        date: iso,
        day,
        weekday: (date.getDay() === 0) ? 7 : date.getDay(),
        isToday: iso === today,
        isFuture: iso > today,
        holiday: holidays.find((h: HolidayInterface) => h.date === iso) ?? null
      });
    }
    return days;
  }

  calendarWeeks(year: number, month: number, holidays: HolidayInterface[] = []): Array<Array<CalendarDayInterface | null>> {
    const days: CalendarDayInterface[] = this.monthDays(year, month, holidays);
    const cells: Array<CalendarDayInterface | null> = [];
    for (let i: number = 1; i < days[0].weekday; i++) {
      cells.push(null);
    }
    cells.push(...days);
    while (cells.length % 7 !== 0) {
      cells.push(null);
    }
    const weeks: Array<Array<CalendarDayInterface | null>> = [];
    for (let i: number = 0; i < cells.length; i += 7) {
      weeks.push(cells.slice(i, i + 7));
    }
    return weeks;
  }

  workingDays(year: number, month: number, holidays: HolidayInterface[] = []): number {
    return this.monthDays(year, month, holidays)
      .filter((d: CalendarDayInterface) => d.weekday <= 5 && d.holiday === null)
      .length;
  }

  workYearStart(startDate: string | undefined, today: string = this.today()): string | null {
    if (!startDate) {
      return null;
    }
    const [sy, sm, sd] = startDate.split('-').map((v: string) => parseInt(v, 10));
    const [ty] = today.split('-').map((v: string) => parseInt(v, 10));
    let year: number = ty;
    let anniversary: string = `${year}-${String(sm).padStart(2, '0')}-${String(sd).padStart(2, '0')}`;
    if (anniversary > today) {
      year--;
      anniversary = `${year}-${String(sm).padStart(2, '0')}-${String(sd).padStart(2, '0')}`;
    }
    if (year <= sy) {
      return startDate;
    }
    return anniversary;
  }

  age(birthday: string): number | null {
    if (!birthday) {
      return null;
    }
    const b: Date = new Date(birthday);
    const now: Date = new Date();
    let age: number = now.getFullYear() - b.getFullYear();
    if (now.getMonth() < b.getMonth() || (now.getMonth() === b.getMonth() && now.getDate() < b.getDate())) {
      age--;
    }
    return age;
  }
}
