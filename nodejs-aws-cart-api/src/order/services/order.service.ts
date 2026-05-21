import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Order } from '../models';
import { CreateOrderPayload, OrderStatus } from '../type';
import { OrderEntity } from '../../database/entities';

@Injectable()
export class OrderService {
  constructor(
    @InjectRepository(OrderEntity)
    private readonly ordersRepository: Repository<OrderEntity>,
  ) {}

  async getAll(): Promise<Order[]> {
    return this.ordersRepository.find();
  }

  async findById(orderId: string): Promise<Order | undefined> {
    const order = await this.ordersRepository.findOne({
      where: {
        id: orderId,
      },
    });

    return order ?? undefined;
  }

  async create(data: CreateOrderPayload): Promise<Order> {
    const order: Order = {
      ...data,
      statusHistory: [
        {
          comment: '',
          status: OrderStatus.Open,
          timestamp: Date.now(),
        },
      ],
    };

    const newOrder = this.ordersRepository.create(order);
    return this.ordersRepository.save(newOrder);
  }

  async update(orderId: string, data: Order): Promise<void> {
    const order = await this.findById(orderId);

    if (!order) {
      throw new Error('Order does not exist.');
    }

    await this.ordersRepository.save({
      ...data,
      id: orderId,
    });
  }
}
