import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { User } from '../models';
import { UserEntity } from '../../database/entities';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly usersRepository: Repository<UserEntity>,
  ) {}

  private toModel(entity: UserEntity): User {
    return {
      id: entity.id,
      name: entity.name,
      email: entity.email,
      password: entity.password,
    };
  }

  async findOne(name: string): Promise<User | undefined> {
    const user = await this.usersRepository.findOne({ where: { name } });
    return user ? this.toModel(user) : undefined;
  }

  async createOne({ name, password, email }: User): Promise<User> {
    const user = this.usersRepository.create({
      name,
      password,
      email,
    });

    const savedUser = await this.usersRepository.save(user);

    return this.toModel(savedUser);
  }
}
