import type { Metadata } from "next";
import { OrdersClient } from "./orders-client";

export const metadata: Metadata = {
  title: "Mis pedidos · ShopyJay",
  description: "Consulta el estado de tus pedidos en tiempo real.",
};

export default function OrdersPage() {
  return <OrdersClient />;
}
