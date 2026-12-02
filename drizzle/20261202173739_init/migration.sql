CREATE TYPE "Role" AS ENUM('ADMIN', 'SUPERVISOR', 'MEMBER');--> statement-breakpoint
CREATE TYPE "StatusTenant" AS ENUM('ACTIVE', 'SUSPENDED');--> statement-breakpoint
CREATE TABLE "app_settings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"companyName" text NOT NULL,
	"updatedAt" timestamp(3) NOT NULL,
	"tenantId" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"title" text NOT NULL,
	"content" text DEFAULT '' NOT NULL,
	"createdAt" timestamp(3) DEFAULT now() NOT NULL,
	"updatedAt" timestamp(3) NOT NULL,
	"tenantId" uuid NOT NULL,
	"userId" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sys_admins" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"email" text NOT NULL,
	"passwordHash" text NOT NULL,
	"createdAt" timestamp(3) DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tenant_features" (
	"tenantId" uuid,
	"featureKey" text,
	"enabled" boolean DEFAULT true NOT NULL,
	"updatedAt" timestamp(3) NOT NULL,
	"updatedBySysAdminId" uuid,
	CONSTRAINT "tenant_features_pkey" PRIMARY KEY("tenantId","featureKey")
);
--> statement-breakpoint
CREATE TABLE "tenants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"status" "StatusTenant" DEFAULT 'ACTIVE'::"StatusTenant" NOT NULL,
	"createdAt" timestamp(3) DEFAULT now() NOT NULL,
	"updatedAt" timestamp(3) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"name" text NOT NULL,
	"email" text NOT NULL,
	"passwordHash" text NOT NULL,
	"role" "Role" NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"resetTokenHash" text,
	"resetTokenExpiresAt" timestamp(3),
	"createdAt" timestamp(3) DEFAULT now() NOT NULL,
	"updatedAt" timestamp(3) NOT NULL,
	"tenantId" uuid NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "app_settings_tenantId_index" ON "app_settings" ("tenantId");--> statement-breakpoint
CREATE UNIQUE INDEX "notes_tenantId_id_index" ON "notes" ("tenantId","id");--> statement-breakpoint
CREATE INDEX "notes_tenantId_userId_index" ON "notes" ("tenantId","userId");--> statement-breakpoint
CREATE UNIQUE INDEX "sys_admins_email_index" ON "sys_admins" ("email");--> statement-breakpoint
CREATE UNIQUE INDEX "tenants_slug_index" ON "tenants" ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "users_tenantId_email_index" ON "users" ("tenantId","email");--> statement-breakpoint
CREATE UNIQUE INDEX "users_tenantId_id_index" ON "users" ("tenantId","id");--> statement-breakpoint
CREATE INDEX "users_tenantId_resetTokenHash_index" ON "users" ("tenantId","resetTokenHash");--> statement-breakpoint
ALTER TABLE "app_settings" ADD CONSTRAINT "app_settings_tenantId_tenants_id_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "notes" ADD CONSTRAINT "notes_tenantId_tenants_id_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "notes" ADD CONSTRAINT "notes_tenantId_userId_users_tenantId_id_fkey" FOREIGN KEY ("tenantId","userId") REFERENCES "users"("tenantId","id");--> statement-breakpoint
ALTER TABLE "tenant_features" ADD CONSTRAINT "tenant_features_tenantId_tenants_id_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id");--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_tenantId_tenants_id_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id");