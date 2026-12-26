import { IsString } from 'class-validator';

export class PresignedUploadDTO {
  @IsString()
  fieldname: string;

  @IsString()
  filename: string;
}
