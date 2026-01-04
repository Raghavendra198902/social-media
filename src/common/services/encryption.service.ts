import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

@Injectable()
export class EncryptionService {
  private readonly logger = new Logger(EncryptionService.name);
  private readonly algorithm = 'aes-256-cbc';
  private readonly key: Buffer;
  private readonly ivLength = 16;

  constructor(private readonly configService: ConfigService) {
    const encryptionKey = this.configService.get<string>('ENCRYPTION_KEY');
    
    if (!encryptionKey) {
      this.logger.warn('ENCRYPTION_KEY not set, using default (INSECURE for production!)');
      // Generate a key from a default string (should be set in env)
      this.key = crypto.scryptSync('default-encryption-key-change-me', 'salt', 32);
    } else {
      // Key should be 32 bytes for AES-256
      if (encryptionKey.length !== 64) {
        // If hex string is provided
        this.key = Buffer.from(encryptionKey.padEnd(64, '0').substring(0, 64), 'hex');
      } else {
        this.key = Buffer.from(encryptionKey, 'hex');
      }
    }
  }

  /**
   * Encrypt a string using AES-256-CBC
   * @param text Plain text to encrypt
   * @returns Encrypted string in format: iv:encryptedData
   */
  encrypt(text: string): string {
    try {
      // Generate a random IV for each encryption
      const iv = crypto.randomBytes(this.ivLength);
      
      // Create cipher
      const cipher = crypto.createCipheriv(this.algorithm, this.key, iv);
      
      // Encrypt the text
      let encrypted = cipher.update(text, 'utf8', 'hex');
      encrypted += cipher.final('hex');
      
      // Return IV + encrypted data (both as hex)
      return `${iv.toString('hex')}:${encrypted}`;
    } catch (error) {
      this.logger.error(`Encryption failed: ${error.message}`);
      throw new Error('Failed to encrypt data');
    }
  }

  /**
   * Decrypt a string encrypted with AES-256-CBC
   * @param encryptedText Encrypted string in format: iv:encryptedData
   * @returns Decrypted plain text
   */
  decrypt(encryptedText: string): string {
    try {
      // Split IV and encrypted data
      const parts = encryptedText.split(':');
      
      if (parts.length !== 2) {
        throw new Error('Invalid encrypted text format');
      }

      const iv = Buffer.from(parts[0], 'hex');
      const encryptedData = parts[1];

      // Create decipher
      const decipher = crypto.createDecipheriv(this.algorithm, this.key, iv);
      
      // Decrypt the data
      let decrypted = decipher.update(encryptedData, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      
      return decrypted;
    } catch (error) {
      this.logger.error(`Decryption failed: ${error.message}`);
      throw new Error('Failed to decrypt data');
    }
  }

  /**
   * Encrypt an object (converts to JSON first)
   * @param obj Object to encrypt
   * @returns Encrypted string
   */
  encryptObject(obj: any): string {
    const jsonString = JSON.stringify(obj);
    return this.encrypt(jsonString);
  }

  /**
   * Decrypt to an object
   * @param encryptedText Encrypted string
   * @returns Decrypted object
   */
  decryptObject<T>(encryptedText: string): T {
    const jsonString = this.decrypt(encryptedText);
    return JSON.parse(jsonString) as T;
  }

  /**
   * Hash a string using SHA-256 (one-way, for passwords/keys)
   * @param text Text to hash
   * @returns Hex encoded hash
   */
  hash(text: string): string {
    return crypto.createHash('sha256').update(text).digest('hex');
  }

  /**
   * Generate a secure random token
   * @param length Length in bytes (default 32)
   * @returns Hex encoded random token
   */
  generateToken(length: number = 32): string {
    return crypto.randomBytes(length).toString('hex');
  }

  /**
   * Generate HMAC signature
   * @param data Data to sign
   * @param secret Secret key
   * @returns Hex encoded signature
   */
  generateHmac(data: string, secret: string): string {
    return crypto.createHmac('sha256', secret).update(data).digest('hex');
  }

  /**
   * Verify HMAC signature
   * @param data Original data
   * @param signature Signature to verify
   * @param secret Secret key
   * @returns True if signature is valid
   */
  verifyHmac(data: string, signature: string, secret: string): boolean {
    const expectedSignature = this.generateHmac(data, secret);
    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSignature)
    );
  }
}
