-- AlterTable
ALTER TABLE "Policy" ADD COLUMN     "commentCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "likeCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "shareCount" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "PolicyLike" (
    "id" TEXT NOT NULL,
    "policyId" TEXT NOT NULL,
    "userId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PolicyLike_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PolicyComment" (
    "id" TEXT NOT NULL,
    "policyId" TEXT NOT NULL,
    "userId" UUID NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PolicyComment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PolicyShare" (
    "id" TEXT NOT NULL,
    "policyId" TEXT NOT NULL,
    "userId" UUID NOT NULL,
    "sharedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PolicyShare_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PolicyLike_policyId_idx" ON "PolicyLike"("policyId");

-- CreateIndex
CREATE INDEX "PolicyLike_userId_idx" ON "PolicyLike"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "PolicyLike_policyId_userId_key" ON "PolicyLike"("policyId", "userId");

-- CreateIndex
CREATE INDEX "PolicyComment_policyId_idx" ON "PolicyComment"("policyId");

-- CreateIndex
CREATE INDEX "PolicyComment_userId_idx" ON "PolicyComment"("userId");

-- CreateIndex
CREATE INDEX "PolicyShare_policyId_idx" ON "PolicyShare"("policyId");

-- CreateIndex
CREATE INDEX "PolicyShare_userId_idx" ON "PolicyShare"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "PolicyShare_policyId_userId_key" ON "PolicyShare"("policyId", "userId");

-- AddForeignKey
ALTER TABLE "PolicyLike" ADD CONSTRAINT "PolicyLike_policyId_fkey" FOREIGN KEY ("policyId") REFERENCES "Policy"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PolicyLike" ADD CONSTRAINT "PolicyLike_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PolicyComment" ADD CONSTRAINT "PolicyComment_policyId_fkey" FOREIGN KEY ("policyId") REFERENCES "Policy"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PolicyComment" ADD CONSTRAINT "PolicyComment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PolicyShare" ADD CONSTRAINT "PolicyShare_policyId_fkey" FOREIGN KEY ("policyId") REFERENCES "Policy"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PolicyShare" ADD CONSTRAINT "PolicyShare_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
