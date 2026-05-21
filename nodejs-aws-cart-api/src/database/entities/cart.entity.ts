import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

import { CartItem, CartStatuses } from '../../cart/models';

@Entity({ name: 'carts' })
export class CartEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', unique: true })
  userId: string;

  @Column({ name: 'created_at', type: 'bigint' })
  createdAt: string;

  @Column({ name: 'updated_at', type: 'bigint' })
  updatedAt: string;

  @Column({ type: 'varchar' })
  status: CartStatuses;

  @Column({ type: 'jsonb', default: () => "'[]'" })
  items: CartItem[];
}
