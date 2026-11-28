import {RoleId} from "./user.interface";

export interface ResponseHttpLogin {
  user: {
    id: number,
    name: string,
    login: string,
    role_id: RoleId
  },
  token: string
}
