import { Module } from '@nestjs/common';
import { VtexController } from './vtex.controller';
import { VtexService } from './vtex.service';
import { HttpModule } from '@nestjs/axios';
import { SqlTokenService } from './sql-token.service';

@Module({
  imports: [HttpModule],
  controllers: [VtexController],
  providers: [VtexService, SqlTokenService]
})
export class VtexModule {}
