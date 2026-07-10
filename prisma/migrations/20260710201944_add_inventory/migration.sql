-- CreateTable
CREATE TABLE "GameTable" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ownerId" TEXT NOT NULL,
    CONSTRAINT "GameTable_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ChipInventory" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "fullTraysAvailable" INTEGER NOT NULL DEFAULT 0,
    "ownerId" TEXT NOT NULL,
    CONSTRAINT "ChipInventory_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ChipDenomination" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "label" TEXT NOT NULL,
    "value" INTEGER NOT NULL,
    "countPerTray" INTEGER NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "chipInventoryId" TEXT NOT NULL,
    CONSTRAINT "ChipDenomination_chipInventoryId_fkey" FOREIGN KEY ("chipInventoryId") REFERENCES "ChipInventory" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "ChipInventory_ownerId_key" ON "ChipInventory"("ownerId");
