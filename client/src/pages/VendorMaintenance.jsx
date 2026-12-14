
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  fetchVendorMaintenanceRequests,
  updateMaintenanceStatus
} from "../services/api";

function VendorMaintenance() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [updatingId, setUpdatingId] = useState("");
  const [responses, setResponses] = useState({});
  const [resolutionNotes, setResolutionNotes] = useState({});
  const [actionError, setActionError] = useState("");

  const loadRequests = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await fetchVendorMaintenanceRequests({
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

  useEffect(() => {
    loadRequests();
  }, [status, page]);

  const handleStatusUpdate = async (requestId, newStatus) => {
    try {
      setUpdatingId(requestId);
      setActionError("");

      const updates = { status: newStatus };

      if (newStatus === "rejected") {
        updates.vendorResponse = responses[requestId]?.trim() || "";
      }

      if (newStatus === "resolved") {
        updates.resolutionNotes = resolutionNotes[requestId]?.trim() || "";
      }

      await updateMaintenanceStatus(requestId, updates);

      await loadRequests();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setUpdatingId("");
    }
  };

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
            Maintenance Management
          </h1>
          <p className="text-gray-600 mt-2">
            Review and manage maintenance requests for your products.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row justify-between gap-4 mb-6">
          <Link
            to="/vendor"
            className="text-blue-600 font-medium hover:underline"
          >
            ← Back to Dashboard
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

        {actionError && (
          <div className="bg-red-50 text-red-700 p-3 rounded-lg mb-4">
            {actionError}
          </div>
        )}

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
              Customer maintenance requests will appear here.
            </p>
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

                    <p className="text-sm text-gray-500 mt-1 capitalize">
                      {request.issueType?.replaceAll("_", " ")}
                    </p>
                  </div>

                  <span
                    className={`px-3 py-1 rounded-full text-sm font-medium capitalize h-fit ${getStatusStyle(request.status)}`}
                  >
                    {request.status?.replaceAll("_", " ")}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5">
                  <div>
                    <p className="text-xs text-gray-500">Customer</p>
                    <p className="font-medium text-gray-900">
                      {request.customer?.name || "—"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">Request Date</p>
                    <p className="font-medium text-gray-900">
                      {formatDate(request.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="mt-5">
                  <p className="text-xs text-gray-500">Issue Description</p>
                  <p className="text-gray-800 mt-1 whitespace-pre-wrap">
                    {request.description}
                  </p>
                </div>

                {request.status === "requested" && (
                  <div className="mt-5 space-y-3">
                    <textarea
                      value={responses[request._id] || ""}
                      onChange={(e) =>
                        setResponses((current) => ({
                          ...current,
                          [request._id]: e.target.value
                        }))
                      }
                      rows={2}
                      maxLength={1000}
                      placeholder="Response is required only if you reject this request."
                      className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    />

                    <div className="flex flex-wrap gap-3">
                      <button
                        onClick={() =>
                          handleStatusUpdate(request._id, "accepted")
                        }
                        disabled={updatingId === request._id}
                        className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50"
                      >
                        Accept Request
                      </button>

                      <button
                        onClick={() =>
                          handleStatusUpdate(request._id, "rejected")
                        }
                        disabled={
                          updatingId === request._id ||
                          !(responses[request._id] || "").trim()
                        }
                        className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 disabled:opacity-50"
                      >
                        Reject Request
                      </button>
                    </div>
                  </div>
                )}

                {request.status === "accepted" && (
                  <div className="mt-5">
                    <button
                      onClick={() =>
                        handleStatusUpdate(request._id, "in_progress")
                      }
                      disabled={updatingId === request._id}
                      className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
                    >
                      Start Work
                    </button>
                  </div>
                )}

                {request.status === "in_progress" && (
                  <div className="mt-5 space-y-3">
                    <textarea
                      value={resolutionNotes[request._id] || ""}
                      onChange={(e) =>
                        setResolutionNotes((current) => ({
                          ...current,
                          [request._id]: e.target.value
                        }))
                      }
                      rows={2}
                      maxLength={1000}
                      placeholder="Enter resolution details..."
                      className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    />

                    <button
                      onClick={() =>
                        handleStatusUpdate(request._id, "resolved")
                      }
                      disabled={
                        updatingId === request._id ||
                        !(resolutionNotes[request._id] || "").trim()
                      }
                      className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50"
                    >
                      Mark as Resolved
                    </button>
                  </div>
                )}

                {request.vendorResponse && (
                  <div className="mt-4 bg-blue-50 rounded-lg p-4">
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

                {updatingId === request._id && (
                  <p className="text-sm text-gray-500 mt-3">
                    Updating request...
                  </p>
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

export default VendorMaintenance;
