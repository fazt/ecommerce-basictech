"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

type OrderDetail = {
  id: string
  orderNumber: string
  status: string
  subtotal: number
  shipping: number
  total: number
  paymentMethod: string
  createdAt: string
  updatedAt: string
  customer: { name: string; email: string }
  shippingAddress: { name: string; address: string; city: string; state: string; zipCode: string }
  items: { id: string; name: string; quantity: number; price: number; total: number; image: string }[]
  itemCount: number
}

const statusOptions = [
  { value: "pending", label: "Pendiente" },
  { value: "confirmed", label: "Confirmado" },
  { value: "processing", label: "Procesando" },
  { value: "shipped", label: "Enviado" },
  { value: "delivered", label: "Entregado" },
  { value: "cancelled", label: "Cancelado" },
] as const

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; variant: BadgeVariant }> = {
    pending: { label: "Pendiente", variant: "outline" },
    confirmed: { label: "Confirmado", variant: "secondary" },
    processing: { label: "Procesando", variant: "secondary" },
    shipped: { label: "Enviado", variant: "secondary" },
    delivered: { label: "Entregado", variant: "default" },
    cancelled: { label: "Cancelado", variant: "destructive" },
  }

  const s = status.toLowerCase()
  const item = map[s] ?? { label: s, variant: "outline" }
  return <Badge variant={item.variant}>{item.label}</Badge>
}

function paymentLabel(pm: string) {
  const x = pm?.toUpperCase?.() ?? pm
  const map: Record<string, string> = {
    CARD: "Tarjeta",
    TRANSFER: "Transferencia",
    WALLET: "Billetera",
    CASH_ON_DELIVERY: "Contra entrega",
    CASH: "Efectivo (legacy)",
  }
  return map[x] ?? x
}

export default function AdminOrderDetailPage() {
  const params = useParams<{ id: string }>()
  const id = params?.id

  const [data, setData] = useState<OrderDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/admin/orders/${id}`)
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        throw new Error(j?.error || "No se pudo cargar el pedido")
      }
      const json = (await res.json()) as OrderDetail
      setData(json)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (id) load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  async function changeStatus(nextStatus: string) {
    if (!data) return
    setSaving(true)
    setError(null)
    try {
      const res = await fetch(`/api/admin/orders/${data.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus.toUpperCase() }),

      })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        throw new Error(j?.error || "Error actualizando estado")
      }
      await load()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <p className="text-sm text-muted-foreground">Cargando...</p>

  if (error) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-red-600">{error}</p>
        <Button variant="outline" onClick={load}>
          Reintentar
        </Button>
        <Button variant="outline" asChild>
          <Link href="/admin/orders">Volver</Link>
        </Button>
      </div>
    )
  }

  if (!data) return null

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Pedido {data.orderNumber}</h1>
          <p className="text-muted-foreground">Detalle del pedido</p>
        </div>
        <Button variant="outline" asChild>
          <Link href="/admin/orders">Volver</Link>
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <CardTitle>Estado</CardTitle>
          <StatusBadge status={data.status} />
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-2">
          {statusOptions.map((s) => (
            <Button
              key={s.value}
              size="sm"
              variant={data.status === s.value ? "default" : "outline"}
              disabled={saving}
              onClick={() => changeStatus(s.value)}
            >
              {s.label}
            </Button>
          ))}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Items</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.items.map((it) => (
                <div
                  key={it.id}
                  className="flex items-center justify-between border-b pb-3 last:border-0 last:pb-0"
                >
                  <div className="flex flex-col">
                    <span className="text-sm font-medium">{it.name}</span>
                    <span className="text-xs text-muted-foreground">
                      Cantidad: {it.quantity} — Unit: S/ {it.price.toFixed(2)}
                    </span>
                  </div>
                  <div className="text-sm font-medium">S/ {it.total.toFixed(2)}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Resumen</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span>Cliente</span>
              <span className="font-medium">{data.customer.name}</span>
            </div>
            <div className="flex justify-between">
              <span>Email</span>
              <span className="font-medium">{data.customer.email}</span>
            </div>
            <div className="flex justify-between">
              <span>Pago</span>
              <span className="font-medium">{paymentLabel(data.paymentMethod)}</span>
            </div>

            <div className="pt-2 border-t" />

            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>S/ {data.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>Envío</span>
              <span>S/ {data.shipping.toFixed(2)}</span>
            </div>
            <div className="flex justify-between font-medium">
              <span>Total</span>
              <span>S/ {data.total.toFixed(2)}</span>
            </div>

            <div className="pt-2 border-t" />

            <div className="text-xs text-muted-foreground">
              Dirección: {data.shippingAddress.address}, {data.shippingAddress.city},{" "}
              {data.shippingAddress.state} ({data.shippingAddress.zipCode})
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
