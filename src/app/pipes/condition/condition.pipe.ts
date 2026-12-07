import {Pipe, PipeTransform} from '@angular/core';

@Pipe({
  name: 'condition',
  standalone: false
})
export class ConditionPipe implements PipeTransform {

  transform(condition: string | null = null): string {
    switch (condition) {
      case 'new': return 'Новий';
      case 'good': return 'Задовільний';
      case 'service': return 'Потребує обслуговування';
      case 'replace': return 'Потребує заміни';
    }
    return '';
  }
}
