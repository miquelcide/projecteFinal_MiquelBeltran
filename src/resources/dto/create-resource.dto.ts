import { IsNotEmpty, IsString, IsIn } from 'class-validator';
import { RESOURCE_TYPE } from '../resource.model';
import type { ResourceType } from '../resource.model';

export class CreateResourceDto {
  @IsString()
  @IsNotEmpty({ message: 'El nom és obligatori i no pot estar buit' })
  name!: string;

  @IsIn(RESOURCE_TYPE, { message: 'El tipus no és vàlid' })
  type!: ResourceType;

  @IsString()
  @IsNotEmpty({ message: 'La ubicació és obligatòria i no pot estar buida' })
  location!: string;
}
