import { Injectable, NotFoundException } from '@nestjs/common';
import { UserRepository } from './user.repo.js';
import { RedisService } from '../../common/redis/redis.service.js';
import { CryptoService } from '../../common/security/crypto.service.js';
import type {
  IPresignedUploadRes,
  IUserRes,
  IUsersRes,
} from './user.interface.js';
import type {
  IBasicResponse,
  IDataResponse,
} from '../../common/interfaces/response.interface.js';
import { TFile } from '../../common/interfaces/multer.interface.js';
import { S3Service } from '../../common/s3/s3.service.js';
import type { PresignedUploadDTO } from './user.dto.js';

@Injectable()
export class UserService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly redisService: RedisService,
    private readonly cryptoService: CryptoService,
    private readonly s3Service: S3Service,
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

    this.s3Service
      .deleteDirContent(`uploads/${userId}`)
      .then((res) => {
        if (res.errors.length) {
          console.log(
            'Errors occurred while deleting user assets:',
            res.errors,
          );
        } else {
          console.log('User assets deleted successfully', res.deleted.length);
        }
      })
      .catch((err) => {
        console.log('Error occurred while deleting user assets:', err);
      });

    return { message: 'User deleted successfully' };
  }

  async presignedUpload(
    userId: string,
    { fieldname, filename }: PresignedUploadDTO,
  ): Promise<IPresignedUploadRes> {
    const user = await this.userRepository.exists({ _id: userId });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const url = await this.s3Service.getPresignedPutUrl({
      dist: `uploads/${userId}`,
      fieldname,
      filename,
    });

    return {
      message: 'Presigned URL generated successfully',
      data: { url },
    };
  }

  async uploadImage(
    userId: string,
    file: TFile,
    multipart = false,
  ): Promise<IDataResponse<string>> {
    const user = await this.userRepository.findOne({ _id: userId });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (user.image) {
      await this.s3Service.deleteAsset(user.image);
    }

    const [, key] = await this.s3Service.uploadAsset({
      dist: `uploads/${userId}`,
      file,
      multipart,
    });

    await this.userRepository.updateOne({ _id: userId }, { image: key });

    return {
      message: 'Files uploaded successfully',
      data: key,
    };
  }
}
