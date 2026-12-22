import {ChangeDetectionStrategy, Component, OnDestroy, OnInit} from '@angular/core';
import {ActivatedRoute, Params} from "@angular/router";
import {FormControl, FormGroup, Validators} from "@angular/forms";
import {finalize, forkJoin, Subscription} from "rxjs";
import {RoleId, UserInterface, UserInterfaceRequest} from "../../../models/auth/user.interface";
import {GroupInterface, GroupsInterfaceRequest} from "../../../models/groups/group.interface";
import {UserSavePayload, UserService} from "../../../services/auth/user.service";
import {GroupsService} from "../../../services/groups/groups.service";
import {AuthService} from "../../../services/auth/auth.service";
import {MainService} from "../../../services/main/main.service";
import {DateHelperService} from "../../../services/helper/date-helper.service";

@Component({
  selector: 'app-edit-user-page',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './edit-user-page.component.html',
  styleUrls: ['./edit-user-page.component.scss']
})
export class EditUserPageComponent implements OnInit, OnDestroy {
  id: number | null = null;
  groups: GroupInterface[] = [];
  roles: Array<{id: RoleId, name: string}> = [];
  isSubmitted: boolean = false;
  pending: boolean = false;
  error: string = '';

  form: FormGroup = new FormGroup({
    name: new FormControl('', Validators.required),
    role_id: new FormControl<RoleId>(4, Validators.required),
    group_id: new FormControl<number | null>(null),
    login: new FormControl(''),
    password: new FormControl(''),
    birthday: new FormControl(''),
    phone: new FormControl(''),
    email: new FormControl('', Validators.email),
    address: new FormControl(''),
    start_date: new FormControl(''),
    parent_name: new FormControl(''),
    parent_phone: new FormControl(''),
    monthly_fee: new FormControl<number | null>(null),
    fee_note: new FormControl(''),
    position: new FormControl(''),
    salary: new FormControl<number | null>(null),
    sick_days_per_year: new FormControl<number>(10),
    vacation_days_per_year: new FormControl<number>(24)
  });

  private sub$: Subscription = new Subscription();

  constructor(private route: ActivatedRoute,
              private userService: UserService,
              private groupsService: GroupsService,
              private authService: AuthService,
              private mainService: MainService,
              private dateHelper: DateHelperService) {
    const all: Array<{id: RoleId, name: string}> = [
      {id: 4, name: 'Учень'},
      {id: 3, name: 'Тренер'},
      {id: 5, name: 'Бухгалтер'},
      {id: 2, name: 'Директор'},
      {id: 6, name: 'Співробітник без доступу до системи'},
      {id: 1, name: 'Супер-адміністратор'}
    ];
    this.roles = all.filter(r => r.id !== 1 || this.authService.getUserType() === 1);
  }

  ngOnInit(): void {
    this.form.controls['role_id'].valueChanges.subscribe(() => this.onRoleChange());
    this.sub$ = this.route.params.subscribe((params: Params) => {
      this.id = params['id'] ? parseInt(params['id'], 10) : null;
      this.mainService.setPreloaderState(true);
      if (this.id === null) {
        this.groupsService.getList().subscribe((groups: GroupsInterfaceRequest) => {
          this.groups = groups.data;
          this.form.patchValue({start_date: this.dateHelper.today()});
          this.onRoleChange();
          this.mainService.setPreloaderState(false);
        });
        return;
      }
      forkJoin([this.groupsService.getList(), this.userService.getOne(this.id)])
        .subscribe(([groups, user]: [GroupsInterfaceRequest, UserInterfaceRequest]) => {
          this.groups = groups.data;
          this.form.patchValue({...user.data, salary: null});
          this.onRoleChange();
          this.mainService.setPreloaderState(false);
        });
    });
  }

  get roleId(): RoleId {
    return Number(this.form.controls['role_id'].value) as RoleId;
  }

  get isStudent(): boolean {
    return this.roleId === 4;
  }

  get isStaff(): boolean {
    return [2, 3, 5, 6].includes(this.roleId);
  }

  get hasAccess(): boolean {
    return this.roleId !== 6;
  }

  get studentGroups(): GroupInterface[] {
    return this.groups.filter((g: GroupInterface) => g.type === 'students');
  }

  get groupFee(): number {
    return this.groups.find((g: GroupInterface) => g.id === this.form.value.group_id)?.monthly_fee ?? 0;
  }

  onRoleChange(): void {
    const login = this.form.controls['login'];
    const password = this.form.controls['password'];
    const group = this.form.controls['group_id'];
    login.setValidators((this.hasAccess && !this.isStudent) ? [Validators.required] : []);
    password.setValidators((this.id === null && this.hasAccess && !this.isStudent) ? [Validators.required, Validators.minLength(6)] : [Validators.minLength(6)]);
    group.setValidators(this.isStudent ? [Validators.required] : []);
    if (this.isStaff) {
      const staffGroup: GroupInterface | undefined = this.groups.find((g: GroupInterface) => g.type === 'staff');
      group.setValue(staffGroup?.id ?? null, {emitEvent: false});
    } else if (this.isStudent && this.groups.find(g => g.id === group.value)?.type !== 'students') {
      group.setValue(null, {emitEvent: false});
    }
    if (!this.hasAccess) {
      login.setValue('', {emitEvent: false});
      password.setValue('', {emitEvent: false});
    }
    [login, password, group].forEach(c => c.updateValueAndValidity({emitEvent: false}));
  }

  invalid(name: string): boolean {
    const control = this.form.controls[name];
    return control.invalid && (control.touched || this.isSubmitted);
  }

  onSubmit(): void {
    this.isSubmitted = true;
    this.error = '';
    if (this.form.invalid) {
      this.error = 'Заповніть обов\'язкові поля';
      return;
    }
    const value = this.form.value;
    const payload: UserSavePayload = {
      name: value.name.trim(),
      role_id: this.roleId,
      group_id: value.group_id,
      login: this.hasAccess ? (value.login ?? '').trim() : '',
      password: value.password ?? '',
      birthday: value.birthday ?? '',
      phone: value.phone ?? '',
      email: value.email ?? '',
      address: value.address ?? '',
      start_date: value.start_date ?? ''
    };
    if (this.isStudent) {
      Object.assign(payload, {
        parent_name: value.parent_name ?? '',
        parent_phone: value.parent_phone ?? '',
        monthly_fee: (value.monthly_fee === null || value.monthly_fee === '') ? null : Number(value.monthly_fee),
        fee_note: value.fee_note ?? ''
      });
    }
    if (this.isStaff) {
      Object.assign(payload, {
        position: value.position ?? '',
        sick_days_per_year: Number(value.sick_days_per_year ?? 0),
        vacation_days_per_year: Number(value.vacation_days_per_year ?? 0)
      });
      if (value.salary !== null && value.salary !== '') {
        payload.salary = Number(value.salary);
        payload.salary_from = this.dateHelper.ymKey(this.dateHelper.currentYear(), this.dateHelper.currentMonth());
      }
    }

    this.pending = true;
    const request$ = (this.id === null) ? this.userService.save(payload) : this.userService.update(this.id, payload);
    request$.pipe(finalize(() => this.pending = false)).subscribe((res: UserInterfaceRequest) => {
      if (!res.success) {
        this.error = res.message;
        return;
      }
      this.mainService.showToast(res.message);
      this.userService.redirectSuccess(res.data.id);
    });
  }

  ngOnDestroy(): void {
    this.sub$.unsubscribe();
  }
}
