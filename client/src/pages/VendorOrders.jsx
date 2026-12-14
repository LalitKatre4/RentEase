
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { fetchVendorOrders } from "../services/api";

function VendorOrders() {
  const navigate = useNavigate();

  const handleLogout = () => {
  localStorage.removeItem("rentease_token");
  localStorage.removeItem("rentease_user");
  navigate("/");
};
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [status, setStatus] = useState("");
  const [vendorStatus, setVendorStatus] = useState("");
  const [page, setPage] = useState(1);

  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    const loadOrders = async () => {
      setLoading(true);
      setError("");

      try {
        const data = await fetchVendorOrders({
          status,
          vendorStatus,
          page,
          limit: 10,
        });

        setOrders(data.orders || []);
        setTotalPages(data.totalPages || 1);
        setTotal(data.total || 0);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadOrders();
  }, [status, vendorStatus, page]);

  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getStatusStyle = (value) => {
    const styles = {
      pending: "bg-yellow-100 text-yellow-800",
      confirmed: "bg-blue-100 text-blue-800",
      out_for_delivery: "bg-purple-100 text-purple-800",
      active: "bg-green-100 text-green-800",
      completed: "bg-gray-100 text-gray-800",
      cancelled: "bg-red-100 text-red-800",
      accepted: "bg-green-100 text-green-800",
      rejected: "bg-red-100 text-red-800",
    };

    return styles[value] || "bg-gray-100 text-gray-700";
  };

  const formatStatus = (value) => {
    if (!value) return "N/A";

    return value
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  const handleFilterChange = (setter, value) => {
    setter(value);
    setPage(1);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-600">Loading vendor orders...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="mx-auto max-w-7xl">
        <header className="mb-6 border-b border-gray-200 pb-5">
  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
    <div>
      <p className="text-sm font-medium text-green-700">
        RentEase Vendor
      </p>
      <h1 className="text-2xl font-bold text-gray-900">
        Order Management
      </h1>
      <p className="mt-1 text-sm text-gray-500">
        View and manage orders containing your products.
      </p>
    </div>

    <button
      onClick={handleLogout}
      className="rounded-lg bg-red-600 px-5 py-2 text-sm font-medium text-white hover:bg-red-700"
    >
      Logout
    </button>
  </div>
</header>

<nav className="mb-6 flex flex-wrap gap-2">
  {[
    { label: "Dashboard", path: "/vendor" },
    { label: "Orders", path: "/vendor/orders" },
    { label: "Rentals", path: "/vendor/rentals" },
    { label: "Deliveries", path: "/vendor/deliveries" },
  ].map((link) => (
    <Link
      key={link.path}
      to={link.path}
      className={`rounded-lg px-4 py-2 text-sm font-medium ${
        window.location.pathname === link.path
          ? "bg-green-600 text-white"
          : "bg-white text-gray-700 hover:bg-green-50 hover:text-green-700"
      }`}
    >
      {link.label}
    </Link>
  ))}
</nav>

        <div className="mb-6 grid gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Order Status
            </label>
            <select
              value={status}
              onChange={(e) => handleFilterChange(setStatus, e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-blue-500"
            >
              <option value="">All Active Orders</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="out_for_delivery">Out for Delivery</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Your Item Status
            </label>
            <select
              value={vendorStatus}
              onChange={(e) =>
                handleFilterChange(setVendorStatus, e.target.value)
              }
              className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-blue-500"
            >
              <option value="">All Item Statuses</option>
              <option value="pending">Pending</option>
              <option value="accepted">Accepted</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm text-gray-600">
            Total matching orders: <strong>{total}</strong>
          </p>
        </div>

        {orders.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
            <h2 className="text-xl font-semibold text-gray-800">
              No orders found
            </h2>
            <p className="mt-2 text-gray-500">
              Orders containing your products will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {orders.map((order) => (
              <div
                key={order._id}
                className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
              >
                <div className="flex flex-col gap-3 border-b border-gray-200 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Order ID</p>
                    <p className="font-semibold text-gray-900">
                      #{order._id}
                    </p>
                    <p className="mt-1 text-sm text-gray-500">
                      Placed on {formatDate(order.createdAt)}
                    </p>
                  </div>

                  <span
                    className={`w-fit rounded-full px-3 py-1 text-sm font-medium ${getStatusStyle(order.status)}`}
                  >
                    {formatStatus(order.status)}
                  </span>
                </div>

                <div className="grid gap-5 p-5 md:grid-cols-2">
                  <div>
                    <h3 className="mb-3 font-semibold text-gray-800">
                      Customer Details
                    </h3>
                    <p className="text-sm text-gray-700">
                      {order.user?.name || "Customer"}
                    </p>
                    <p className="mt-1 text-sm text-gray-600">
                      {order.user?.phone || "Phone not available"}
                    </p>
                  </div>

                  <div>
                    <h3 className="mb-3 font-semibold text-gray-800">
                      Delivery Details
                    </h3>
                    <p className="text-sm text-gray-700">
                      {order.deliveryAddress?.fullName || "N/A"}
                    </p>
                    <p className="mt-1 text-sm text-gray-600">
                      {[
                        order.deliveryAddress?.addressLine,
                        order.deliveryAddress?.city,
                        order.deliveryAddress?.state,
                        order.deliveryAddress?.postalCode,
                      ]
                        .filter(Boolean)
                        .join(", ") || "Address not available"}
                    </p>
                    <p className="mt-2 text-sm text-gray-600">
                      Delivery Date: {formatDate(order.deliveryDate)}
                    </p>
                  </div>
                </div>

                <div className="border-t border-gray-200 p-5">
                  <h3 className="mb-4 font-semibold text-gray-800">
                    Your Products in This Order
                  </h3>

                  <div className="space-y-4">
                    {order.items?.map((item, index) => (
                      <div
                        key={item._id || `${item.product?._id}-${index}`}
                        className="flex flex-col gap-3 rounded-lg bg-gray-50 p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <p className="font-semibold text-gray-900">
                            {item.product?.name || "Product unavailable"}
                          </p>
                          <p className="mt-1 text-sm text-gray-600">
                            Quantity: {item.quantity} | Tenure:{" "}
                            {item.tenureMonths} months
                          </p>
                          <p className="mt-1 text-sm text-gray-600">
                            Monthly Rent: ₹
                            {(
                              item.monthlyRent * item.quantity
                            ).toLocaleString("en-IN")}
                          </p>
                        </div>

                        <div className="flex flex-col items-start gap-2 sm:items-end">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(item.vendorStatus)}`}
                          >
                            {formatStatus(item.vendorStatus)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end border-t border-gray-200 p-5">
                  <Link
                    to={`/vendor/orders/${order._id}`}
                    className="rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white transition hover:bg-blue-700"
                  >
                    View Order Details
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-8 flex items-center justify-center gap-4">
            <button
              onClick={() => setPage((current) => current - 1)}
              disabled={page === 1}
              className="rounded-lg border border-gray-300 bg-white px-4 py-2 font-medium disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>

            <span className="text-sm text-gray-600">
              Page {page} of {totalPages}
            </span>

            <button
              onClick={() => setPage((current) => current + 1)}
              disabled={page === totalPages}
              className="rounded-lg border border-gray-300 bg-white px-4 py-2 font-medium disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default VendorOrders;
