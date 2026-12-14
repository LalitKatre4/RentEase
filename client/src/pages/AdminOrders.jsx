
import { useEffect, useState } from "react";
import { fetchAllOrders, updateAdminOrderStatus } from "../services/api";
import { Link } from "react-router-dom";

const statusOptions = [
  "all",
  "pending",
  "confirmed",
  "out_for_delivery",
  "active",
  "completed",
  "cancelled",
];

function formatDate(value) {
  if (!value) return "Not specified";

  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getProductName(item) {
  return (
    item.product?.name ||
    item.productName ||
    "Product"
  );
}

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState("");
  const [notice, setNotice] = useState("");

  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const loadOrders = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await fetchAllOrders({
        status: status === "all" ? "" : status,
        search: search.trim(),
        page,
        limit: 10,
      });

      setOrders(data.orders || []);
      setTotalPages(data.totalPages || 1);
      setTotal(data.total || 0);
    } catch (err) {
      setError(err.message || "Unable to load orders.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [status, search, page]);

  const handleStatusUpdate = async (orderId, newStatus) => {
    const confirmed = window.confirm(
      `Are you sure you want to change this order status to ${newStatus.replaceAll("_", " ")}?`
    );

    if (!confirmed) return;

    try {
      setUpdatingId(orderId);
      setNotice("");
      setError("");

      const data = await updateAdminOrderStatus(orderId, newStatus);

      setNotice(data.message || "Order status updated successfully.");
      await loadOrders();
    } catch (err) {
      setError(err.message || "Unable to update order status.");
    } finally {
      setUpdatingId("");
    }
  };

  const getActions = (order) => {
    switch (order.status) {
      case "pending":
        return (
          <>
            <button
              onClick={() => handleStatusUpdate(order._id, "confirmed")}
              disabled={updatingId === order._id}
              className="rounded-lg bg-green-600 px-3 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
            >
              Confirm
            </button>
            <button
              onClick={() => handleStatusUpdate(order._id, "cancelled")}
              disabled={updatingId === order._id}
              className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-100 disabled:opacity-50"
            >
              Cancel
            </button>
          </>
        );

      case "confirmed":
        return (
          <>
            <button
              onClick={() => handleStatusUpdate(order._id, "out_for_delivery")}
              disabled={updatingId === order._id}
              className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              Out for Delivery
            </button>
            <button
              onClick={() => handleStatusUpdate(order._id, "cancelled")}
              disabled={updatingId === order._id}
              className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-100 disabled:opacity-50"
            >
              Cancel
            </button>
          </>
        );

      case "active":
        return (
          <button
            onClick={() => handleStatusUpdate(order._id, "completed")}
            disabled={updatingId === order._id}
            className="rounded-lg bg-green-600 px-3 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
          >
            Complete Order
          </button>
        );

      default:
        return (
          <span className="text-sm text-gray-400">No actions available</span>
        );
    }
  };

  const statusStyle = (value) => {
    const styles = {
      pending: "bg-yellow-100 text-yellow-800",
      confirmed: "bg-blue-100 text-blue-800",
      out_for_delivery: "bg-indigo-100 text-indigo-800",
      active: "bg-green-100 text-green-800",
      completed: "bg-emerald-100 text-emerald-800",
      cancelled: "bg-red-100 text-red-800",
    };

    return styles[value] || "bg-gray-100 text-gray-700";
  };

    const adminLinks = [
    { label: "Dashboard", path: "/admin" },
    { label: "Orders", path: "/admin/orders" },
    { label: "Rentals", path: "/admin/rentals" },
    { label: "Deliveries", path: "/admin/deliveries" },
    { label: "Pickups", path: "/admin/pickups" },
  ];

  const currentPath = window.location.pathname;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <p className="text-sm font-medium text-green-700">RentEase Admin</p>
            <h1 className="text-2xl font-bold text-gray-900">
              Order Management
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              View and manage customer orders
            </p>
          </div>

          <div className="rounded-xl bg-green-50 px-5 py-3">
            <p className="text-xs font-medium text-green-700">Total Orders</p>
            <p className="text-2xl font-bold text-green-800">{total}</p>
          </div>
        </div>
      </header>

            <nav className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap gap-2 px-4 py-3 sm:px-6">
          {adminLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                currentPath === link.path
                  ? "bg-green-600 text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-green-50 hover:text-green-700"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </div>
      </nav>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="mb-6 grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by customer, email, phone or order..."
            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
          />

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-green-600"
          >
            {statusOptions.map((option) => (
              <option key={option} value={option}>
                {option === "all"
                  ? "All Order Statuses"
                  : option.replaceAll("_", " ").replace(/\b\w/g, (char) => char.toUpperCase())}
              </option>
            ))}
          </select>
        </div>

        {notice && (
          <div className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">
            {notice}
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-xl bg-white p-10 text-center text-gray-500 shadow-sm">
            Loading orders...
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-xl bg-white p-10 text-center shadow-sm">
            <h2 className="text-lg font-semibold text-gray-800">
              No Orders Found
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              Orders matching your search will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <article
                key={order._id}
                className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-col gap-3 border-b border-gray-100 pb-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-xs text-gray-500">Order ID</p>
                    <p className="break-all font-semibold text-gray-900">
                      {order._id}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      Placed on {formatDate(order.createdAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(order.status)}`}>
                      {order.status?.replaceAll("_", " ")}
                    </span>
                    <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700">
                      Payment: {order.paymentStatus || "Unknown"}
                    </span>
                  </div>
                </div>

                <div className="grid gap-5 py-4 md:grid-cols-2">
                  <div>
                    <h3 className="mb-2 text-sm font-semibold text-gray-800">
                      Customer Details
                    </h3>
                    <p className="text-sm text-gray-700">
                      {order.user?.name || "Customer"}
                    </p>
                    <p className="text-sm text-gray-500">
                      {order.user?.email || "Email unavailable"}
                    </p>
                    <p className="text-sm text-gray-500">
                      {order.user?.phone || ""}
                    </p>
                  </div>

                  <div>
                    <h3 className="mb-2 text-sm font-semibold text-gray-800">
                      Delivery Details
                    </h3>
                    <p className="text-sm text-gray-700">
                      {order.deliveryAddress?.fullName || ""}
                    </p>
                    <p className="text-sm text-gray-500">
                      {[
                        order.deliveryAddress?.addressLine1,
                        order.deliveryAddress?.addressLine2,
                        order.deliveryAddress?.city,
                        order.deliveryAddress?.state,
                        order.deliveryAddress?.pincode,
                      ].filter(Boolean).join(", ") || "Address details unavailable"}
                    </p>
                    <p className="mt-1 text-sm text-gray-500">
                      Delivery date: {formatDate(order.deliveryDate)}
                    </p>
                  </div>
                </div>

                <div className="border-t border-gray-100 py-4">
                  <h3 className="mb-3 text-sm font-semibold text-gray-800">
                    Ordered Products
                  </h3>

                  <div className="space-y-2">
                    {(order.items || []).map((item, index) => (
                      <div
                        key={item._id || index}
                        className="flex flex-col justify-between gap-1 rounded-lg bg-gray-50 px-3 py-3 sm:flex-row sm:items-center"
                      >
                        <div>
                          <p className="text-sm font-medium text-gray-800">
                            {getProductName(item)}
                          </p>
                          <p className="text-xs text-gray-500">
                            Quantity: {item.quantity || 1}
                          </p>
                        </div>

                        <span className="text-xs capitalize text-gray-500">
                          Vendor: {item.vendorStatus || "pending"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-3 border-t border-gray-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-gray-500">
                    Order actions
                    {updatingId === order._id ? " — Updating..." : ""}
                  </p>

                  <div className="flex flex-wrap gap-2">
                    {getActions(order)}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        <div className="mt-6 flex items-center justify-between">
          <button
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            disabled={page <= 1 || loading}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 disabled:opacity-40"
          >
            Previous
          </button>

          <span className="text-sm text-gray-600">
            Page {page} of {totalPages}
          </span>

          <button
            onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
            disabled={page >= totalPages || loading}
            className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </main>
    </div>
  );
}
