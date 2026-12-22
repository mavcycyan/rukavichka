import {ChangeDetectionStrategy, Component, OnDestroy, OnInit} from '@angular/core';
import {ActivatedRoute, Params} from "@angular/router";
import {finalize, forkJoin, Subscription} from "rxjs";
import {UserInterface, UserInterfaceRequest} from "../../../../models/auth/user.interface";
import {GroupInterface, GroupsInterfaceRequest} from "../../../../models/groups/group.interface";
import {UserService} from "../../../../services/auth/user.service";
import {GroupsService} from "../../../../services/groups/groups.service";
import {AuthService} from "../../../../services/auth/auth.service";
import {MainService} from "../../../../services/main/main.service";

@Component({
  selector: 'app-student-card-page',
  standalone: false,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './student-card-page.component.html',
  styleUrls: ['./student-card-page.component.scss']
})
export class StudentCardPageComponent implements OnInit, OnDestroy {
  student: UserInterface | null = null;
  group: GroupInterface | null = null;
  denied: boolean = false;
  isManager: boolean = false;

  notes: string = '';
  notesSaved: string = '';
  notesPending: boolean = false;

  private sub$: Subscription = new Subscription();

  constructor(private route: ActivatedRoute,
              private userService: UserService,
              private groupsService: GroupsService,
              private authService: AuthService,
              private mainService: MainService) {
    this.isManager = this.authService.isManager();
  }

  ngOnInit(): void {
    this.sub$ = this.route.params.subscribe((params: Params) => {
      this.mainService.setPreloaderState(true);
      forkJoin([
        this.userService.getOne(parseInt(params['id'], 10)),
        this.groupsService.getList('students')
      ]).subscribe(([user, groups]: [UserInterfaceRequest, GroupsInterfaceRequest]) => {
        this.mainService.setPreloaderState(false);
        if (!user.success || user.data.role_id !== 4) {
          this.denied = true;
          return;
        }
        this.group = groups.data.find((g: GroupInterface) => g.id === user.data.group_id) ?? null;
        const userId: number | null = this.authService.getUserId();
        if (this.authService.getUserType() === 3 && (this.group === null || userId === null || !this.group.trainer_ids.includes(userId))) {
          this.denied = true;
          return;
        }
        this.student = user.data;
        this.notes = user.data.trainer_notes ?? '';
        this.notesSaved = this.notes;
      });
    });
  }

  saveNotes(): void {
    if (this.student === null) {
      return;
    }
    this.notesPending = true;
    this.userService.updateTrainerNotes(this.student.id, this.notes.trim()).pipe(finalize(() => this.notesPending = false)).subscribe((res: UserInterfaceRequest) => {
      if (!res.success) {
        this.mainService.showToast(res.message);
        return;
      }
      this.notesSaved = this.notes;
      this.mainService.showToast('Примітки збережено');
    });
  }

  ngOnDestroy(): void {
    this.sub$.unsubscribe();
  }
}
