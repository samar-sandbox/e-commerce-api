import type { Request } from 'express';
import type { JwtPayload } from 'jsonwebtoken';

export interface AuthRequest extends Request {
  user: JwtPayload;
}

export enum TOKEN_TYPE {
  ACCESS,
  REFRESH,
}
