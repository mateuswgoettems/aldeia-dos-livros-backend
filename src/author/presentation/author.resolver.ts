import { Args, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { AuthorService } from '../application/author.service';
import { AuthorObject } from './graphql/author.type';
import { CreateAuthorInput, UpdateAuthorInput } from './graphql/author.input';
import { toAuthorObject } from './graphql/author.mapper';
import { GqlAuthGuard } from '../../common/guards/gql-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@Resolver(() => AuthorObject)
@UseGuards(GqlAuthGuard, RolesGuard)
export class AuthorResolver {
  constructor(private readonly service: AuthorService) {}

  @Query(() => [AuthorObject])
  async authors(): Promise<AuthorObject[]> {
    const authors = await this.service.findAll();
    return authors.map(toAuthorObject);
  }

  @Query(() => AuthorObject)
  async author(
    @Args('id', { type: () => Int }) id: number,
  ): Promise<AuthorObject> {
    return toAuthorObject(await this.service.findOne(id));
  }

  @Mutation(() => AuthorObject)
  @Roles('OPERATOR')
  async createAuthor(
    @Args('input') input: CreateAuthorInput,
  ): Promise<AuthorObject> {
    return toAuthorObject(await this.service.create(input));
  }

  @Mutation(() => AuthorObject)
  @Roles('OPERATOR')
  async updateAuthor(
    @Args('id', { type: () => Int }) id: number,
    @Args('input') input: UpdateAuthorInput,
  ): Promise<AuthorObject> {
    return toAuthorObject(await this.service.update(id, input));
  }

  @Mutation(() => Boolean)
  @Roles('OPERATOR')
  removeAuthor(@Args('id', { type: () => Int }) id: number): Promise<boolean> {
    return this.service.remove(id);
  }
}
