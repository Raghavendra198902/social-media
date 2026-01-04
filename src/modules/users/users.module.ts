import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './user.entity';
import { UserPreference } from './user-preference.entity';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { PreferencesService } from './preferences.service';
import { PreferencesController } from './preferences.controller';

@Module({
  imports: [TypeOrmModule.forFeature([User, UserPreference])],
  providers: [UsersService, PreferencesService],
  controllers: [UsersController, PreferencesController],
  exports: [UsersService, PreferencesService],
})
export class UsersModule {}
