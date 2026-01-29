"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useAdminStore } from "@/stores/admin-store"

type BadgeVariant = "default" | "secondary" | "destructive" | "outline"

const statusOptions = [
  { value: "all", label: "Todos" },
  { value: "pending", label: "Pendientes" },
  { value: "processing", label: "Procesando" },
  { value: "shipped", label: "Enviados" },
  { value: "delivered", label: "Entregados" },
  { value: "cancelled", label: "Cancelados" },
] as const

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; variant: BadgeVariant }> = {
    pending: { label: "Pendientes", variant: "outline" },
    processing: { label: "Procesando", variant: "secondary" },
    shipped: { label: "Enviados", variant: "secondary" },
    delivered: { label: "Entregados", variant: "default" },
    cancelled: { label: "Cancelados", variant: "destructive" },
  }

  const item = map[status] ?? { label: status, variant: "outline" }
  return <Badge variant={item.variant}>{item.label}</Badge>
}

export default function AdminOrdersPage() {
  const { orders, ordersTotal, loading, error, fetchOrders } = useAdminStore()
  const [status, setStatus] = useState<string>("all")
  const [limit] = useState<number>(20)
  const [offset, setOffset] = useState<number>(0)

  useEffect(() => {
    fetchOrders({ status, limit, offset })
  }, [status, limit, offset, fetchOrders])

  const pageInfo = useMemo(() => {
    const from = ordersTotal === 0 ? 0 : offset + 1
    const to = Math.min(offset + limit, ordersTotal)
    const canPrev = offset > 0
    const canNext = offset + limit < ordersTotal
    return { from, to, canPrev, canNext }
  }, [ordersTotal, offset, limit])

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Pedidos</h1>
          <p className="text-muted-foreground">Gestioná los pedidos de tu tienda</p>
        </div>
        <Button variant="outline" asChild>
          <Link href="/admin">Volver al dashboard</Link>
        </Button>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <CardTitle>Listado</CardTitle>

          <div className="flex flex-wrap gap-2">
            {statusOptions.map((s) => (
              <Button
                key={s.value}
                size="sm"
                variant={status === s.value ? "default" : "outline"}
                onClick={() => {
                  setOffset(0)
                  setStatus(s.value)
                }}
              >
                {s.label}
              </Button>
            ))}
          </div>
        </CardHeader>

        <CardContent>
          {error ? (
            <p className="text-sm text-red-600">{error}</p>
          ) : loading && orders.length === 0 ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : orders.length === 0 ? (
            <p className="text-sm text-muted-foreground">No hay pedidos.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left">
                    <th className="py-2">N°</th>
                    <th className="py-2">Cliente</th>
                    <th className="py-2">Estado</th>
                    <th className="py-2">Total</th>
                    <th className="py-2">Items</th>
                    <th className="py-2">Fecha</th>
                    <th className="py-2">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.id} className="border-b last:border-0">
                      <td className="py-2 font-medium">{o.orderNumber}</td>
                      <td className="py-2">
                        <div className="flex flex-col">
                          <span>{o.customer.name}</span>
                          <span className="text-xs text-muted-foreground">{o.customer.email}</span>
                        </div>
                      </td>
                      <td className="py-2">
                        <StatusBadge status={o.status} />
                      </td>
                      <td className="py-2">S/ {o.total.toFixed(2)}</td>
                      <td className="py-2">{o.itemCount}</td>
                      <td className="py-2 text-muted-foreground">
                        {new Date(o.createdAt).toLocaleString()}
                      </td>
                      <td className="py-2">
                        <Button size="sm" variant="outline" asChild>
                          <Link href={`/admin/orders/${o.id}`}>Ver</Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-4 flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              Mostrando {pageInfo.from}-{pageInfo.to} de {ordersTotal}
            </p>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={!pageInfo.canPrev}
                onClick={() => setOffset((v) => Math.max(0, v - limit))}
              >
                Anterior
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={!pageInfo.canNext}
                onClick={() => setOffset((v) => v + limit)}
              >
                Siguiente
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
