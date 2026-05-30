import { Module, forwardRef } from '@nestjs/common';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './user.model'
import { ResourcesModule } from 'src/resources/resources.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([User]), 
    forwardRef(() => ResourcesModule), //afegit
  ],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [TypeOrmModule] //afegit
})
export class UsersModule {}
