import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

import { Address, OrderStatus } from '../../order/type';

type OrderItem = { productId: string; count: number };
type StatusHistoryItem = {
  status: OrderStatus;
  timestamp: number;
  comment: string;
};

@Entity({ name: 'orders' })
export class OrderEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id' })
  userId: string;

  @Column({ name: 'cart_id' })
  cartId: string;

  @Column({ type: 'jsonb', default: () => "'[]'" })
  items: OrderItem[];

  @Column({ type: 'jsonb' })
  address: Address;

  @Column({ type: 'double precision' })
  total: number;

  @Column({ name: 'status_history', type: 'jsonb', default: () => "'[]'" })
  statusHistory: StatusHistoryItem[];
}