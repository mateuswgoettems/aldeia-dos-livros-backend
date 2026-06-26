import { Args, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { PublicationService } from '../application/publication.service';
import { PublicationObject } from './graphql/publication.type';
import {
  CreatePublicationInput,
  UpdatePublicationInput,
} from './graphql/publication.input';
import { GqlAuthGuard } from '../../common/guards/gql-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@Resolver(() => PublicationObject)
@UseGuards(GqlAuthGuard, RolesGuard)
export class PublicationResolver {
  constructor(private readonly service: PublicationService) {}

  @Query(() => [PublicationObject])
  publications(): Promise<PublicationObject[]> {
    return this.service.findAll();
  }

  @Query(() => PublicationObject)
  publication(
    @Args('id', { type: () => Int }) id: number,
  ): Promise<PublicationObject> {
    return this.service.findOne(id);
  }

  @Mutation(() => PublicationObject)
  @Roles('OPERATOR')
  createPublication(
    @Args('input') input: CreatePublicationInput,
  ): Promise<PublicationObject> {
    return this.service.create(input);
  }

  @Mutation(() => PublicationObject)
  @Roles('OPERATOR')
  updatePublication(
    @Args('id', { type: () => Int }) id: number,
    @Args('input') input: UpdatePublicationInput,
  ): Promise<PublicationObject> {
    return this.service.update(id, input);
  }

  @Mutation(() => Boolean)
  @Roles('OPERATOR')
  removePublication(
    @Args('id', { type: () => Int }) id: number,
  ): Promise<boolean> {
    return this.service.remove(id);
  }
}
