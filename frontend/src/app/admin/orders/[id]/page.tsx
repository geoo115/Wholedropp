import AdminOrderDetailsClient from "./order-details-client";

export default async function AdminOrderDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AdminOrderDetailsClient id={id} />;
}