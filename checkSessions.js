// checkSessions.js
import { PrismaClient } from "@prisma/client"; // agar aapka db.server.js ka path alag hai to adjust karo

const prisma = new PrismaClient();

async function main() {
  const sessions = await prisma.session.findMany({
    select: {
      shop: true,
      googleAccessToken: true,
      googleRefreshToken: true,
      googleTokenExpiry: true
    }
  });
  console.log("===== Sessions Data =====");
  console.table(sessions);
}

main()
  .catch(e => console.error(e))
  .finally(() => process.exit());
