import { Field, InputType, Int, PartialType } from '@nestjs/graphql';
import { IsEnum, IsInt, IsOptional } from 'class-validator';
import { CopyStatus } from '@prisma/client';

@InputType()
export class CreateCopyInput {
  @Field(() => Int)
  @IsInt()
  publicationId: number;

  @Field(() => CopyStatus, { nullable: true })
  @IsOptional()
  @IsEnum(CopyStatus)
  status?: CopyStatus;
}

@InputType()
export class UpdateCopyInput extends PartialType(CreateCopyInput) {}

@InputType()
export class CopyFilterInput {
  @Field(() => CopyStatus, { nullable: true })
  @IsOptional()
  @IsEnum(CopyStatus)
  status?: CopyStatus;

  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsInt()
  publicationId?: number;
}
