import { PrismaClient } from "@prisma/client";
import { createRequire } from "module";

// Explicitly ensure models are known to TypeScript even if IDE has cached types
export type AppPrismaClient = PrismaClient & {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    blogReaction: any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    activity: any;
};

const createFreshClient = (): AppPrismaClient => {
    if (process.env.NODE_ENV !== "production" && typeof process !== "undefined" && process.versions?.node) {
        try {
            const nodeRequire = createRequire(import.meta.url);
            if (nodeRequire.cache) {
                for (const key of Object.keys(nodeRequire.cache)) {
                    if (key.includes(".prisma") || key.includes("@prisma/client")) {
                        delete nodeRequire.cache[key];
                    }
                }
            }
            const freshModule = nodeRequire("@prisma/client") as { PrismaClient?: typeof PrismaClient };
            if (freshModule?.PrismaClient) {
                return new freshModule.PrismaClient() as AppPrismaClient;
            }
        } catch {
            // Fall back to static PrismaClient import
        }
    }
    return new PrismaClient() as AppPrismaClient;
};

const globalForPrisma = globalThis as unknown as {
    prisma: AppPrismaClient | undefined;
};

const cachedPrisma = globalForPrisma.prisma;
const hasAllModels = Boolean(cachedPrisma && "activity" in cachedPrisma);

let prisma: AppPrismaClient = (hasAllModels ? cachedPrisma : createFreshClient()) as AppPrismaClient;

if (process.env.NODE_ENV !== "production") {
    globalForPrisma.prisma = prisma;
}

export function getActivePrisma(): AppPrismaClient {
    if ("activity" in prisma && prisma.activity) {
        return prisma;
    }
    const refreshed = createFreshClient();
    if ("activity" in refreshed && refreshed.activity) {
        prisma = refreshed;
        if (process.env.NODE_ENV !== "production") {
            globalForPrisma.prisma = refreshed;
        }
    }
    return prisma;
}

export default prisma;