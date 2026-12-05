import {ChangeDetectionStrategy, Component, Input} from '@angular/core';
import {UserInterface} from "../../../models/auth/user.interface";
import {GroupInterface} from "../../../models/groups/group.interface";
import {DateHelperService} from "../../../services/helper/date-helper.service";

@Component({
  selector: 'app-student-info',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './student-info.component.html',
  styleUrls: ['./student-info.component.scss']
})
export class StudentInfoComponent {
  @Input() student: UserInterface = {} as UserInterface;
  @Input() group: GroupInterface | null = null;

  constructor(public dateHelper: DateHelperService) {
  }

  get fee(): number {
    return this.student.monthly_fee ?? this.group?.monthly_fee ?? 0;
  }
}
