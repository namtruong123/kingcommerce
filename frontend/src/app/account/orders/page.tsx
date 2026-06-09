"use client";

import { useEffect, useState } from "react";
import { AccountShell } from "@/components/account/AccountShell";
import { OrdersList } from "@/components/orders/OrdersList";
import { orderService } from "@/services/order.service";
import type { Order } from "@/types/order";

export default function AccountOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadOrders = async () => {
    try {
      setLoading(true);
      setError("");
      setOrders(await orderService.getUserOrders());
    } catch (err) {
      console.error("Failed to load customer orders", err);
      setError("Không thể tải đơn hàng. Vui lòng đăng nhập lại hoặc thử lại sau.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOrders();
  }, []);

  const cancelOrder = async (orderId: string) => {
    await orderService.cancelOrder(orderId);
    await loadOrders();
  };

  return (
    <AccountShell title="Đơn hàng của tôi">
      {loading ? (
        <div className="rounded-md border border-slate-200 bg-white p-8 text-center text-sm font-bold text-slate-500">Đang tải đơn hàng...</div>
      ) : error ? (
        <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-600">{error}</div>
      ) : (
        <OrdersList orders={orders} onCancel={cancelOrder} />
      )}
    </AccountShell>
  );
}
