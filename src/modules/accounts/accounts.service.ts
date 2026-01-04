import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConnectedAccount, PlatformType, AccountStatus } from './connected-account.entity';
import { EncryptionService } from '../../common/services/encryption.service';

@Injectable()
export class AccountsService {
  constructor(
    @InjectRepository(ConnectedAccount)
    private readonly accountRepository: Repository<ConnectedAccount>,
    private readonly encryptionService: EncryptionService,
  ) {}

  async connectAccount(
    userId: string,
    platform: PlatformType,
    token: string,
    refreshToken?: string,
    scopes?: string[],
  ): Promise<ConnectedAccount> {
    // Check if account already exists for this platform
    const existingAccount = await this.accountRepository.findOne({
      where: { userId, platform, status: AccountStatus.ACTIVE },
    });

    if (existingAccount) {
      // Update existing account
      existingAccount.encryptedToken = this.encryptionService.encrypt(token);
      existingAccount.refreshToken = refreshToken ? this.encryptionService.encrypt(refreshToken) : null;
      existingAccount.username = token; // Store username
      existingAccount.lastSyncAt = new Date();
      return this.accountRepository.save(existingAccount);
    }

    // Create new account
    const account = this.accountRepository.create({
      userId,
      platform,
      encryptedToken: this.encryptionService.encrypt(token),
      refreshToken: refreshToken ? this.encryptionService.encrypt(refreshToken) : null,
      username: token, // Store username
      scopes,
      status: AccountStatus.ACTIVE,
      lastSyncAt: new Date(),
    });
    return this.accountRepository.save(account);
  }

  async getActiveAccounts(userId: string): Promise<ConnectedAccount[]> {
    const accounts = await this.accountRepository.find({
      where: { userId, status: AccountStatus.ACTIVE },
    });
    
    // Decrypt tokens for use
    return accounts.map(account => ({
      ...account,
      encryptedToken: this.encryptionService.decrypt(account.encryptedToken),
      refreshToken: account.refreshToken ? this.encryptionService.decrypt(account.refreshToken) : null,
    }));
  }

  async getAccountByPlatform(
    userId: string,
    platform: PlatformType,
  ): Promise<ConnectedAccount | null> {
    const account = await this.accountRepository.findOne({
      where: { userId, platform, status: AccountStatus.ACTIVE },
    });
    
    if (!account) return null;
    
    // Decrypt tokens for use
    return {
      ...account,
      encryptedToken: this.encryptionService.decrypt(account.encryptedToken),
      refreshToken: account.refreshToken ? this.encryptionService.decrypt(account.refreshToken) : null,
    };
  }

  async updateAccountStatus(
    accountId: string,
    status: AccountStatus,
  ): Promise<void> {
    await this.accountRepository.update(accountId, { status });
  }

  async disconnectAccount(
    userId: string,
    platform: PlatformType,
  ): Promise<void> {
    await this.accountRepository.delete({
      userId,
      platform,
    });
  }
}
