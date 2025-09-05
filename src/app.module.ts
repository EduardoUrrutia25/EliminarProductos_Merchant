import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { VtexModule } from './vtex/vtex.module';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { AuthModule } from './auth/auth.module';


@Module({
  imports: [VtexModule, HttpModule,
     ConfigModule.forRoot({isGlobal:true}),
     ScheduleModule.forRoot(),
     VtexModule,
     AuthModule
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
