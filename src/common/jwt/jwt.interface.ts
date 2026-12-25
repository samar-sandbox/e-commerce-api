import { IJwtKeysConfig } from '../../config/config.interface.js';
import type { USER_ROLE } from '../../modules/user/user.interface.js';

declare module 'jsonwebtoken' {
  interface JwtPayload {
    id: string;
    role: USER_ROLE;
  }
}

export interface IJwtKeys extends Required<IJwtKeysConfig> {}

export interface IPayload {
  sub: string;
  role: USER_ROLE;
}

export interface ITokens {
  accessToken: string;
  refreshToken: string;
}
