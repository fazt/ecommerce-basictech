import { prisma } from "./src/lib/prisma"

async function main() {
  const user = await prisma.user.findUnique({ where: { email: "juan@email.com" } })
  if (!user) throw new Error("No existe el usuario juan@email.com (seed no corrió?)")

  const address = await prisma.address.findFirst({ where: { userId: user.id } })
  if (!address) throw new Error("El usuario no tiene address. Corré npm run db:seed")

  const product = await prisma.product.findFirst()
  if (!product) throw new Error("No hay productos. Corré npm run db:seed")

  const subtotal = Number(product.price)
  const shipping = 0
  const total = subtotal + shipping

  const order = await prisma.order.create({
    data: {
      orderNumber: `ORD-${Date.now()}`,
      userId: user.id,
      addressId: address.id,
      status: "PENDING",
      paymentMethod: "CASH",
      subtotal,
      shipping,
      total,
      items: {
        create: [
          {
            productId: product.id,
            name: product.name,
            quantity: 1,
            price: product.price,
            total: product.price,
          },
        ],
      },
    },
    include: { items: true },
  })

  console.log("Created order:", { id: order.id, orderNumber: order.orderNumber, items: order.items.length })
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
