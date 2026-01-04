import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConnectedAccount } from './connected-account.entity';
import { AccountsService } from './accounts.service';
import { AccountsController } from './accounts.controller';
import { EncryptionService } from '../../common/services/encryption.service';

@Module({
  imports: [TypeOrmModule.forFeature([ConnectedAccount])],
  providers: [AccountsService, EncryptionService],
  controllers: [AccountsController],
  exports: [AccountsService],
})
export class AccountsModule {}
