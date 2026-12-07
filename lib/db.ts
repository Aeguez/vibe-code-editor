import mongo from "@prisma/orm-mongo/runtime";
import { contractFromJson } from "@prisma/orm-mongo/static";
import type { Contract } from "../prisma/contract.d";
import contractJson from "../prisma/contract.json" with { type: "json" };

function createDatabase() {
  const url = process.env.DATABASE_URL;

  if (!url) {
    throw new Error("DATABASE_URL is required to use MongoDB.");
  }

  return mongo({ contract: contractFromJson<Contract>(contractJson), url });
}

const globalForPrisma = globalThis as typeof globalThis & {
  prismaMongo?: ReturnType<typeof createDatabase>;
};

export const db = globalForPrisma.prismaMongo ?? createDatabase();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prismaMongo = db;
}
