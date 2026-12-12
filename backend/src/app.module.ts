import { Module } from "@nestjs/common";

import { ScheduleModule } from "@nestjs/schedule";
import { ApiTokenModule } from "./apiToken/apiToken.module";
import { AuthModule } from "./auth/auth.module";

import { existsSync } from "fs";
import { join } from "path";
import { I18nModule } from "nestjs-i18n";

import { APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { AppCacheModule } from "./cache/cache.module";
import { AppController } from "./app.controller";
import { ClamScanModule } from "./clamscan/clamscan.module";
import { ConfigModule } from "./config/config.module";
import { EmailModule } from "./email/email.module";
import { FileModule } from "./file/file.module";
import { JobsModule } from "./jobs/jobs.module";
import { OAuthModule } from "./oauth/oauth.module";
import { PrismaModule } from "./prisma/prisma.module";
import { ReverseShareModule } from "./reverseShare/reverseShare.module";
import { ShareModule } from "./share/share.module";
import { MetricsModule } from "./metrics/metrics.module";
import { UploadModule } from "./upload/upload.module";
import { UserModule } from "./user/user.module";
import { WebhookModule } from "./webhook/webhook.module";
import { SystemModule } from "./system/system.module";
import { AdminNoticeModule } from "./adminNotice/adminNotice.module";
import { PasteModule } from "./paste/paste.module";

import { SystemLanguageResolver } from "./i18n/systemLanguage.resolver";

const i18nPath = existsSync(join(__dirname, "../i18n"))
  ? join(__dirname, "../i18n")
  : join(__dirname, "i18n");

@Module({
  imports: [
    ConfigModule,
    AuthModule,
    ApiTokenModule,
    ShareModule,
    FileModule,
    UploadModule,
    MetricsModule,
    WebhookModule,
    EmailModule,
    PrismaModule,
    JobsModule,
    UserModule,
    SystemModule,
    AdminNoticeModule,
    PasteModule,
    ThrottlerModule.forRoot([
      {
        ttl: 60 * 1000,
        limit: 100,
      },
    ]),
    ScheduleModule.forRoot(),
    ClamScanModule,
    ReverseShareModule,
    OAuthModule,
    AppCacheModule,
    I18nModule.forRoot({
      fallbackLanguage: "en-US",
      loaderOptions: {
        path: i18nPath,
        watch: true,
      },
      resolvers: [SystemLanguageResolver],
    }),
  ],
  controllers: [AppController],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    SystemLanguageResolver,
  ],
})
export class AppModule {}
