
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchMyMaintenanceRequests } from "../services/api";

function MyMaintenance() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    const loadRequests = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await fetchMyMaintenanceRequests({
          status,
          page,
          limit: 10
        });

        setRequests(data.maintenanceRequests || []);
        setTotalPages(data.totalPages || 1);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadRequests();
  }, [status, page]);

  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  const getStatusStyle = (value) => {
    const styles = {
      requested: "bg-yellow-100 text-yellow-800",
      accepted: "bg-blue-100 text-blue-800",
      rejected: "bg-red-100 text-red-800",
      in_progress: "bg-purple-100 text-purple-800",
      resolved: "bg-green-100 text-green-800"
    };

    return styles[value] || "bg-gray-100 text-gray-700";
  };

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="max-w-6xl mx-auto">

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            My Maintenance Requests
          </h1>
          <p className="text-gray-600 mt-2">
            Track maintenance requests for your rented products.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row justify-between gap-4 mb-6">
          <Link
            to="/my-rentals"
            className="text-blue-600 font-medium hover:underline"
          >
            ← Back to My Rentals
          </Link>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="border border-gray-300 rounded-lg px-4 py-2 bg-white"
          >
            <option value="">All Requests</option>
            <option value="requested">Requested</option>
            <option value="accepted">Accepted</option>
            <option value="rejected">Rejected</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>

        {loading ? (
          <div className="text-center py-16 text-gray-600">
            Loading maintenance requests...
          </div>
        ) : error ? (
          <div className="bg-red-50 text-red-700 p-4 rounded-lg">
            {error}
          </div>
        ) : requests.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm text-center py-16 px-4">
            <h2 className="text-xl font-semibold text-gray-800">
              No maintenance requests found
            </h2>
            <p className="text-gray-500 mt-2">
              Your maintenance requests will appear here.
            </p>
            <Link
              to="/my-rentals"
              className="inline-block mt-5 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700"
            >
              View My Rentals
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            {requests.map((request) => (
              <div
                key={request._id}
                className="bg-white rounded-xl shadow-sm p-5"
              >
                <div className="flex flex-wrap justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900">
                      {request.productName || request.product?.name || "Product"}
                    </h2>

                    <p className="text-sm text-gray-500 mt-1">
                      {request.issueType?.replaceAll("_", " ")}
                    </p>
                  </div>

                  <span
                    className={`px-3 py-1 rounded-full text-sm font-medium capitalize h-fit ${getStatusStyle(request.status)}`}
                  >
                    {request.status?.replaceAll("_", " ")}
                  </span>
                </div>

                <div className="mt-5">
                  <p className="text-xs text-gray-500">Issue Description</p>
                  <p className="text-gray-800 mt-1 whitespace-pre-wrap">
                    {request.description}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5">
                  <div>
                    <p className="text-xs text-gray-500">Request Date</p>
                    <p className="font-medium text-gray-900">
                      {formatDate(request.createdAt)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">Vendor</p>
                    <p className="font-medium text-gray-900">
                      {request.vendor?.name || "—"}
                    </p>
                  </div>
                </div>

                {request.vendorResponse && (
                  <div className="mt-5 bg-blue-50 rounded-lg p-4">
                    <p className="text-sm font-semibold text-blue-900">
                      Vendor Response
                    </p>
                    <p className="text-sm text-blue-800 mt-1">
                      {request.vendorResponse}
                    </p>
                  </div>
                )}

                {request.resolutionNotes && (
                  <div className="mt-4 bg-green-50 rounded-lg p-4">
                    <p className="text-sm font-semibold text-green-900">
                      Resolution Notes
                    </p>
                    <p className="text-sm text-green-800 mt-1">
                      {request.resolutionNotes}
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {!loading && !error && totalPages > 1 && (
          <div className="flex justify-center items-center gap-4 mt-8">
            <button
              onClick={() => setPage((current) => current - 1)}
              disabled={page === 1}
              className="px-4 py-2 border rounded-lg disabled:opacity-40"
            >
              Previous
            </button>

            <span className="text-gray-600">
              Page {page} of {totalPages}
            </span>

            <button
              onClick={() => setPage((current) => current + 1)}
              disabled={page === totalPages}
              className="px-4 py-2 border rounded-lg disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}

      </div>
    </div>
  );
}

export default MyMaintenance;
