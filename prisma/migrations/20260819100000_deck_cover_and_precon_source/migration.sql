-- AlterTable
ALTER TABLE "Deck" ADD COLUMN     "coverCardId" TEXT,
ADD COLUMN     "sourcePreconDeckId" TEXT;

-- CreateIndex
CREATE INDEX "Deck_sourcePreconDeckId_idx" ON "Deck"("sourcePreconDeckId");

-- AddForeignKey
ALTER TABLE "Deck" ADD CONSTRAINT "Deck_coverCardId_fkey" FOREIGN KEY ("coverCardId") REFERENCES "Card"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Deck" ADD CONSTRAINT "Deck_sourcePreconDeckId_fkey" FOREIGN KEY ("sourcePreconDeckId") REFERENCES "PreconDeck"("id") ON DELETE SET NULL ON UPDATE CASCADE;
