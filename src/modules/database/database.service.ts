import { Injectable, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { ExecuteQueryDto } from './database.controller';

export interface TableInfo {
  name: string;
  count: number;
}

export interface QueryResult {
  success: boolean;
  message?: string;
  data?: any[];
  rowCount?: number;
}

@Injectable()
export class DatabaseService {
  constructor(
    private dataSource: DataSource,
  ) {}

  async getTables(): Promise<TableInfo[]> {
    try {
      const queryRunner = this.dataSource.createQueryRunner();
      await queryRunner.connect();

      // Get all table names
      const tables = await queryRunner.query(`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_type = 'BASE TABLE'
        ORDER BY table_name
      `);

      const result: TableInfo[] = [];

      for (const table of tables) {
        const tableName = table.table_name;
        
        // Get row count for each table
        const countResult = await queryRunner.query(
          `SELECT COUNT(*) as count FROM "${tableName}"`
        );
        
        result.push({
          name: tableName,
          count: parseInt(countResult[0].count, 10),
        });
      }

      await queryRunner.release();
      return result;
    } catch (error) {
      console.error('Error fetching tables:', error);
      throw new InternalServerErrorException('Failed to load database tables');
    }
  }

  async executeQuery(dto: ExecuteQueryDto): Promise<QueryResult> {
    const { table, operation, where, updates } = dto;

    try {
      const queryRunner = this.dataSource.createQueryRunner();
      await queryRunner.connect();

      // Validate table exists
      const validTables = await queryRunner.query(`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_type = 'BASE TABLE'
      `);

      const tableNames = validTables.map(t => t.table_name);
      if (!tableNames.includes(table)) {
        await queryRunner.release();
        throw new BadRequestException(`Invalid table name: ${table}`);
      }

      let result: QueryResult;

      if (operation === 'select') {
        const whereClause = where ? `WHERE ${where}` : '';
        const query = `SELECT * FROM "${table}" ${whereClause} LIMIT 100`;
        
        const rows = await queryRunner.query(query);
        
        result = {
          success: true,
          message: `Retrieved ${rows.length} rows`,
          data: rows,
          rowCount: rows.length,
        };
      } else if (operation === 'update') {
        if (!updates) {
          await queryRunner.release();
          throw new BadRequestException('Updates field is required for UPDATE operation');
        }

        await queryRunner.startTransaction();

        try {
          // Build SET clause
          const setParts = Object.entries(updates).map(([key, value]) => {
            if (typeof value === 'string') {
              return `"${key}" = '${value.replace(/'/g, "''")}'`;
            } else if (value === null) {
              return `"${key}" = NULL`;
            } else if (typeof value === 'boolean') {
              return `"${key}" = ${value}`;
            } else {
              return `"${key}" = ${value}`;
            }
          });

          const setClause = setParts.join(', ');
          const whereClause = where ? `WHERE ${where}` : '';

          const query = `UPDATE "${table}" SET ${setClause} ${whereClause}`;
          const updateResult = await queryRunner.query(query);

          await queryRunner.commitTransaction();

          result = {
            success: true,
            message: `Updated ${updateResult[1] || 0} rows`,
            rowCount: updateResult[1] || 0,
          };
        } catch (error) {
          await queryRunner.rollbackTransaction();
          throw error;
        }
      } else if (operation === 'delete') {
        if (!where) {
          await queryRunner.release();
          throw new BadRequestException(
            'WHERE clause is required for DELETE operation to prevent accidental data loss'
          );
        }

        await queryRunner.startTransaction();

        try {
          const query = `DELETE FROM "${table}" WHERE ${where}`;
          const deleteResult = await queryRunner.query(query);

          await queryRunner.commitTransaction();

          result = {
            success: true,
            message: `Deleted ${deleteResult[1] || 0} rows`,
            rowCount: deleteResult[1] || 0,
          };
        } catch (error) {
          await queryRunner.rollbackTransaction();
          throw error;
        }
      } else {
        await queryRunner.release();
        throw new BadRequestException(`Invalid operation: ${operation}`);
      }

      await queryRunner.release();
      return result;
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      console.error('Database query error:', error);
      throw new InternalServerErrorException(`Query execution failed: ${error.message}`);
    }
  }
}
