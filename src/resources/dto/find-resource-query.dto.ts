import { IsIn, IsOptional } from 'class-validator';
import { RESOURCE_TYPE, RESOURCE_STATUS } from '../resource.model';
import type { ResourceType, ResourceStatus } from '../resource.model';

export class FindResourcesQueryDto {
  @IsIn(RESOURCE_TYPE)
  @IsOptional()
  type?: ResourceType;

  @IsIn(RESOURCE_STATUS)
  @IsOptional()
  status?: ResourceStatus;
}
