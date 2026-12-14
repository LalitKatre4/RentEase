
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { fetchOrderById, cancelOrder } from "../services/api";

function OrderDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelling, setCancelling] = useState(false);
    const [cancelMessage, setCancelMessage] = useState("");

  useEffect(() => {
    const loadOrder = async () => {
      const token = localStorage.getItem("rentease_token");
      const user = JSON.parse(
        localStorage.getItem("rentease_user") || "null"
      );

      if (!token || user?.role !== "customer") {
        navigate("/login");
        return;
      }

      try {
        const data = await fetchOrderById(id);
        setOrder(data.order);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadOrder();
  }, [id, navigate]);
  const handleCancelOrder = async () => {
  const confirmed = window.confirm(
    "Are you sure you want to cancel this rental order?"
  );

  if (!confirmed) return;

  setCancelling(true);
  setError("");
  setCancelMessage("");

  try {
    const data = await cancelOrder(id);
    setCancelMessage(data.message);

    const updatedOrder = await fetchOrderById(id);
    setOrder(updatedOrder.order);
  } catch (err) {
    setError(err.message);
  } finally {
    setCancelling(false);
  }
};

  if (loading) {
    return <div className="py-20 text-center">Loading order details...</div>;
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-gray-50 px-4 py-20 text-center">
        <p className="text-red-600">{error || "Order not found"}</p>
        <Link to="/my-orders" className="mt-4 inline-block text-blue-600 hover:underline">
          Back to My Orders
        </Link>
      </div>
    );
  }

  const address = order.deliveryAddress || {};

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="mx-auto max-w-5xl">
        <Link to="/my-orders" className="text-sm text-blue-600 hover:underline">
          ← Back to My Orders
        </Link>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Order Details
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              Order ID: {order._id}
            </p>
          </div>

          <span className="rounded-full bg-blue-100 px-4 py-2 text-sm font-semibold capitalize text-blue-700">
            {order.status?.replaceAll("_", " ")}
          </span>
          {cancelMessage && (
  <p className="mt-3 w-full rounded-lg bg-green-100 p-3 text-sm text-green-700">
    {cancelMessage}
  </p>
)}

{["pending", "confirmed"].includes(order.status) &&
  order.paymentStatus === "pending" && (
    <button
      onClick={handleCancelOrder}
      disabled={cancelling}
      className="rounded-lg border border-red-300 bg-red-50 px-5 py-2 font-semibold text-red-600 transition hover:bg-red-100 disabled:opacity-50"
    >
      {cancelling ? "Cancelling..." : "Cancel Order"}
    </button>
  )}
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <section className="rounded-xl bg-white p-6 shadow-sm">
              <h2 className="text-xl font-semibold">Rental Products</h2>

              <div className="mt-5 space-y-5">
                {order.items?.map((item, index) => {
                  const product = item.product;
                  const image = product?.images?.[0];
                  const imageUrl =
                    typeof image === "string" ? image : image?.url;

                  return (
                    <div key={product?._id || index} className="flex gap-4 border-b pb-5 last:border-0">
                      <img
                        src={imageUrl || "https://placehold.co/120x120?text=RentEase"}
                        alt={product?.name || "Rental product"}
                        className="h-24 w-24 rounded-lg object-cover"
                      />

                      <div className="flex-1">
                        <h3 className="font-semibold">
                          {product?.name || "Product unavailable"}
                        </h3>
                        <p className="mt-1 text-sm capitalize text-gray-500">
                          {product?.category} / {product?.subCategory}
                        </p>
                        <p className="mt-2 text-sm text-gray-600">
                          Quantity: {item.quantity}
                        </p>
                        <p className="text-sm text-gray-600">
                          Rental Duration: {item.tenureMonths} months
                        </p>
                        <p className="mt-2 font-semibold text-blue-600">
                          ₹{item.monthlyRent} / month
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="rounded-xl bg-white p-6 shadow-sm">
              <h2 className="text-xl font-semibold">Delivery Address</h2>
              <div className="mt-4 space-y-1 text-sm text-gray-600">
                <p className="font-semibold text-gray-900">{address.fullName}</p>
                <p>{address.phone}</p>
                <p>{address.addressLine}</p>
                <p>
                  {address.city}, {address.state} - {address.postalCode}
                </p>
              </div>
              <p className="mt-4 text-sm text-gray-600">
                Delivery Date:{" "}
                {order.deliveryDate
                  ? new Date(order.deliveryDate).toLocaleDateString("en-IN")
                  : "Not available"}
              </p>
            </section>
          </div>

          <aside className="h-fit rounded-xl bg-white p-6 shadow-sm">
            <h2 className="text-xl font-semibold">Payment Summary</h2>

            <div className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-gray-500">Monthly Rent</span>
                <span>₹{order.totalMonthlyRent}</span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-gray-500">Total Rental Amount</span>
                <span>₹{order.totalRentalAmount}</span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-gray-500">Security Deposit</span>
                <span>₹{order.totalSecurityDeposit}</span>
              </div>

              <div className="flex justify-between border-t pt-4 text-lg font-bold">
                <span>Grand Total</span>
                <span>₹{order.grandTotal}</span>
              </div>
            </div>

            <div className="mt-5 border-t pt-4 text-sm">
              <p className="text-gray-500">Payment Status</p>
              <p className="mt-1 font-semibold capitalize">
                {order.paymentStatus}
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

export default OrderDetails;
