import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import type { LoginDTO, SignupDTO } from './auth.dto.js';
import type { ILoginRes, IRegisterRes } from './auth.interface.js';
import { UserRepository } from '../user/user.repo.js';
import { SecurityService } from '../../common/services/security.service.js';
import { AUTH_PROVIDER } from '../user/user.enum.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly securityService: SecurityService,
  ) {}

  async signup(userData: SignupDTO): Promise<IRegisterRes> {
    const user = await this.userRepository.exists({ email: userData.email });

    if (user) {
      throw new ConflictException('Email already exists');
    }

    const newUser = await this.userRepository.create(userData);

    if (!newUser) {
      throw new InternalServerErrorException('Failed to create new user');
    }

    // const subject = MAIL_SUBJECT.CONFIRMATION;
    // const expiresIn = MAIL_DETAILS[subject].expiresIn;

    // otpService.sendOTP({
    //   userData: { id: newUser.id, email: newUser.email, name: newUser.name },
    //   subject,
    //   expiresIn,
    // });

    return { message: 'User created successfully', data: { id: newUser.id } };
  }

  async login(userData: LoginDTO): Promise<ILoginRes> {
    const { email, password } = userData;

    const user = await this.userRepository.findOne({ email });
    if (!user) {
      throw new BadRequestException('Invalid email or password');
    }

    // if (!user.emailConfirmed) {
    //   throw new BadRequestException(
    //     'Email is not confirmed. Please confirm your email before logging in.',
    //   );
    // }

    const {
      password: userPassword,
      // name,
      // role = USER_ROLE.USER,
      provider = AUTH_PROVIDER.LOCAL,
      // id,
      ...userRest
    } = user.toJSON();

    // const maxTrials = 5;
    // const bannedFor = 5 * 60;
    // const trialsKey = this.buildLoginKey(id);

    // await otpService.checkTrials(trialsKey, maxTrials);

    if (provider !== AUTH_PROVIDER.LOCAL) {
      throw new BadRequestException('Invalid email or password');
    }

    const match = await this.securityService.compare(
      password,
      userPassword || '',
    );
    if (!match) {
      // const trials = await redisService.incrBy(trialsKey, 1);

      // if (trials === maxTrials) {
      //   await redisService.expire(trialsKey, bannedFor);
      // }

      throw new BadRequestException('Invalid email or password');
    }

    // if (user.twoStepVerificationEnabled === true) {
    //   const subject = MAIL_SUBJECT.VERIFICATION;
    //   const expiresIn = MAIL_DETAILS[subject].expiresIn;

    //   otpService.sendOTP({
    //     userData: { id, email, name },
    //     subject,
    //     expiresIn,
    //   });

    //   return {
    //     message: 'Two-Step Verification OTP sent successfully',
    //     twoStepVerificationEnabled: true,
    //   };
    // }

    // const tokens = jwtService.getTokens({ sub: id, role }, role);

    return {
      message: 'User logged in successfully',
      data: {
        ...userRest,
        phone: userRest.phone
          ? this.securityService.decrypt(userRest.phone)
          : undefined,
      },
      twoStepVerificationEnabled: false,
    };
  }
}
