import { IsString, IsNotEmpty, IsIn, IsOptional } from 'class-validator';
import { RESOURCE_TYPE, RESOURCE_STATUS } from '../resource.model';
import type { ResourceType, ResourceStatus } from '../resource.model';

export class UpdateResourceDto {
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  name?: string;

  @IsIn(RESOURCE_TYPE)
  @IsOptional()
  type?: ResourceType;

  @IsIn(RESOURCE_STATUS)
  @IsOptional()
  status?: ResourceStatus;

  @IsString()
  @IsNotEmpty()
  @IsOptional()
  location?: string;
}
