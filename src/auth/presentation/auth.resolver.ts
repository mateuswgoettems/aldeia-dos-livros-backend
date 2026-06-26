import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { AuthService } from '../application/auth.service';
import { AuthToken } from './graphql/auth-token.type';
import { LoginInput } from './graphql/login.input';

@Resolver()
export class AuthResolver {
  constructor(private readonly authService: AuthService) {}

  @Mutation(() => AuthToken)
  login(@Args('input') input: LoginInput): Promise<AuthToken> {
    return this.authService.login(input.email, input.password);
  }

  @Mutation(() => AuthToken)
  refreshToken(@Args('token') token: string): Promise<AuthToken> {
    return this.authService.refreshToken(token);
  }
}
