import {Pipe, PipeTransform} from '@angular/core';

@Pipe({
  name: 'money',
  standalone: false
})
export class MoneyPipe implements PipeTransform {

  transform(value: number | null | undefined): string {
    if (value === null || value === undefined || isNaN(value)) {
      return '0';
    }
    return Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }
}
