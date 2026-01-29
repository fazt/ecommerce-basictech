import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/lib/auth"

const allowed = new Set([
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
])

async function requireAdmin() {
  const session = await auth()
  if (!session?.user || session.user.role !== "ADMIN") return null
  return session
}

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const session = await requireAdmin()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await ctx.params

  try {
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        user: { select: { name: true, email: true } },
        address: true,
        items: {
          include: { product: { select: { images: true } } },
        },
      },
    })

    if (!order) return NextResponse.json({ error: "Not found" }, { status: 404 })

    return NextResponse.json({
      id: order.id,
      orderNumber: order.orderNumber,
      status: order.status.toLowerCase(),
      subtotal: Number(order.subtotal),
      shipping: Number(order.shipping),
      total: Number(order.total),
      paymentMethod: order.paymentMethod,
      createdAt: order.createdAt.toISOString(),
      updatedAt: order.updatedAt.toISOString(),
      customer: { name: order.user.name, email: order.user.email },
      shippingAddress: {
        name: order.address.name,
        address: order.address.address,
        city: order.address.city,
        state: order.address.state,
        zipCode: order.address.zipCode,
      },
      items: order.items.map((it) => ({
        id: it.id,
        name: it.name,
        quantity: it.quantity,
        price: Number(it.price),
        total: Number(it.total),
        image: it.product.images[0] || "",
      })),
      itemCount: order.items.reduce((s, it) => s + it.quantity, 0),
    })
  } catch (e) {
    console.error("Error fetching admin order:", e)
    return NextResponse.json({ error: "Error fetching order" }, { status: 500 })
  }
}

export async function PUT(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const session = await requireAdmin()
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { id } = await ctx.params

  let body: any = null
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 })
  }

  const status = String(body?.status || "").toUpperCase()
  if (!allowed.has(status)) {
    return NextResponse.json(
      { error: "Invalid status", allowed: Array.from(allowed) },
      { status: 400 }
    )
  }

  try {
    const updated = await prisma.order.update({
      where: { id },
      data: { status },
      select: { id: true, orderNumber: true, status: true, updatedAt: true },
    })

    return NextResponse.json({
      ...updated,
      status: updated.status.toLowerCase(),
    })
  } catch (e) {
    console.error("Error updating admin order status:", e)
    return NextResponse.json({ error: "Error updating order" }, { status: 500 })
  }
}
