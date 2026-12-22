import {ChangeDetectionStrategy, Component, OnDestroy, OnInit} from '@angular/core';
import {ActivatedRoute} from "@angular/router";
import {Subscription} from "rxjs";
import {UserInterface, UsersInterfaceRequest} from "../../../models/auth/user.interface";
import {GroupInterface, GroupsInterfaceRequest} from "../../../models/groups/group.interface";
import {UserService} from "../../../services/auth/user.service";
import {GroupsService} from "../../../services/groups/groups.service";
import {MainService} from "../../../services/main/main.service";
import {TableColumnInterface} from "../../../components/global/table/table.component";

@Component({
  selector: 'app-users-page',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './users-page.component.html',
  styleUrls: ['./users-page.component.scss']
})
export class UsersPageComponent implements OnInit, OnDestroy {
  list: Array<UserInterface & {group_name: string}> = [];
  groups: GroupInterface[] = [];
  tblColumns: TableColumnInterface[] = [
    {slug: 'name', name: 'П.І.Б.'},
    {slug: 'role_id', name: 'Роль', type: 'role_id'},
    {slug: 'group_name', name: 'Група'},
    {slug: 'phone', name: 'Телефон'},
    {slug: 'login', name: 'Логін'}
  ];

  roleTabs: Array<{name: string, roles: number[]}> = [
    {name: 'Усі', roles: []},
    {name: 'Учні', roles: [4]},
    {name: 'Тренери', roles: [3]},
    {name: 'Персонал', roles: [2, 3, 5, 6]},
    {name: 'Адміністрація', roles: [1, 2, 5]}
  ];
  activeTab: number = 0;
  groupId: number | null = null;
  search: string = '';
  withInactive: boolean = false;

  private sub$: Subscription = new Subscription();

  constructor(private route: ActivatedRoute,
              private usersService: UserService,
              private groupsService: GroupsService,
              private mainService: MainService) {
  }

  ngOnInit(): void {
    this.mainService.setPreloaderState(true);
    const group: string | null = this.route.snapshot.queryParamMap.get('group');
    if (group !== null) {
      this.groupId = parseInt(group, 10);
    }
    this.groupsService.getList().subscribe((res: GroupsInterfaceRequest) => {
      this.groups = res.data;
      this.getList();
    });
  }

  setTab(index: number): void {
    this.activeTab = index;
    this.getList();
  }

  getList(): void {
    this.sub$.unsubscribe();
    this.sub$ = this.usersService.getList({
      role_ids: this.roleTabs[this.activeTab].roles,
      group_id: this.groupId,
      search: this.search,
      with_inactive: this.withInactive
    }).subscribe((data: UsersInterfaceRequest) => {
      this.list = data.data.map((u: UserInterface) => ({
        ...u,
        group_name: this.groups.find((g: GroupInterface) => g.id === u.group_id)?.name ?? '—',
        login: u.login || '—'
      }));
      this.mainService.setPreloaderState(false);
    });
  }

  ngOnDestroy(): void {
    this.sub$.unsubscribe();
  }
}
