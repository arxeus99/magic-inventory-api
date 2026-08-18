-- La app pasa a autenticarse solo con Google: ya no hace falta contraseña propia
-- ni código de verificación por email (Google ya confirma la propiedad del email).

-- DropForeignKey
ALTER TABLE "EmailVerificationCode" DROP CONSTRAINT "EmailVerificationCode_userId_fkey";

-- DropTable
DROP TABLE "EmailVerificationCode";

-- AlterTable
ALTER TABLE "User" DROP COLUMN "passwordHash",
  ADD COLUMN "googleId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "User_googleId_key" ON "User"("googleId");
