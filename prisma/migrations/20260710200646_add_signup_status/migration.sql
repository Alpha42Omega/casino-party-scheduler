-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Signup" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "gameId" TEXT NOT NULL,
    "dealerId" TEXT NOT NULL,
    CONSTRAINT "Signup_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Signup_dealerId_fkey" FOREIGN KEY ("dealerId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Signup" ("createdAt", "dealerId", "gameId", "id") SELECT "createdAt", "dealerId", "gameId", "id" FROM "Signup";
DROP TABLE "Signup";
ALTER TABLE "new_Signup" RENAME TO "Signup";
CREATE UNIQUE INDEX "Signup_gameId_dealerId_key" ON "Signup"("gameId", "dealerId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
