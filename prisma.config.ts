import "dotenv/config";
import { defineConfig as mongoConfig } from "@prisma/orm-mongo/config";
import { definePrismaConfig } from "prisma/config";

export default definePrismaConfig({
  orm: mongoConfig({
    contract: "./prisma/contract.prisma",
    db: {
      connection: process.env.DATABASE_URL,
    },
  }),
});
