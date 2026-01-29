import { prisma } from "./src/lib/prisma"
import bcrypt from "bcryptjs"

async function main() {
  const u = await prisma.user.findUnique({
    where: { email: "admin@basictech.com" },
  })

  console.log({ found: !!u, email: u?.email, role: u?.role })

  if (u) {
    const ok = await bcrypt.compare("admin123", u.password)
    console.log("bcrypt ok?", ok)
  }
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
