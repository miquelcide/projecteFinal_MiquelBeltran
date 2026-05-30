import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import type { CreateUserDto } from './dto/create-user.dto';
import type { FindUsersQueryDto } from './dto/find-users-query.dto';
import type { UpdateUserDto } from './dto/update-user.dto';
import { User } from './user.model';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import OpenAI from 'openai';
import 'dotenv/config';
import { ParseResourceAssignmentDto } from './dto/parse-resource-assignment.dto';
import { Resource } from 'src/resources/resource.model';
import { ResourcesService } from 'src/resources/resources.service';

type ResourceAssignmentIds = {
  userId: number;
  resourceId: number;
};

@Injectable()
export class UsersService {
  private client?: OpenAI;
  private readonly model = process.env.OPENAI_MODEL ?? 'gpt-4.1-mini';

  constructor(
    @InjectRepository(User)
    private readonly usersRepositoty: Repository<User>,
    private readonly resourcesService: ResourcesService,
  ) {}

  findAll(query: FindUsersQueryDto): Promise<User[]> {
    const { active, role } = query;

    const where: Partial<User> = {};

    if (active !== undefined) {
      where.active = active;
    }
    if (role !== undefined) {
      where.role = role;
    }
    return this.usersRepositoty.find({ where });
  }

  async findOne(id: number): Promise<User> {
    const user = await this.usersRepositoty.findOneBy({ id });
    if (!user) {
      throw new NotFoundException(`Usuari amb id ${id} no trobat`);
    }
    return user;
  }

  create(createUserDto: CreateUserDto): Promise<User> {
    const newUser: Partial<User> = {
      //id: this.users.length + 1,
      name: createUserDto.name,
      email: createUserDto.email,
      role: createUserDto.role,
      active: true,
      createdAt: new Date().toISOString(),
    };

    return this.usersRepositoty.save(newUser);
  }

  async update(id: number, updateUserDto: UpdateUserDto): Promise<User> {
    const user = await this.findOne(id);

    const {
      name = user.name,
      email = user.email,
      role = user.role,
      active = user.active,
    } = updateUserDto;

    return this.usersRepositoty.save({ ...user, name, email, role, active });
  }

  async remove(id: number): Promise<User> {
    const user = await this.findOne(id);
    return this.usersRepositoty.remove(user);
  }

  async parseResourceAssignment(
    parseResourceAssignmentDto: ParseResourceAssignmentDto,
  ): Promise<Resource> {
    const response = await this.getClient().responses.create({
      model: this.model,
      input: [
        {
          role: 'system',
          content:
            'Extract resource assignment ids from the user command. Return only JSON with exactly this shape: {"userId":"number", "resourceId":"number"}. If either id is missing, return {"error":"missing_fields"}.',
        },
        {
          role: 'user',
          content: parseResourceAssignmentDto.command,
        },
      ],
    });
    const parsedAssignment = this.parseAssignmentJson(response.output_text);

    if ('error' in parsedAssignment) {
      throw new BadRequestException('userId and resourceId are required');
    }
    return this.resourcesService.assign(parsedAssignment.resourceId, {
      userId: parsedAssignment.userId,
    });
  }

  private getClient(): OpenAI {
    if (!process.env.OPENAI_API_KEY) {
      throw new InternalServerErrorException('OPENAI_API_KEY no configurada');
    }
    this.client ??= new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
    return this.client;
  }

  private parseAssignmentJson(
    outputText: string,
  ): ResourceAssignmentIds | { error: string } {
    const jsonMatch = outputText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new BadRequestException('OpenAI did not return valid JSON');
    }

    let parsed: unknown;

    try {
      parsed = JSON.parse(jsonMatch[0]);
    } catch {
      throw new BadRequestException('OpenAI did not return valid JSON');
    }

    if (typeof parsed === 'object' && parsed !== null && 'error' in parsed) {
      return { error: String(parsed.error) };
    }

    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      !('userId' in parsed) ||
      !('resourceId' in parsed)
      //||
      // typeof parsed.userId !== 'number' ||
      // typeof parsed.resourceId !== 'number'  
    ) {
      throw new BadRequestException(
        'OpenAI did not return userId and resourceId',
      );
    }

    //Convertim els valors a Número de manera segura (solució al text "1")
    const userIdConverted = Number(parsed.userId);
    const resourceIdConverted = Number(parsed.resourceId);

    //Validem si la conversió ha fallat (és a dir, si no eren números vàlids)
    if (isNaN(userIdConverted) || isNaN(resourceIdConverted)) {
      throw new BadRequestException(
        'OpenAI returned values that are not valid numbers',
      );
    }

    return {
      userId: userIdConverted,
      resourceId: resourceIdConverted,
    };
  }
}
