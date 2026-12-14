import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  fetchAllDeliveries,
  updateDeliveryStatus
} from "../services/api";

function AdminDeliveries() {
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

        const data = await fetchAllDeliveries({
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

      await updateDeliveryStatus(id, newStatus);

      const data = await fetchAllDeliveries({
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
      setUpdatingId("");
    }
  };

    return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="max-w-7xl mx-auto">
                

        <header className="mb-6 border-b border-gray-200 pb-5">
          <p className="text-sm font-medium text-green-700">
            RentEase Admin
          </p>
          <h1 className="text-2xl font-bold text-gray-900">
            Delivery Management
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Monitor and manage all vendor deliveries.
          </p>
        </header>

        <nav className="mb-6 flex flex-wrap gap-2">
          {[
            { label: "Dashboard", path: "/admin" },
            { label: "Orders", path: "/admin/orders" },
            { label: "Rentals", path: "/admin/rentals" },
            { label: "Deliveries", path: "/admin/deliveries" },
            { label: "Pickups", path: "/admin/pickups" },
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
          <p className="text-center text-gray-500 mt-8">
            Loading deliveries...
          </p>
        )}

        {error && (
          <p className="bg-red-100 text-red-700 p-3 rounded-lg mt-6">
            {error}
          </p>
        )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
          <input
            type="text"
            placeholder="Search customer, vendor or product..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="border rounded-lg px-4 py-3 w-full"
          />
            <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="border rounded-lg px-4 py-3 w-full"
          >
            <option value="">All Delivery Statuses</option>
            <option value="scheduled">Scheduled</option>
            <option value="out_for_delivery">Out for Delivery</option>
            <option value="delivered">Delivered</option>
                      </select>
        </div>

        {!loading && !error && deliveries.length === 0 && (
          <div className="bg-white rounded-xl shadow-sm p-10 text-center mt-6">
            <h2 className="text-xl font-semibold text-gray-800">
              No Deliveries Found
            </h2>
            <p className="text-gray-500 mt-2">
              Delivery records will appear here when orders are ready for delivery.
            </p>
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
                  className="bg-white rounded-xl shadow-sm p-6"
                >
                  <div className="flex justify-between items-start gap-3 mb-4">
                    <h2 className="text-lg font-semibold text-gray-800">
                      Delivery #{delivery._id.slice(-6)}
                    </h2>
                    <span className="text-xs font-semibold px-3 py-1 rounded-full bg-blue-100 text-blue-700">
                      {delivery.status?.replaceAll("_", " ")}
                    </span>
                  </div>

                  <div className="space-y-2 text-sm text-gray-600">
                    <p>
                      <strong>Customer:</strong>{" "}
                      {delivery.customer?.name || "N/A"}
                    </p>
                    <p>
                      <strong>Vendor:</strong>{" "}
                      {delivery.vendor?.name || "N/A"}
                    </p>
                    <p>
                      <strong>Quantity:</strong>{" "}
                      {delivery.items?.reduce(
                        (total, item) => total + (item.quantity || 0),
                        0
                      ) || 0}
                    </p>
                    <p>
                      <strong>Delivery Date:</strong>{" "}
                      {delivery.scheduledDate
                        ? new Date(delivery.scheduledDate).toLocaleDateString()
                        : "N/A"}
                    </p>
                    <p>
                      <strong>City:</strong>{" "}
                      {delivery.deliveryAddress?.city || "N/A"}
                    </p>
                    <p>
                      <strong>State:</strong>{" "}
                      {delivery.deliveryAddress?.state || "N/A"}
                    </p>
                  </div>

                  {nextStatus && (
                    <button
                      onClick={() =>
                        handleStatusUpdate(delivery._id, nextStatus)
                      }
                      disabled={updatingId === delivery._id}
                      className="mt-5 w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
                    >
                      {updatingId === delivery._id
                        ? "Updating..."
                        : nextStatus === "out_for_delivery"
                        ? "Mark Out for Delivery"
                        : "Mark as Delivered"}
                    </button>
                  )}

                  {!nextStatus && (
                    <p className="mt-5 text-green-600 font-medium text-sm">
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

export default AdminDeliveries;