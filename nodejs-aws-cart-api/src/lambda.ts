import { APIGatewayProxyEvent, Context } from 'aws-lambda';
import { configure as serverlessExpress } from '@codegenie/serverless-express';
import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import helmet from 'helmet';

import { AppModule } from './app.module';

type AsyncLambdaHandler = (
  event: APIGatewayProxyEvent,
  context: Context,
) => Promise<unknown>;

let cachedServer: AsyncLambdaHandler;

async function bootstrap(): Promise<AsyncLambdaHandler> {
  const app = await NestFactory.create(AppModule, new ExpressAdapter());

  app.enableCors({
    origin: (req, callback) => callback(null, true),
  });
  app.use(helmet());

  await app.init();

  const expressApp = app.getHttpAdapter().getInstance();

  return serverlessExpress({
    app: expressApp,
    resolutionMode: 'PROMISE',
  }) as unknown as AsyncLambdaHandler;
}

export const handler = async (
  event: APIGatewayProxyEvent,
  context: Context,
) => {
  if (!cachedServer) {
    cachedServer = await bootstrap();
  }

  return cachedServer(event, context);
};
