
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  fetchVendorOrderById,
  updateVendorItemStatus,
} from "../services/api";

function VendorOrderDetails() {
  const { id } = useParams();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [updatingProductId, setUpdatingProductId] = useState("");

  const loadOrder = async () => {
    try {
      const data = await fetchVendorOrderById(id);
      setOrder(data.order);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrder();
  }, [id]);

  const handleItemDecision = async (productId, status) => {
    const confirmed = window.confirm(
      `Are you sure you want to ${status} this product?`
    );

    if (!confirmed) return;

    setUpdatingProductId(productId);
    setActionError("");
    setSuccessMessage("");

    try {
      const data = await updateVendorItemStatus(id, productId, status);

      setSuccessMessage(data.message);

      const updatedData = await fetchVendorOrderById(id);
      setOrder(updatedData.order);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setUpdatingProductId("");
    }
  };

  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatStatus = (value) => {
    if (!value) return "N/A";

    return value
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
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

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Loading order details...
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="mx-auto max-w-3xl rounded-xl bg-white p-8 text-center">
          <p className="text-red-600">
            {error || "Order not found"}
          </p>

          <Link
            to="/vendor/orders"
            className="mt-5 inline-block font-semibold text-blue-600 hover:underline"
          >
            Back to Vendor Orders
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="mx-auto max-w-5xl">
        <Link
          to="/vendor/orders"
          className="mb-6 inline-block font-semibold text-blue-600 hover:underline"
        >
          ← Back to Vendor Orders
        </Link>

        <div className="mb-6 flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              Order Details
            </h1>

            <p className="mt-2 break-all text-sm text-gray-600">
              Order ID: #{order._id}
            </p>

            <p className="mt-1 text-sm text-gray-500">
              Placed on {formatDate(order.createdAt)}
            </p>
          </div>

          <span
            className={`w-fit rounded-full px-4 py-2 text-sm font-semibold ${getStatusStyle(order.status)}`}
          >
            {formatStatus(order.status)}
          </span>
        </div>

        {successMessage && (
          <div className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-green-700">
            {successMessage}
          </div>
        )}

        {actionError && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            {actionError}
          </div>
        )}

        <div className="mb-6 grid gap-6 md:grid-cols-2">
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-bold text-gray-900">
              Customer Details
            </h2>

            <p className="text-gray-700">
              {order.user?.name || "Customer"}
            </p>

            <p className="mt-2 text-gray-600">
              Phone: {order.user?.phone || "Not available"}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-bold text-gray-900">
              Delivery Details
            </h2>

            <p className="font-medium text-gray-800">
              {order.deliveryAddress?.fullName || "N/A"}
            </p>

            <p className="mt-2 text-sm text-gray-600">
              {[
                order.deliveryAddress?.addressLine,
                order.deliveryAddress?.city,
                order.deliveryAddress?.state,
                order.deliveryAddress?.postalCode,
              ]
                .filter(Boolean)
                .join(", ") || "Address not available"}
            </p>

            <p className="mt-3 text-sm text-gray-600">
              Phone: {order.deliveryAddress?.phone || "Not available"}
            </p>

            <p className="mt-2 text-sm text-gray-600">
              Delivery Date: {formatDate(order.deliveryDate)}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-xl font-bold text-gray-900">
            Your Order Items
          </h2>

          <div className="space-y-5">
            {order.items?.map((item, index) => {
              const productId =
                typeof item.product === "object"
                  ? item.product?._id
                  : item.product;

              const canDecide =
                order.status === "pending" &&
                order.paymentStatus === "pending" &&
                item.vendorStatus === "pending";

              return (
                <div
                  key={item._id || `${productId}-${index}`}
                  className="rounded-xl border border-gray-200 p-5"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">
                        {item.product?.name || "Product unavailable"}
                      </h3>

                      <p className="mt-2 text-sm text-gray-600">
                        Category: {item.product?.category || "N/A"}
                      </p>

                      <p className="mt-1 text-sm text-gray-600">
                        Subcategory: {item.product?.subCategory || "N/A"}
                      </p>

                      <p className="mt-1 text-sm text-gray-600">
                        Quantity: {item.quantity}
                      </p>

                      <p className="mt-1 text-sm text-gray-600">
                        Rental Tenure: {item.tenureMonths} months
                      </p>

                      <p className="mt-1 text-sm text-gray-600">
                        Monthly Rent: ₹
                        {(item.monthlyRent * item.quantity).toLocaleString("en-IN")}
                      </p>

                      <p className="mt-1 text-sm text-gray-600">
                        Security Deposit: ₹
                        {(item.securityDeposit * item.quantity).toLocaleString("en-IN")}
                      </p>
                    </div>

                    <span
                      className={`w-fit rounded-full px-3 py-1 text-sm font-semibold ${getStatusStyle(item.vendorStatus)}`}
                    >
                      {formatStatus(item.vendorStatus)}
                    </span>
                  </div>

                  {canDecide && (
                    <div className="mt-5 flex flex-wrap gap-3 border-t border-gray-100 pt-4">
                      <button
                        onClick={() =>
                          handleItemDecision(productId, "accepted")
                        }
                        disabled={Boolean(updatingProductId)}
                        className="rounded-lg bg-green-700 px-5 py-2.5 font-semibold text-white transition hover:bg-green-800 disabled:opacity-50"
                      >
                        {updatingProductId === productId
                          ? "Processing..."
                          : "Accept Order"}
                      </button>

                      <button
                        onClick={() =>
                          handleItemDecision(productId, "rejected")
                        }
                        disabled={Boolean(updatingProductId)}
                        className="rounded-lg border border-red-300 bg-red-50 px-5 py-2.5 font-semibold text-red-600 transition hover:bg-red-100 disabled:opacity-50"
                      >
                        Reject Order
                      </button>
                    </div>
                  )}

                  {!canDecide && item.vendorStatus === "pending" && (
                    <p className="mt-4 border-t border-gray-100 pt-4 text-sm text-gray-500">
                      Vendor decisions are not available for this order.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export default VendorOrderDetails;
