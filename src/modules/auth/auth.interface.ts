import { IDataResponse } from '../../common/interfaces/response.interface.js';
import { User } from '../user/user.schema.js';

export interface IRegisterRes extends IDataResponse<{ id: string }> {}

export interface ILoginRes extends IDataResponse<
  User,
  { twoStepVerificationEnabled: boolean }
> {}
