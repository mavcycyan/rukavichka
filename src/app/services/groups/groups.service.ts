import {Injectable} from '@angular/core';
import {Observable} from "rxjs";
import {GroupInterface, GroupInterfaceRequest, GroupsInterfaceRequest} from "../../models/groups/group.interface";
import {UserInterface} from "../../models/auth/user.interface";
import {MockDbInterface, MockDbService} from "../mock/mock-db.service";

@Injectable({
  providedIn: 'root'
})
export class GroupsService {

  constructor(private mockDb: MockDbService) { }

  getList(type: 'students' | 'staff' | null = null): Observable<GroupsInterfaceRequest> {
    return this.mockDb.query((db: MockDbInterface) => {
      const list: GroupInterface[] = db.groups
        .filter((g: GroupInterface) => type === null || g.type === type)
        .map((g: GroupInterface) => this.withStats(db, g));
      return {success: true, message: '', data: list};
    });
  }

  getOne(id: number): Observable<GroupInterfaceRequest> {
    return this.mockDb.query((db: MockDbInterface) => {
      const group: GroupInterface | undefined = db.groups.find((g: GroupInterface) => g.id === id);
      return {success: group !== undefined, message: '', data: group ? this.withStats(db, group) : {} as GroupInterface};
    });
  }

  save(data: Partial<GroupInterface>): Observable<GroupInterfaceRequest> {
    return this.mockDb.mutate((db: MockDbInterface) => {
      const group: GroupInterface = {
        name: '', slug: '', type: 'students', age: '', monthly_fee: 0, trainer_ids: [], schedule: [], time: '', color: '#d62f3c',
        ...data,
        id: this.mockDb.nextId(db, 'groups')
      } as GroupInterface;
      db.groups.push(group);
      return {success: true, message: 'Групу створено', data: this.withStats(db, group)};
    });
  }

  update(id: number, data: Partial<GroupInterface>): Observable<GroupInterfaceRequest> {
    return this.mockDb.mutate((db: MockDbInterface) => {
      const group: GroupInterface | undefined = db.groups.find((g: GroupInterface) => g.id === id);
      if (group === undefined) {
        return {success: false, message: 'Групу не знайдено', data: {} as GroupInterface};
      }
      const {members_count, trainers_names, ...rest} = data;
      Object.assign(group, rest);
      return {success: true, message: 'Зміни збережено', data: this.withStats(db, group)};
    });
  }

  private withStats(db: MockDbInterface, group: GroupInterface): GroupInterface {
    const members: number = db.users.filter((u: UserInterface) => u.group_id === group.id && u.inactive === 0).length;
    const trainers: string = db.users
      .filter((u: UserInterface) => group.trainer_ids.includes(u.id))
      .map((u: UserInterface) => u.name)
      .join(', ');
    return {...group, members_count: members, trainers_names: trainers};
  }
}
