import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { OrganizationsModule } from './organizations/organizations.module';
import { CampaignsModule } from './campaigns/campaigns.module';
import { DonationsModule } from './donations/donations.module';
import { WalletsModule } from './wallets/wallets.module';
import { PaymentsModule } from './payments/payments.module';
import { CommentsModule } from './comments/comments.module';
import { UpdatesModule } from './updates/updates.module';
import { CategoriesModule } from './categories/categories.module';
import { SearchModule } from './search/search.module';
import { NotificationsModule } from './notifications/notifications.module';
import { ChatModule } from './chat/chat.module';
import { VolunteeringModule } from './volunteering/volunteering.module';
import { EventsModule } from './events/events.module';
import { FilesModule } from './files/files.module';
import { ArticlesModule } from './articles/articles.module';
import { AdminModule } from './admin/admin.module';
import { WebhooksModule } from './webhooks/webhooks.module';
import { ReportsModule } from './reports/reports.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    AuthModule,
    UsersModule,
    OrganizationsModule,
    CampaignsModule,
    DonationsModule,
    WalletsModule,
    PaymentsModule,
    CommentsModule,
    UpdatesModule,
    CategoriesModule,
    SearchModule,
    NotificationsModule,
    ChatModule,
    VolunteeringModule,
    EventsModule,
    FilesModule,
    ArticlesModule,
    AdminModule,
    WebhooksModule,
    ReportsModule,
  ],
})
export class AppModule {}