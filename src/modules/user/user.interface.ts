import { IDataResponse } from '../../common/interfaces/response.interface.js';
import { User } from './user.schema.js';

export enum USER_GENDER {
  MALE = 'male',
  FEMALE = 'female',
}

export enum USER_ROLE {
  USER,
  ADMIN,
}

export enum AUTH_PROVIDER {
  LOCAL = 'local',
  GOOGLE = 'google',
}

export interface IUsersRes extends IDataResponse<User[]> {}

export interface IUserRes extends IDataResponse<User> {}

export interface IPresignedUploadRes extends IDataResponse<{
  url: string;
}> {}
