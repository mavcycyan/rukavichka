import {ChangeDetectionStrategy, Component, OnInit} from '@angular/core';
import {forkJoin} from "rxjs";
import {UserInterface, UsersInterfaceRequest} from "../../../../models/auth/user.interface";
import {GroupInterface, GroupsInterfaceRequest} from "../../../../models/groups/group.interface";
import {AttendanceStatus} from "../../../../models/attendance/attendance.interface";
import {UserService} from "../../../../services/auth/user.service";
import {GroupsService} from "../../../../services/groups/groups.service";
import {AttendanceService} from "../../../../services/attendance/attendance.service";
import {AuthService} from "../../../../services/auth/auth.service";
import {MainService} from "../../../../services/main/main.service";
import {DateHelperService} from "../../../../services/helper/date-helper.service";

@Component({
  selector: 'app-students-page',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './students-page.component.html',
  styleUrls: ['./students-page.component.scss']
})
export class StudentsPageComponent implements OnInit {
  students: UserInterface[] = [];
  groups: GroupInterface[] = [];
  stats: Record<number, Record<AttendanceStatus, number>> = {};
  groupId: number | null = null;
  search: string = '';
  monthTitle: string;

  constructor(private userService: UserService,
              private groupsService: GroupsService,
              private attendanceService: AttendanceService,
              private authService: AuthService,
              private mainService: MainService,
              public dateHelper: DateHelperService) {
    this.monthTitle = this.dateHelper.monthTitle(this.dateHelper.currentYear(), this.dateHelper.currentMonth()).toLowerCase();
  }

  ngOnInit(): void {
    this.mainService.setPreloaderState(true);
    const trainerId: number | null = (this.authService.getUserType() === 3) ? this.authService.getUserId() : null;
    forkJoin([
      this.userService.getList({role_ids: [4], trainer_id: trainerId}),
      this.groupsService.getList('students'),
      this.attendanceService.getMonthStats(this.dateHelper.currentYear(), this.dateHelper.currentMonth())
    ]).subscribe(([students, groups, stats]: [UsersInterfaceRequest, GroupsInterfaceRequest, Record<number, Record<AttendanceStatus, number>>]) => {
      this.students = students.data;
      const groupIds: Array<number | null> = this.students.map((s: UserInterface) => s.group_id);
      this.groups = groups.data.filter((g: GroupInterface) => groupIds.includes(g.id));
      this.stats = stats;
      this.mainService.setPreloaderState(false);
    });
  }

  get filtered(): UserInterface[] {
    const search: string = this.search.trim().toLowerCase();
    return this.students.filter((s: UserInterface) =>
      (this.groupId === null || s.group_id === this.groupId) &&
      (search === '' || s.name.toLowerCase().includes(search))
    );
  }

  groupOf(student: UserInterface): GroupInterface | undefined {
    return this.groups.find((g: GroupInterface) => g.id === student.group_id);
  }

  stat(id: number, status: AttendanceStatus): number {
    return this.stats[id]?.[status] ?? 0;
  }

  countInGroup(groupId: number): number {
    return this.students.filter((s: UserInterface) => s.group_id === groupId).length;
  }
}
