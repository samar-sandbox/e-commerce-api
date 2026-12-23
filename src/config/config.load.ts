import type { IConfig } from './config.interface.js';

export default (): IConfig => ({
  dbURI: process.env.DB_URI || 'mongodb://localhost:27017/e-commerce',
  redisURL: process.env.REDIS_URL || 'redis://localhost:6379',
  port: parseInt(process.env.PORT || '3000'),
  encryptionKey: process.env.ENCRYPTION_KEY,
  userJwtKeys: {
    accessKey: process.env.USER_ACCESS_TOKEN_KEY,
    refreshKey: process.env.USER_REFRESH_TOKEN_KEY,
  },
  adminJwtKeys: {
    accessKey: process.env.ADMIN_ACCESS_TOKEN_KEY,
    refreshKey: process.env.ADMIN_REFRESH_TOKEN_KEY,
  },
  jwtExpiresIn: {
    accessKey: parseInt(process.env.JWT_ACCESS_EXPIRES_IN ?? '') || 15 * 60, // 15 min
    refreshKey:
      parseInt(process.env.JWT_REFRESH_EXPIRES_IN ?? '') || 24 * 60 * 60, // 1 day
  },
  googleClient: {
    secret: process.env.GOOGLE_CLIENT_SECRET,
    webIds: process.env.GOOGLE_CLIENT_IDS?.split(','),
  },
  googleMail: {
    user: process.env.GOOGLE_MAIL_APP_USER,
    password: process.env.GOOGLE_MAIL_APP_PASSWORD,
  },
  origins: process.env.ORIGINS?.split(',') || ['http://localhost:5173'],
  awsS3: {
    region: process.env.AWS_S3_REGION,
    accessKeyId: process.env.AWS_S3_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_S3_SECRET_ACCESS_KEY,
    bucket: process.env.AWS_S3_BUCKET,
  },
  firebaseServiceAccountPath: process.env.FIREBASE_SERVICE_ACCOUNT_PATH,
});
