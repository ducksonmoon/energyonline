import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma";

/**
 * The app is built where its database cannot be reached: that is on a private
 * network which only the running app is in. What a page renders during the
 * build must not need it, see the Dockerfile for what becomes of it.
 */
export const isBuild = process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD;

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL, max: 5 });
  return new PrismaClient({ adapter });
}

export const db = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}
