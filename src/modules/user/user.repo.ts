import { Injectable } from '@nestjs/common';
import { DatabaseRepository } from '../../database/db.repo.js';
import { type IUserVirtuals, User } from './user.schema.js';
import { InjectModel } from '@nestjs/mongoose';
import type { TModel } from '../../database/db.interface.js';

@Injectable()
export class UserRepository extends DatabaseRepository<User, IUserVirtuals> {
  constructor(@InjectModel(User.name) model: TModel<User, IUserVirtuals>) {
    super(model);
  }
}
