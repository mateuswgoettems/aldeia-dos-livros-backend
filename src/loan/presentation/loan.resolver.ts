import { Args, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { LoanService } from '../application/loan.service';
import { LoanObject, PaginatedLoansObject } from './graphql/loan.type';
import { CreateLoanInput, LoanFilterInput } from './graphql/loan.input';
import { PaginationInput } from '../../common/pagination/pagination.input';
import { toLoanObject } from './graphql/loan.mapper';
import { GqlAuthGuard } from '../../common/guards/gql-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../auth/domain/auth-payload.interface';

@Resolver(() => LoanObject)
@UseGuards(GqlAuthGuard, RolesGuard)
export class LoanResolver {
  constructor(private readonly service: LoanService) {}

  @Query(() => PaginatedLoansObject)
  @Roles('OPERATOR')
  async loans(
    @Args('pagination', { type: () => PaginationInput, nullable: true })
    pagination?: PaginationInput,
    @Args('filter', { type: () => LoanFilterInput, nullable: true })
    filter?: LoanFilterInput,
  ): Promise<PaginatedLoansObject> {
    const result = await this.service.findAll(pagination, filter);
    return { ...result, items: result.items.map(toLoanObject) };
  }

  @Query(() => [LoanObject], {
    description:
      'Every overdue loan, unpaginated on purpose: the list is bounded by how many books are late, a number a library works to keep small, and the operator screen needs all of them to be useful. Revisit if a backlog ever makes this a page.',
  })
  @Roles('OPERATOR')
  async overdueLoans(): Promise<LoanObject[]> {
    const loans = await this.service.findOverdue();
    return loans.map(toLoanObject);
  }

  @Query(() => [LoanObject], {
    description:
      "The caller's own loans, unpaginated: bounded by one reader's history.",
  })
  @UseGuards(GqlAuthGuard)
  async myLoans(@CurrentUser() currentUser: JwtPayload): Promise<LoanObject[]> {
    if (currentUser.entityType !== 'user') return [];
    const loans = await this.service.findByUser(currentUser.sub);
    return loans.map(toLoanObject);
  }

  @Query(() => LoanObject)
  @Roles('OPERATOR')
  async loan(@Args('id', { type: () => Int }) id: number): Promise<LoanObject> {
    return toLoanObject(await this.service.findOne(id));
  }

  @Mutation(() => LoanObject)
  @Roles('OPERATOR')
  async createLoan(
    @CurrentUser() currentUser: JwtPayload,
    @Args('input') input: CreateLoanInput,
  ): Promise<LoanObject> {
    return toLoanObject(await this.service.create(input, currentUser.sub));
  }

  @Mutation(() => Boolean)
  @Roles('OPERATOR')
  removeLoan(@Args('id', { type: () => Int }) id: number): Promise<boolean> {
    return this.service.remove(id);
  }
}
