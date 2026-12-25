import { Reflector } from '@nestjs/core';
import { TOKEN_TYPE } from '../interfaces/auth.interface.js';

export const TokenType = Reflector.createDecorator<TOKEN_TYPE>({
  transform: (type) => type ?? TOKEN_TYPE.ACCESS,
});
