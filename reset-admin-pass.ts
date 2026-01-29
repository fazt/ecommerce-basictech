import { prisma } from "./src/lib/prisma"
import bcrypt from "bcryptjs"

async function main() {
  const hash = await bcrypt.hash("admin123", 10)

  const u = await prisma.user.update({
    where: { email: "admin@basictech.com" },
    data: { password: hash },
  })

  console.log("Updated:", { email: u.email, role: u.role })
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
