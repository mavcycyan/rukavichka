import {ChangeDetectionStrategy, Component, OnInit} from '@angular/core';
import {finalize, forkJoin} from "rxjs";
import {GroupInterface, GroupInterfaceRequest, GroupsInterfaceRequest} from "../../../models/groups/group.interface";
import {UserInterface, UsersInterfaceRequest} from "../../../models/auth/user.interface";
import {GroupsService} from "../../../services/groups/groups.service";
import {UserService} from "../../../services/auth/user.service";
import {MainService} from "../../../services/main/main.service";
import {DateHelperService} from "../../../services/helper/date-helper.service";

@Component({
  selector: 'app-groups-page',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './groups-page.component.html',
  styleUrls: ['./groups-page.component.scss']
})
export class GroupsPageComponent implements OnInit {
  groups: GroupInterface[] = [];
  trainers: UserInterface[] = [];
  colors: string[] = ['#4dabf7', '#fab005', '#d62f3c', '#40c057', '#7950f2', '#fd7e14', '#1d2433'];

  modal: boolean = false;
  modalPending: boolean = false;
  editId: number | null = null;
  edit: GroupInterface = {} as GroupInterface;
  error: string = '';

  constructor(private groupsService: GroupsService,
              private userService: UserService,
              private mainService: MainService,
              public dateHelper: DateHelperService) {
  }

  ngOnInit(): void {
    this.mainService.setPreloaderState(true);
    this.dataLoad();
  }

  dataLoad(): void {
    forkJoin([this.groupsService.getList(), this.userService.getTrainers()])
      .subscribe(([groups, trainers]: [GroupsInterfaceRequest, UsersInterfaceRequest]) => {
        this.groups = groups.data;
        this.trainers = trainers.data;
        this.mainService.setPreloaderState(false);
      });
  }

  openModal(group: GroupInterface | null = null): void {
    this.editId = group?.id ?? null;
    this.error = '';
    this.edit = group !== null
      ? {...group, trainer_ids: [...group.trainer_ids], schedule: [...group.schedule]}
      : {id: 0, name: '', slug: '', type: 'students', age: '', monthly_fee: 600, trainer_ids: [], schedule: [1, 3, 5], time: '', color: this.colors[0]};
    this.modal = true;
  }

  toggle(list: number[], value: number): void {
    const index: number = list.indexOf(value);
    if (index > -1) {
      list.splice(index, 1);
    } else {
      list.push(value);
      list.sort((a, b) => a - b);
    }
  }

  submit(): void {
    if (this.edit.name.trim() === '') {
      this.error = 'Вкажіть назву групи';
      return;
    }
    this.error = '';
    this.modalPending = true;
    const request$ = (this.editId === null) ? this.groupsService.save(this.edit) : this.groupsService.update(this.editId, this.edit);
    request$.pipe(finalize(() => this.modalPending = false)).subscribe((res: GroupInterfaceRequest) => {
      if (!res.success) {
        this.error = res.message;
        return;
      }
      this.modal = false;
      this.mainService.showToast(res.message);
      this.dataLoad();
    });
  }
}
