import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from '../application/auth.service';
import { AuthToken } from './graphql/auth-token.type';
import { LoginInput } from './graphql/login.input';
import { ChangePasswordInput } from './graphql/change-password.input';
import { SignUpInput } from './graphql/sign-up.input';
import { GqlAuthGuard } from '../../common/guards/gql-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../domain/auth-payload.interface';
import { GqlThrottlerGuard } from '../../common/guards/gql-throttler.guard';

/**
 * Tighter than the rest of the API: these four mutations are the ones worth
 * hammering. Milliseconds, as @nestjs/throttler v5 expects.
 */
const AUTH_THROTTLE = {
  limit: parseInt(process.env.AUTH_THROTTLE_LIMIT ?? '20', 10),
  ttl: parseInt(process.env.THROTTLE_TTL ?? '60000', 10),
};

@Resolver()
// Per address, and only where an address could be established — a visitor
// proxied by the frontend is counted by their own, never by the frontend's.
// Password guessing against one account is limited separately, per email,
// in AuthService.
@UseGuards(GqlThrottlerGuard)
@Throttle({ default: AUTH_THROTTLE })
export class AuthResolver {
  constructor(private readonly authService: AuthService) {}

  @Mutation(() => AuthToken)
  login(@Args('input') input: LoginInput): Promise<AuthToken> {
    return this.authService.login(input.email, input.password);
  }

  @Mutation(() => AuthToken)
  signUp(@Args('input') input: SignUpInput): Promise<AuthToken> {
    return this.authService.signUp(input);
  }

  @Mutation(() => AuthToken)
  refreshToken(@Args('token') token: string): Promise<AuthToken> {
    return this.authService.refreshToken(token);
  }

  @Mutation(() => Boolean, {
    description: "Revokes the caller's session. Other devices stay signed in.",
  })
  @UseGuards(GqlAuthGuard)
  logout(@CurrentUser() currentUser: JwtPayload): Promise<boolean> {
    return this.authService.logout(currentUser);
  }

  @Mutation(() => AuthToken)
  @UseGuards(GqlAuthGuard)
  changePassword(
    @CurrentUser() currentUser: JwtPayload,
    @Args('input') input: ChangePasswordInput,
  ): Promise<AuthToken> {
    return this.authService.changePassword(
      currentUser.sub,
      currentUser.entityType,
      input,
    );
  }
}
