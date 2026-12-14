
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchMyDeliveries } from "../services/api";

function MyDeliveries() {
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


  useEffect(() => {
    const loadDeliveries = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await fetchMyDeliveries({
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


  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="max-w-6xl mx-auto">
        <Link
          to="/products"
          className="text-blue-600 hover:underline text-sm"
        >
          ← Back to Products
        </Link>

        <h1 className="text-3xl font-bold text-gray-900 mt-5">
          My Deliveries
        </h1>

        {loading && (
          <div className="text-center py-12 text-gray-500">
            Loading your deliveries...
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
              Your delivery records will appear here once an order is placed.
            </p>
            <Link
              to="/products"
              className="inline-block mt-5 bg-blue-600 text-white px-5 py-2 rounded-lg hover:bg-blue-700"
            >
              Explore Products
            </Link>
          </div>
        )}

        {!loading && !error && deliveries.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
            {deliveries.map((delivery) => (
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
                    <span className="font-medium text-gray-800">
                      Quantity:
                    </span>{" "}
                    {delivery.items?.reduce(
                      (total, item) => total + item.quantity,
                      0
                    )}
                  </p>

                  <p>
                    <span className="font-medium text-gray-800">
                      Delivery Date:
                    </span>{" "}
                    {delivery.scheduledDate
                      ? new Date(delivery.scheduledDate).toLocaleDateString()
                      : "Not scheduled"}
                  </p>

                  <p>
                    <span className="font-medium text-gray-800">
                      Address:
                    </span>{" "}
                    {delivery.deliveryAddress?.city},{" "}
                    {delivery.deliveryAddress?.state}
                  </p>

                  <p>
                    <span className="font-medium text-gray-800">
                      Order Status:
                    </span>{" "}
                    {delivery.order?.status?.replaceAll("_", " ") || "N/A"}
                  </p>

                  {delivery.dispatchedAt && (
                    <p>
                      <span className="font-medium text-gray-800">
                        Dispatched:
                      </span>{" "}
                      {new Date(delivery.dispatchedAt).toLocaleString()}
                    </p>
                  )}

                  {delivery.deliveredAt && (
                    <p>
                      <span className="font-medium text-gray-800">
                        Delivered:
                      </span>{" "}
                      {new Date(delivery.deliveredAt).toLocaleString()}
                    </p>
                  )}
                </div>
              </div>
            ))}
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

export default MyDeliveries;
