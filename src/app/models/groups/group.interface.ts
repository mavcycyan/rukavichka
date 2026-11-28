import {ApiDataResponseInterface} from "../api/api-response.interface";

export interface GroupInterface {
  id: number,
  name: string,
  slug: string,
  type: 'students' | 'staff',
  age: string,
  monthly_fee: number,
  trainer_ids: number[],
  schedule: number[],
  time: string,
  color: string,
  members_count?: number,
  trainers_names?: string
}

export type GroupInterfaceRequest = ApiDataResponseInterface<GroupInterface>;
export type GroupsInterfaceRequest = ApiDataResponseInterface<GroupInterface[]>;
