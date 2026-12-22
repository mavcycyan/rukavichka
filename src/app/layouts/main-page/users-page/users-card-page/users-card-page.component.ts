import {ChangeDetectionStrategy, Component, OnDestroy, OnInit} from '@angular/core';
import {ActivatedRoute, Params} from "@angular/router";
import {forkJoin, Subscription} from "rxjs";
import {UserInterface, UserInterfaceRequest} from "../../../../models/auth/user.interface";
import {GroupInterface, GroupsInterfaceRequest} from "../../../../models/groups/group.interface";
import {UserService} from "../../../../services/auth/user.service";
import {GroupsService} from "../../../../services/groups/groups.service";
import {MainService} from "../../../../services/main/main.service";
import {AuthService} from "../../../../services/auth/auth.service";

@Component({
  selector: 'app-users-card-page',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './users-card-page.component.html',
  styleUrls: ['./users-card-page.component.scss']
})
export class UsersCardPageComponent implements OnInit, OnDestroy {
  user: UserInterface | null = null;
  group: GroupInterface | null = null;
  canEdit: boolean = true;

  private sub$: Subscription = new Subscription();

  constructor(private route: ActivatedRoute,
              private userService: UserService,
              private groupsService: GroupsService,
              private authService: AuthService,
              private mainService: MainService) {
  }

  ngOnInit(): void {
    this.sub$ = this.route.params.subscribe((params: Params) => this.dataLoad(parseInt(params['id'], 10)));
  }

  dataLoad(id: number): void {
    this.mainService.setPreloaderState(true);
    forkJoin([this.userService.getOne(id), this.groupsService.getList()])
      .subscribe(([user, groups]: [UserInterfaceRequest, GroupsInterfaceRequest]) => {
        this.user = user.success ? user.data : null;
        this.group = groups.data.find((g: GroupInterface) => g.id === user.data.group_id) ?? null;
        this.canEdit = !(this.user?.role_id === 1 && this.authService.getUserType() !== 1);
        this.mainService.setPreloaderState(false);
      });
  }

  get isStaff(): boolean {
    return this.user !== null && this.userService.isStaff(this.user);
  }

  toggleActivity(): void {
    if (this.user === null) {
      return;
    }
    const inactive: number = this.user.inactive === 1 ? 0 : 1;
    const question: string = inactive ? `Деактивувати ${this.user.name}? Користувач не зможе увійти в систему.` : `Активувати ${this.user.name}?`;
    if (!confirm(question)) {
      return;
    }
    this.userService.setActivity(this.user.id, inactive).subscribe((res: UserInterfaceRequest) => {
      if (!res.success) {
        this.mainService.showToast(res.message);
        return;
      }
      this.mainService.showToast(inactive ? 'Користувача деактивовано' : 'Користувача активовано');
      this.dataLoad(res.data.id);
    });
  }

  ngOnDestroy(): void {
    this.sub$.unsubscribe();
  }
}
