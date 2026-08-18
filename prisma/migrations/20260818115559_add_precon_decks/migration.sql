-- CreateTable
CREATE TABLE "PreconDeck" (
    "id" TEXT NOT NULL,
    "mtgjsonCode" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "setCode" TEXT NOT NULL,
    "releaseDate" TIMESTAMP(3),

    CONSTRAINT "PreconDeck_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PreconDeckCard" (
    "id" TEXT NOT NULL,
    "preconDeckId" TEXT NOT NULL,
    "scryfallId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "isCommander" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "PreconDeckCard_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PreconDeck_mtgjsonCode_key" ON "PreconDeck"("mtgjsonCode");

-- CreateIndex
CREATE INDEX "PreconDeck_name_idx" ON "PreconDeck"("name");

-- CreateIndex
CREATE INDEX "PreconDeckCard_preconDeckId_idx" ON "PreconDeckCard"("preconDeckId");

-- AddForeignKey
ALTER TABLE "PreconDeckCard" ADD CONSTRAINT "PreconDeckCard_preconDeckId_fkey" FOREIGN KEY ("preconDeckId") REFERENCES "PreconDeck"("id") ON DELETE CASCADE ON UPDATE CASCADE;
