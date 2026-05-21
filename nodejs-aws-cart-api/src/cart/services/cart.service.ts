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
      created_at: Number(entity.createdAt),
      updated_at: Number(entity.updatedAt),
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
    const timestamp = Date.now();

    const userCart = this.cartRepository.create({
      userId,
      createdAt: String(timestamp),
      updatedAt: String(timestamp),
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

    userCart.updated_at = Date.now();

    await this.cartRepository.update(
      {
        id: userCart.id,
      },
      {
        updatedAt: String(userCart.updated_at),
        items: userCart.items,
      },
    );

    return userCart;
  }

  async removeByUserId(userId: string): Promise<void> {
    await this.cartRepository.delete({ userId });
  }
}
