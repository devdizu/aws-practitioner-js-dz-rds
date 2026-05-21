import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { OrderModule } from '../order/order.module';
import { CartEntity } from '../database/entities';

import { CartController } from './cart.controller';
import { CartService } from './services';

@Module({
  imports: [OrderModule, TypeOrmModule.forFeature([CartEntity])],
  providers: [CartService],
  controllers: [CartController],
})
export class CartModule {}
