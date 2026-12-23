import { NestFactory } from "@nestjs/core";
import { ValidationPipe } from "@nestjs/common";
import { SwaggerModule, DocumentBuilder } from "@nestjs/swagger";
import { AppModule } from "./app.module";
import {
  I18nValidationPipe,
  I18nValidationExceptionFilter,
  I18nService,
} from "nestjs-i18n";
import { Request, Response } from "express";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import * as express from "express";
import { join } from "path";
import { I18nExceptionFilter } from "./common/filters/i18n-exception.filter";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Allowed frontend origins
  const envOrigins = [
    process.env.FRONTEND_URL,
    ...(process.env.CORS_ORIGINS?.split(",").map((o) => o.trim()) ?? []),
  ].filter((o): o is string => Boolean(o));

  const allowedOrigins = [
    "http://localhost:3000",
    ...envOrigins,
  ];

  // Configure CORS before application middleware
  app.enableCors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        console.warn(`Blocked CORS origin: ${origin}`);
        callback(null, false);
      }
    },
    methods: ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "Accept",
    ],
    credentials: true,
    optionsSuccessStatus: 204,
  });

  // Security and cookies
  app.use(helmet());
  app.use(cookieParser());

  // Root health-check route
  app.getHttpAdapter().get("/", (req: Request, res: Response) => {
    res.json({
      message: "ECSC Helpdesk API is running",
      status: "ok",
    });
  });

  // API prefix
  app.setGlobalPrefix("api");

  // Global validation
  app.useGlobalPipes(
    new I18nValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }) as unknown as ValidationPipe,
  );

  // Internationalization
  const i18nService =
    app.get<I18nService<Record<string, unknown>>>(I18nService);

  app.useGlobalFilters(
    new I18nValidationExceptionFilter(),
    new I18nExceptionFilter(i18nService),
  );

  // Swagger documentation
  const config = new DocumentBuilder()
    .setTitle("Ethiopian Civil Service Commission Helpdesk API")
    .setDescription("API for helpdesk and knowledge base system")
    .setVersion("1.0")
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup("api/docs", app, document);

  // Static uploads
  app.use(
    "/uploads",
    express.static(join(process.cwd(), "uploads")),
  );

  // Start server
  const port = Number(process.env.PORT) || 4000;

  await app.listen(port, "0.0.0.0");

  console.log(`🚀 Application running on port ${port}`);
  console.log("🌐 Allowed frontend:", allowedOrigins[1]);
  console.log(`📚 API Documentation: /api/docs`);
}

bootstrap();
