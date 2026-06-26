import { Field, InputType, Int, PartialType } from '@nestjs/graphql';
import { IsEnum, IsInt } from 'class-validator';
import { CopyStatus } from '@prisma/client';

@InputType()
export class CreateCopyInput {
  @Field(() => Int)
  @IsInt()
  publicationId: number;

  @Field(() => CopyStatus, { nullable: true })
  @IsEnum(CopyStatus)
  status?: CopyStatus;
}

@InputType()
export class UpdateCopyInput extends PartialType(CreateCopyInput) {}
