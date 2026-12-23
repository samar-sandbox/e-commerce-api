import { Prop, Schema, SchemaFactory, Virtual } from '@nestjs/mongoose';
import { AUTH_PROVIDER, USER_GENDER, USER_ROLE } from './user.enum.js';
import type {
  IDefaultVirtuals,
  THydratedDocument,
} from '../../database/db.interface.js';
import type { Schema as TSchema, UpdateQuery } from 'mongoose';
import { SecurityService } from '../../common/services/security.service.js';

export interface IUserVirtuals extends IDefaultVirtuals {
  name: string;
}

export type TUserHydratedDoc = THydratedDocument<User, IUserVirtuals>;

@Schema({
  timestamps: true,
  strict: true,
  strictQuery: false,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
})
export class User {
  @Prop({
    required: [true, 'First name is required'],
    minLength: [3, 'First name must be at least 3 characters long'],
    index: true,
  })
  firstName?: string;

  @Prop({ index: true })
  lastName?: string;

  @Virtual({
    set: function (this: User, value = '') {
      const [firstName, lastName] = value.split(' ');

      this.firstName = firstName;
      if (lastName) {
        this.lastName = lastName;
      }
    },
    get: function (this: User) {
      return `${this.firstName}${this.lastName ? ` ${this.lastName}` : ''}`;
    },
  })
  name: string;

  @Prop({
    required: [true, 'Email is required'],
    unique: true,
    validate: {
      validator(value: string) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
      },
      message: 'Email must be a valid email address',
    },
  })
  email: string;

  @Prop({
    required: [
      function (this: User) {
        return this.provider === AUTH_PROVIDER.LOCAL;
      },
      'Password is required',
    ],
    minLength: [6, 'Password must be at least 6 characters long'],
  })
  password?: string;

  @Prop({
    required: [
      function (this: User) {
        return this.provider === AUTH_PROVIDER.LOCAL;
      },
      'Phone is required',
    ],
    validate: {
      validator(value: string) {
        return /^01[0125][0-9]{8}$/.test(value);
      },
      message:
        'Phone number must be a valid Egyptian number starting with 010, 011, 012, or 015 and followed by 8 digits',
    },
  })
  phone?: string;

  @Prop({
    min: [18, 'Age must be greater than 18 years old'],
    max: [60, 'Age must be less than 60 years old'],
  })
  age?: number;

  @Prop({ enum: USER_GENDER })
  gender: USER_GENDER;

  @Prop({
    enum: USER_ROLE,
    default: USER_ROLE.USER,
  })
  role?: USER_ROLE;

  @Prop({
    enum: AUTH_PROVIDER,
    default: AUTH_PROVIDER.LOCAL,
  })
  provider?: AUTH_PROVIDER;

  @Prop()
  emailConfirmed?: boolean;

  @Prop()
  twoStepVerificationEnabled?: boolean;

  @Prop()
  image?: String;

  @Prop()
  deletedAt?: Date;

  @Prop()
  tokensValidAfter?: Date;
}

export const userSchema = SchemaFactory.createForClass(User);

export function registerUserHooks(
  schema: TSchema<User>,
  securityService: SecurityService,
) {
  schema.pre('save', async function () {
    if (this.password && this.isModified('password')) {
      this.password = await securityService.hash(this.password);

      console.log('PRE SAVE: hashed password');
    }
    if (this.phone && this.isModified('phone')) {
      this.phone = securityService.encrypt(this.phone);

      console.log('PRE SAVE: encrypted phone');
    }
  });

  schema.pre(['updateOne', 'findOneAndUpdate'], async function () {
    const update = this.getUpdate() as UpdateQuery<User>;

    if (update.password) {
      update.password = await securityService.hash(update.password);

      console.log('PRE UPDATE: hashed password');
    }
    if (update.phone) {
      update.phone = securityService.encrypt(update.phone);

      console.log('PRE UPDATE: encrypted phone');
    }
  });

  schema.pre(['find', 'findOne', 'countDocuments'], function () {
    const options = this.getOptions();
    const query = this.getQuery();

    if (options.paranoid !== false) {
      this.setQuery({ ...query, deletedAt: null });

      console.log('PRE FIND: filtered soft deleted users');
    }
  });

  schema.pre(
    ['deleteMany', 'deleteOne', 'findOneAndDelete'],
    async function () {
      const options = this.getOptions();
      const query = this.getQuery();

      if (options.force !== true) {
        this.setQuery({ ...query, deletedAt: null });

        console.log('PRE [SOFT] DELETE: filtered soft deleted users');
      }
    },
  );

  return schema;
}
