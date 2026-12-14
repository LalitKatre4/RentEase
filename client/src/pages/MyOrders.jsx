
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { fetchMyOrders } from "../services/api";

function MyOrders() {
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadOrders = async () => {
      const token = localStorage.getItem("rentease_token");
      const user = JSON.parse(
        localStorage.getItem("rentease_user") || "null"
      );

      if (!token || user?.role !== "customer") {
        navigate("/login");
        return;
      }

      try {
        const data = await fetchMyOrders();
        setOrders(data.orders || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadOrders();
  }, [navigate]);

  if (loading) {
    return <div className="py-20 text-center">Loading your orders...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="mx-auto max-w-6xl">
        <Link to="/products" className="text-sm text-blue-600 hover:underline">
          ← Continue Shopping
        </Link>

        <h1 className="mt-3 text-3xl font-bold text-gray-900">
          My Orders
        </h1>

        <p className="mt-2 text-gray-500">
          View and manage your rental orders.
        </p>

        {error && (
          <div className="mt-6 rounded-lg bg-red-100 p-4 text-red-700">
            {error}
          </div>
        )}

        {!error && orders.length === 0 && (
          <div className="mt-8 rounded-xl bg-white p-12 text-center shadow-sm">
            <h2 className="text-xl font-semibold">No orders yet</h2>
            <p className="mt-2 text-gray-500">
              Your rental orders will appear here.
            </p>
            <Link
              to="/products"
              className="mt-6 inline-block rounded-lg bg-blue-600 px-6 py-3 text-white hover:bg-blue-700"
            >
              Browse Products
            </Link>
          </div>
        )}

        <div className="mt-8 space-y-5">
          {orders.map((order) => (
            <div
              key={order._id}
              className="rounded-xl bg-white p-6 shadow-sm"
            >
              <div className="flex flex-wrap justify-between gap-4">
                <div>
                  <p className="text-sm text-gray-500">Order ID</p>
                  <p className="font-semibold text-gray-900">
                    {order._id}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">Order Status</p>
                  <span className="mt-1 inline-block rounded-full bg-blue-100 px-3 py-1 text-sm font-medium capitalize text-blue-700">
                    {order.status?.replaceAll("_", " ")}
                  </span>
                </div>
              </div>

              <div className="mt-5 grid gap-4 border-t pt-5 sm:grid-cols-3">
                <div>
                  <p className="text-sm text-gray-500">Grand Total</p>
                  <p className="text-xl font-bold text-gray-900">
                    ₹{order.grandTotal}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">Payment Status</p>
                  <p className="font-medium capitalize">
                    {order.paymentStatus}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500">Order Date</p>
                  <p className="font-medium">
                    {order.createdAt
                      ? new Date(order.createdAt).toLocaleDateString("en-IN")
                      : "N/A"}
                  </p>
                </div>
              </div>

              <div className="mt-5">
                <Link
                  to={`/orders/${order._id}`}
                  className="inline-block rounded-lg border border-blue-600 px-5 py-2 text-sm font-semibold text-blue-600 hover:bg-blue-50"
                >
                  View Order Details →
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default MyOrders;
