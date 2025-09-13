// import { Module } from '@nestjs/common';
// import { NotificationsController } from './notifications.controller';
// import { NotificationsService } from './notifications.service';
// import { NotificationsGateway } from './notifications.gateway';

// @Module({
//   controllers: [NotificationsController],
//   providers: [NotificationsService, NotificationsGateway],
//   exports: [NotificationsService],
// })
// export class NotificationsModule {}


import { Module } from '@nestjs/common';
import { NotificationsGateway } from './notifications.gateway';
import { JwtModule } from '@nestjs/jwt';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';

@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'secretKey',
      signOptions: { expiresIn: '60m' },
    }),
  ],
  providers: [NotificationsGateway, NotificationsService],
  exports: [NotificationsService],
  controllers: [NotificationsController],
})
export class NotificationsModule {}
