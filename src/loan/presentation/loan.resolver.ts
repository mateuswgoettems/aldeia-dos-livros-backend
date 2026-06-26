import { Args, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { LoanService } from '../application/loan.service';
import { LoanObject } from './graphql/loan.type';
import { CreateLoanInput } from './graphql/loan.input';
import { GqlAuthGuard } from '../../common/guards/gql-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@Resolver(() => LoanObject)
@UseGuards(GqlAuthGuard, RolesGuard)
export class LoanResolver {
  constructor(private readonly service: LoanService) {}

  @Query(() => [LoanObject])
  @Roles('OPERATOR')
  loans(): Promise<LoanObject[]> {
    return this.service.findAll();
  }

  @Query(() => LoanObject)
  @Roles('OPERATOR')
  loan(@Args('id', { type: () => Int }) id: number): Promise<LoanObject> {
    return this.service.findOne(id);
  }

  @Mutation(() => LoanObject)
  @Roles('OPERATOR')
  createLoan(@Args('input') input: CreateLoanInput): Promise<LoanObject> {
    return this.service.create(input);
  }

  @Mutation(() => Boolean)
  @Roles('OPERATOR')
  removeLoan(@Args('id', { type: () => Int }) id: number): Promise<boolean> {
    return this.service.remove(id);
  }
}
