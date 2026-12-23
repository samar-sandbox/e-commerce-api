export interface IJwtKeysConfig<T> {
  accessKey?: T;
  refreshKey?: T;
}

export interface IGoogleClientConfig {
  secret?: string;
  webIds?: string[];
}

export interface IAwsConfig {
  region?: string;
  accessKeyId?: string;
  secretAccessKey?: string;
  bucket?: string;
}

export interface IGoogleMailConfig {
  user?: string;
  password?: string;
}

export interface IConfig {
  dbURI: string;
  redisURL: string;
  port: number;
  encryptionKey?: string;
  userJwtKeys: IJwtKeysConfig<string>;
  adminJwtKeys: IJwtKeysConfig<string>;
  jwtExpiresIn: IJwtKeysConfig<number>;
  googleClient: IGoogleClientConfig;
  googleMail: IGoogleMailConfig;
  origins: string[];
  awsS3: IAwsConfig;
  firebaseServiceAccountPath?: string;
}
