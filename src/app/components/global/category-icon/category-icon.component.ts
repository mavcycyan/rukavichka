import {ChangeDetectionStrategy, Component, Input} from '@angular/core';

@Component({
  selector: 'app-category-icon',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './category-icon.component.html',
  styleUrls: ['./category-icon.component.scss']
})
export class CategoryIconComponent {
  @Input() icon: string = '';

  images: Record<string, string> = {'🪖': 'assets/headgear.svg'};
}
