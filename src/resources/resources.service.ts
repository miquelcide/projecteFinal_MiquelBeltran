import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Resource } from './resource.model';
import type { CreateResourceDto } from './dto/create-resource.dto';
import type { UpdateResourceDto } from './dto/update-resource.dto';
import type { FindResourcesQueryDto } from './dto/find-resource-query.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, Repository } from 'typeorm';
import { User } from '../users/user.model'
import { AssignResourceDto } from './dto/assign-resource.dto';

@Injectable()
export class ResourcesService {
  constructor(
    @InjectRepository(Resource)
    private readonly resourceRepository: Repository<Resource>,
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>
  ){}

  findAll(query: FindResourcesQueryDto): Promise<Resource[]> {
    const { status, type } = query;
    const where: FindOptionsWhere<Resource> = {};

    if (type !== undefined){
      where.type=type;
    }

    if (status !== undefined){
      where.status = status;
    }

    return this.resourceRepository.find({where});

  }

  async findOne(id: number): Promise<Resource> {
    const resource = await this.resourceRepository.findOneBy({id});
    if (!resource) {
      throw new NotFoundException(`El recurs amb ID ${id} no existeix.`);
    }
    return resource;
  }

  create(createResourceDto: CreateResourceDto): Promise<Resource> {
    const newResource = this.resourceRepository.create ({
      ...createResourceDto,
      status: 'available',
      assignedToUserId: null,
      createdAt: new Date().toISOString()
    });

    return this.resourceRepository.save(newResource);
  }

  async update(id: number, updateResourceDto: UpdateResourceDto): Promise<Resource> {
    const currentResource = await this.findOne(id);

    const{
      name = currentResource.name,
      type = currentResource.type,
      status = currentResource.status,
      location = currentResource.location,
    } = updateResourceDto;

    const updatedResource = this.resourceRepository.create({
      ...currentResource,
      name,
      type,
      status,
      location
    });

    return this.resourceRepository.save(updatedResource);
  }


  async assign(id: number, assignResourceDto: AssignResourceDto): Promise<Resource> {
    const resource = await this.findOne(id);
    //console.log(resource.name)
    const user = await this.usersRepository.findOneBy({
      id: assignResourceDto.userId
    });

    if (!user){
      throw new NotFoundException(`Usuari amb if ${assignResourceDto.userId} no trobat`);
    }

    if (resource.status === 'assigned'){
      throw new BadRequestException(`El recurs amb id ${id} ja esta assignat`)
    }

    const assignedResource = this.resourceRepository.create({
      ...resource,
      status:'assigned',
      assignedToUserId: user.id
    })
  
    return this.resourceRepository.save(assignedResource);

  }

  async release(id: number): Promise<Resource> {
    const resource = await this.findOne(id);
    const releasedResource = this.resourceRepository.create({
      ...resource,
      status: 'available',
      assignedToUserId: null,
    });
    return this.resourceRepository.save(releasedResource);
  }

  async remove(id: number): Promise<Resource> {
    const resource = await this.findOne(id);
    return this.resourceRepository.remove(resource)
  }

}