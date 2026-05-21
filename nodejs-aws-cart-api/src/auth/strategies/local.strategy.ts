import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Request } from 'express';

import { Strategy } from 'passport-local';

import { AuthService } from '../auth.service';

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  constructor(private authService: AuthService) {
    super({
      passReqToCallback: true,
      usernameField: 'username',
      passwordField: 'password',
    });
  }

  async validate(
    req: Request,
    username: string,
    password: string,
  ): Promise<any> {
    const resolvedUsername = username || (req.body?.name as string);
    const user = await this.authService.validateUser(resolvedUsername, password);

    if (!user) {
      throw new UnauthorizedException();
    }

    return user;
  }
}
