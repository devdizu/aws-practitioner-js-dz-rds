import { Module } from '@nestjs/common';

import { AppController } from './app.controller';

import { CartModule } from './cart/cart.module';
import { AuthModule } from './auth/auth.module';
import { OrderModule } from './order/order.module';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import {
  GetSecretValueCommand,
  SecretsManagerClient,
} from '@aws-sdk/client-secrets-manager';

import { CartEntity, OrderEntity, UserEntity } from './database/entities';

type DbSecret = {
  username?: string;
  password?: string;
};

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => {
        let username = configService.get<string>('DB_USER', 'postgres');
        let password = configService.get<string>('DB_PASSWORD', 'postgres');
        const secretArn = configService.get<string>('DB_SECRET_ARN', '');

        if (secretArn) {
          const client = new SecretsManagerClient({
            region: process.env.AWS_REGION,
          });
          const response = await client.send(
            new GetSecretValueCommand({
              SecretId: secretArn,
            }),
          );

          if (response.SecretString) {
            const secret = JSON.parse(response.SecretString) as DbSecret;
            username = secret.username ?? username;
            password = secret.password ?? password;
          }
        }

        return {
          type: 'postgres' as const,
          host: configService.get<string>('DB_HOST', 'localhost'),
          port: Number(configService.get<string>('DB_PORT', '5432')),
          username,
          password,
          database: configService.get<string>('DB_NAME', 'cartdb'),
          entities: [UserEntity, CartEntity, OrderEntity],
          retryAttempts: 2,
          retryDelay: 1000,
          verboseRetryLog: true,
          ssl: {
            rejectUnauthorized: false,
          },
          extra: {
            connectionTimeoutMillis: 5000,
            ssl: {
              rejectUnauthorized: false,
            },
          },
          synchronize: true,
        };
      },
    }),
    AuthModule,
    CartModule,
    OrderModule,
  ],
  controllers: [AppController],
  providers: [],
})
export class AppModule {}
