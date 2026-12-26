import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class AssetQuery {
  @Transform(({ value }) => value === 'true')
  @IsBoolean()
  @IsOptional()
  presigned?: boolean;

  @Transform(({ value }) => value === 'true')
  @IsBoolean()
  @IsOptional()
  download?: boolean;

  @IsString()
  @IsOptional()
  filename?: string;
}
