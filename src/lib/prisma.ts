import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import "dotenv/config";

const prismaClientSingleton = () => {
  const urlString = process.env.DATABASE_URL || "mysql://root:@127.0.0.1:3306/db_maskapai";
  const parsedUrl = new URL(urlString);
  const dbConfig = {
    host: parsedUrl.hostname || "127.0.0.1",
    port: parsedUrl.port ? parseInt(parsedUrl.port) : 3306,
    user: parsedUrl.username || "root",
    password: decodeURIComponent(parsedUrl.password || ""),
    database: parsedUrl.pathname.replace("/", "") || "db_maskapai",
  };

  const adapter = new PrismaMariaDb(dbConfig);
  return new PrismaClient({
    adapter,
    log: ["error"],
  });
};

declare global {
  var prisma: undefined | ReturnType<typeof prismaClientSingleton>;
}

const prisma = globalThis.prisma ?? prismaClientSingleton();

export default prisma;

if (process.env.NODE_ENV !== "production") globalThis.prisma = prisma;
