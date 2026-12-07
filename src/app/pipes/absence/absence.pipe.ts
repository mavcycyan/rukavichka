import {Pipe, PipeTransform} from '@angular/core';

@Pipe({
  name: 'absence',
  standalone: false
})
export class AbsencePipe implements PipeTransform {

  transform(type: string | null = null): string {
    switch (type) {
      case 'unpaid': return 'Відгул за свій рахунок';
      case 'sick': return 'Лікарняний';
      case 'vacation': return 'Відпустка';
      case 'present': return 'Був';
      case 'absent': return 'Відсутній';
      case 'absent_no_reason': return 'Відсутній без причини';
    }
    return '';
  }
}
