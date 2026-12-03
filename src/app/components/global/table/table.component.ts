import {ChangeDetectionStrategy, Component, Input} from '@angular/core';

export interface TableColumnInterface {
  name: string,
  slug: string,
  type?: 'default' | 'role_id' | 'date' | 'phone'
}

@Component({
  selector: 'app-table',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './table.component.html',
  styleUrls: ['./table.component.scss']
})
export class TableComponent {
  @Input() columns: TableColumnInterface[] = [];
  @Input() data: Array<Record<string, any>> = [];
  @Input() tableClass: string = '';
  @Input() linkBase: string[] = [];
  @Input() emptyText: string = 'Записів немає';
}
