import {Pipe, PipeTransform} from '@angular/core';

@Pipe({
  name: 'rolename',
  standalone: false
})
export class RolenamePipe implements PipeTransform {

  transform(role_id: number | string | null = null): string {
    if (role_id !== null) {
      switch (Number(role_id)) {
        case 1: return 'Супер-адміністратор';
        case 2: return 'Директор';
        case 3: return 'Тренер';
        case 4: return 'Учень';
        case 5: return 'Бухгалтер';
        case 6: return 'Співробітник (без доступу)';
      }
    }
    return '';
  }
}
