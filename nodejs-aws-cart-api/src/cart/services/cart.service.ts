import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Cart, CartStatuses } from '../models';
import { PutCartPayload } from '../../order/type';
import { CartEntity } from '../../database/entities';

@Injectable()
export class CartService {
  constructor(
    @InjectRepository(CartEntity)
    private readonly cartRepository: Repository<CartEntity>,
  ) {}

  private toModel(entity: CartEntity): Cart {
    return {
      id: entity.id,
      user_id: entity.userId,
      created_at: entity.createdAt.getTime(),
      updated_at: entity.updatedAt.getTime(),
      status: entity.status,
      items: entity.items,
    };
  }

  async findByUserId(userId: string): Promise<Cart | undefined> {
    const cart = await this.cartRepository.findOne({
      where: {
        userId,
      },
    });

    return cart ? this.toModel(cart) : undefined;
  }

  async createByUserId(userId: string): Promise<Cart> {
    const userCart = this.cartRepository.create({
      userId,
      status: CartStatuses.OPEN,
      items: [],
    });

    const savedCart = await this.cartRepository.save(userCart);
    return this.toModel(savedCart);
  }

  async findOrCreateByUserId(userId: string): Promise<Cart> {
    const userCart = await this.findByUserId(userId);

    if (userCart) {
      return userCart;
    }

    return this.createByUserId(userId);
  }

  async updateByUserId(userId: string, payload: PutCartPayload): Promise<Cart> {
    const userCart = await this.findOrCreateByUserId(userId);

    const index = userCart.items.findIndex(
      ({ product }) => product.id === payload.product.id,
    );

    if (index === -1) {
      userCart.items.push(payload);
    } else if (payload.count === 0) {
      userCart.items.splice(index, 1);
    } else {
      userCart.items[index] = payload;
    }

    const entity = await this.cartRepository.findOne({
      where: {
        id: userCart.id,
      },
    });

    if (!entity) {
      return userCart;
    }

    entity.items = userCart.items;
    const updated = await this.cartRepository.save(entity);

    return this.toModel(updated);
  }

  async removeByUserId(userId: string): Promise<void> {
    await this.cartRepository.delete({ userId });
  }
}
