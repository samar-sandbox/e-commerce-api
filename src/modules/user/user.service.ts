import { Injectable, NotFoundException } from '@nestjs/common';
import { UserRepository } from './user.repo.js';
import { RedisService } from '../../common/redis/redis.service.js';
import { CryptoService } from '../../common/security/crypto.service.js';
import type { IUserRes, IUsersRes } from './user.interface.js';
import type { IBasicResponse } from '../../common/interfaces/response.interface.js';

@Injectable()
export class UserService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly redisService: RedisService,
    private readonly cryptoService: CryptoService,
  ) {}

  async getUsers(userId: string): Promise<IUsersRes> {
    const users = await this.userRepository.find(
      { _id: { $ne: userId } },
      { password: 0 },
      { lean: true },
    );

    return {
      message: 'Users retrieved successfully',
      data: users.map((user) => ({
        ...user,
        phone: user.phone ? this.cryptoService.decrypt(user.phone) : user.phone,
      })),
    };
  }

  async getProfile(userId: string): Promise<IUserRes> {
    const user = await this.userRepository.findById(userId, {
      id: 1,
      firstName: 1,
      lastName: 1,
      email: 1,
      image: 1,
      age: 1,
      gender: 1,
      phone: 1,
      twoStepVerificationEnabled: 1,
      createdAt: 1,
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return {
      message: 'Profile retrieved successfully',
      data: {
        ...user.toJSON(),
        phone: user.phone ? this.cryptoService.decrypt(user.phone) : user.phone,
      },
    };
  }

  async deleteUserResources(userId: string): Promise<void> {
    await this.userRepository.updateOne(
      { _id: userId },
      { tokensValidAfter: new Date() },
    );

    const userPrefix = this.redisService.buildUserKey(userId);
    const userKeys = await this.redisService.keys(userPrefix);
    if (userKeys.length > 0) {
      await this.redisService.del(userKeys);
    }
  }

  async deleteUser(userId: string): Promise<IBasicResponse> {
    await this.userRepository.updateOne(
      { _id: userId },
      { deletedAt: new Date() },
    );

    return { message: 'User deleted successfully' };
  }

  async forceDeleteUser(userId: string): Promise<IBasicResponse> {
    const { deletedCount } = await this.userRepository.deleteOne(
      { _id: userId },
      { force: true },
    );

    if (!deletedCount) {
      throw new NotFoundException('User not found');
    }

    return { message: 'User deleted successfully' };
  }
}
