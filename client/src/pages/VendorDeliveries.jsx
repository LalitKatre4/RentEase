
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  fetchVendorDeliveries,
  updateDeliveryStatus
} from "../services/api";

function VendorDeliveries() {
  const navigate = useNavigate();

const handleLogout = () => {
  localStorage.removeItem("rentease_token");
  localStorage.removeItem("rentease_user");
  navigate("/");
};
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 0
  });
  const [updatingId, setUpdatingId] = useState("");


  useEffect(() => {
    const loadDeliveries = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await fetchVendorDeliveries({
          status,
          search,
          page,
          limit: 10
        });

        setDeliveries(data.deliveries || []);
        setPagination({
          total: data.total || 0,
          totalPages: data.totalPages || 0
        });
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadDeliveries();
  }, [status, search, page]);


  const handleStatusUpdate = async (id, newStatus) => {
    try {
      setUpdatingId(id);
      setError("");

      const data = await updateDeliveryStatus(id, newStatus);

      setDeliveries((prev) =>
        prev.map((delivery) =>
          delivery._id === id
            ? { ...delivery, ...data.delivery }
            : delivery
        )
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId("");
    }
  };



  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="max-w-6xl mx-auto">
        <header className="mb-6 border-b border-gray-200 pb-5">
  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
    <div>
      <p className="text-sm font-medium text-green-700">
        RentEase Vendor
      </p>
      <h1 className="text-2xl font-bold text-gray-900">
        Delivery Management
      </h1>
      <p className="mt-1 text-sm text-gray-500">
        Track and manage deliveries assigned to your products.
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

        {loading && (
          <div className="text-center py-12 text-gray-500">
            Loading deliveries...
          </div>
        )}

        {!loading && error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 mt-6">
            {error}
          </div>
        )}


        {!loading && !error && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
            <input
              type="text"
              placeholder="Search by product, city or state..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Delivery Statuses</option>
              <option value="scheduled">Scheduled</option>
              <option value="out_for_delivery">Out for Delivery</option>
              <option value="delivered">Delivered</option>
            </select>
          </div>
        )}


        {!loading && !error && deliveries.length === 0 && (
          <div className="bg-white rounded-xl shadow-sm p-10 text-center mt-6">
            <h2 className="text-xl font-semibold text-gray-800">
              No Deliveries Found
            </h2>
            <p className="text-gray-500 mt-2">
              Your assigned deliveries will appear here.
            </p>
            <Link
              to="/vendor/orders"
              className="inline-block mt-5 bg-blue-600 text-white px-5 py-2 rounded-lg hover:bg-blue-700"
            >
              View Orders
            </Link>
          </div>
        )}

        {!loading && !error && deliveries.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
            {deliveries.map((delivery) => {
              const nextStatus =
                delivery.status === "scheduled"
                  ? "out_for_delivery"
                  : delivery.status === "out_for_delivery"
                  ? "delivered"
                  : null;

              return (
                <div
                  key={delivery._id}
                  className="bg-white rounded-xl shadow-sm border border-gray-100 p-6"
                >
                  <div className="flex justify-between items-start gap-3">
                    <h2 className="text-lg font-semibold text-gray-900">
                      {delivery.items?.map((item) => item.productName).join(", ")}
                    </h2>

                    <span className="text-xs font-semibold px-3 py-1 rounded-full bg-blue-100 text-blue-700 whitespace-nowrap">
                      {delivery.status?.replaceAll("_", " ")}
                    </span>
                  </div>

                  <div className="mt-5 space-y-3 text-sm text-gray-600">
                    <p>
                      <strong>Customer:</strong>{" "}
                      {delivery.customer?.name || "N/A"}
                    </p>

                    <p>
                      <strong>Phone:</strong>{" "}
                      {delivery.customer?.phone || "N/A"}
                    </p>

                    <p>
                      <strong>Quantity:</strong>{" "}
                      {delivery.items?.reduce(
                        (total, item) => total + item.quantity,
                        0
                      )}
                    </p>

                    <p>
                      <strong>Delivery Date:</strong>{" "}
                      {delivery.scheduledDate
                        ? new Date(delivery.scheduledDate).toLocaleDateString()
                        : "Not scheduled"}
                    </p>

                    <p>
                      <strong>Address:</strong>{" "}
                      {[
                        delivery.deliveryAddress?.addressLine,
                        delivery.deliveryAddress?.city,
                        delivery.deliveryAddress?.state,
                        delivery.deliveryAddress?.pincode
                      ].filter(Boolean).join(", ") || "N/A"}
                    </p>
                  </div>

                  {nextStatus && (
                    <button
                      onClick={() => handleStatusUpdate(delivery._id, nextStatus)}
                      disabled={updatingId === delivery._id}
                      className="w-full mt-6 bg-blue-600 text-white py-2.5 rounded-lg hover:bg-blue-700 disabled:opacity-50"
                    >
                      {updatingId === delivery._id
                        ? "Updating..."
                        : nextStatus === "out_for_delivery"
                        ? "Mark Out for Delivery"
                        : "Mark as Delivered"}
                    </button>
                  )}

                  {!nextStatus && (
                    <p className="mt-5 text-green-700 font-medium text-sm">
                      Delivery Completed
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}


        {!loading && !error && pagination.totalPages > 1 && (
          <div className="flex justify-center items-center gap-4 mt-8">
            <button
              onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
              disabled={page === 1}
              className="px-4 py-2 border rounded-lg disabled:opacity-40 hover:bg-gray-100"
            >
              Previous
            </button>

            <span className="text-sm text-gray-600">
              Page {page} of {pagination.totalPages}
            </span>

            <button
              onClick={() =>
                setPage((prev) =>
                  Math.min(prev + 1, pagination.totalPages)
                )
              }
              disabled={page === pagination.totalPages}
              className="px-4 py-2 border rounded-lg disabled:opacity-40 hover:bg-gray-100"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default VendorDeliveries;
