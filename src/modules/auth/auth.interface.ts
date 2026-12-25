import { IDataResponse } from '../../common/interfaces/response.interface.js';
import type { ITokens } from '../../common/jwt/jwt.interface.js';

export interface IRegisterRes extends IDataResponse<{ id: string }> {}

export type IAuthRes<E = {}> = IDataResponse<ITokens, E>;

export interface ILoginRes extends IAuthRes<{
  twoStepVerificationEnabled: boolean;
}> {}

export interface IGoogleAuthRes extends IAuthRes<{ isNew: boolean }> {}

export enum LOGOUT_MODE {
  DEVICE = '0',
  ALL = '1',
}

export interface IGoogleTokenRes {
  email: string;
  name: string | undefined;
  image: string | null;
}
