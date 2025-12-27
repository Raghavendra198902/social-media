import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConnectedAccount, PlatformType, AccountStatus } from './connected-account.entity';

@Injectable()
export class AccountsService {
  constructor(
    @InjectRepository(ConnectedAccount)
    private readonly accountRepository: Repository<ConnectedAccount>,
  ) {}

  async connectAccount(
    userId: string,
    platform: PlatformType,
    token: string,
    refreshToken?: string,
    scopes?: string[],
  ): Promise<ConnectedAccount> {
    const account = this.accountRepository.create({
      userId,
      platform,
      encryptedToken: token, // TODO: Encrypt token
      refreshToken,
      scopes,
      status: AccountStatus.ACTIVE,
    });
    return this.accountRepository.save(account);
  }

  async getActiveAccounts(userId: string): Promise<ConnectedAccount[]> {
    return this.accountRepository.find({
      where: { userId, status: AccountStatus.ACTIVE },
    });
  }

  async getAccountByPlatform(
    userId: string,
    platform: PlatformType,
  ): Promise<ConnectedAccount | null> {
    return this.accountRepository.findOne({
      where: { userId, platform, status: AccountStatus.ACTIVE },
    });
  }

  async updateAccountStatus(
    accountId: string,
    status: AccountStatus,
  ): Promise<void> {
    await this.accountRepository.update(accountId, { status });
  }
}
