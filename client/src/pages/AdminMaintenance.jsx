
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  fetchAllMaintenanceRequests,
  updateMaintenanceStatus
} from "../services/api";

function AdminMaintenance() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [updatingId, setUpdatingId] = useState("");

  const [responses, setResponses] = useState({});
  const [resolutionNotes, setResolutionNotes] = useState({});

  const loadRequests = async () => {
    setLoading(true);
    setError("");

    try {
      const data = await fetchAllMaintenanceRequests({
        status,
        search: search.trim(),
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
  }, [status, search, page]);

  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  const handleStatusUpdate = async (request, newStatus) => {
    const updates = { status: newStatus };

    if (newStatus === "rejected") {
      const response = (responses[request._id] || "").trim();

      if (!response) {
        setError("Please enter a response before rejecting the request.");
        return;
      }

      updates.vendorResponse = response;
    }

    if (newStatus === "resolved") {
      const notes = (resolutionNotes[request._id] || "").trim();

      if (!notes) {
        setError("Please enter resolution notes before resolving the request.");
        return;
      }

      updates.resolutionNotes = notes;
    }

    setUpdatingId(request._id);
    setError("");
    setMessage("");

    try {
      await updateMaintenanceStatus(request._id, updates);

      setMessage(`Maintenance request ${newStatus.replace("_", " ")} successfully.`);

      await loadRequests();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId("");
    }
  };

  const statusStyle = (value) => {
    const styles = {
      requested: "bg-yellow-100 text-yellow-700",
      accepted: "bg-blue-100 text-blue-700",
      rejected: "bg-red-100 text-red-700",
      in_progress: "bg-orange-100 text-orange-700",
      resolved: "bg-green-100 text-green-700"
    };

    return styles[value] || "bg-gray-100 text-gray-700";
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="px-4 py-10">
        <div className="mx-auto max-w-7xl">

          <header className="mb-6 border-b border-gray-200 pb-5">
            <p className="text-sm font-medium text-green-700">
              RentEase Admin
            </p>
            <h1 className="text-2xl font-bold text-gray-900">
              Maintenance Management
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Monitor and manage customer maintenance requests across the platform.
            </p>
          </header>

          <nav className="mb-6 flex flex-wrap gap-2">
            {[
              { label: "Dashboard", path: "/admin" },
              { label: "Orders", path: "/admin/orders" },
              { label: "Rentals", path: "/admin/rentals" },
              { label: "Deliveries", path: "/admin/deliveries" },
              { label: "Pickups", path: "/admin/pickups" },
              { label: "Maintenance", path: "/admin/maintenance" }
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

          <div className="mb-6 rounded-xl bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-4 md:flex-row">
              <input
                type="text"
                placeholder="Search product, customer or vendor..."
                value={search}
                maxLength={100}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="flex-1 rounded-lg border border-gray-300 px-4 py-3 outline-none focus:ring-2 focus:ring-green-500"
              />

              <select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-gray-300 bg-white px-4 py-3"
              >
                <option value="">All Requests</option>
                <option value="requested">Requested</option>
                <option value="accepted">Accepted</option>
                <option value="rejected">Rejected</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>
          </div>

          {message && (
            <div className="mb-5 rounded-lg bg-green-50 p-4 text-green-700">
              {message}
            </div>
          )}

          {error && (
            <div className="mb-5 rounded-lg bg-red-50 p-4 text-red-700">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-16 text-center text-gray-600">
              Loading maintenance requests...
            </div>
          ) : requests.length === 0 ? (
            <div className="rounded-xl bg-white py-16 text-center shadow-sm">
              <h2 className="text-xl font-semibold text-gray-800">
                No maintenance requests found
              </h2>
              <p className="mt-2 text-gray-500">
                Customer maintenance requests will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {requests.map((request) => {
                const productName =
                  request.product?.name ||
                  request.productName ||
                  "Product";

                return (
                  <div
                    key={request._id}
                    className="rounded-xl bg-white p-5 shadow-sm"
                  >
                    <div className="flex flex-col gap-5 lg:flex-row lg:justify-between">
                      <div className="flex-1">

                        <div className="flex flex-wrap items-center gap-3">
                          <h2 className="text-xl font-semibold text-gray-900">
                            {productName}
                          </h2>

                          <span className={`rounded-full px-3 py-1 text-sm font-medium capitalize ${statusStyle(request.status)}`}>
                            {request.status.replace("_", " ")}
                          </span>
                        </div>

                        <p className="mt-2 text-sm text-gray-500">
                          Request ID: {request._id}
                        </p>

                        <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-4">
                          <div>
                            <p className="text-xs text-gray-500">Customer</p>
                            <p className="font-medium">
                              {request.customer?.name || "—"}
                            </p>
                            <p className="text-sm text-gray-500">
                              {request.customer?.phone || ""}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-gray-500">Vendor</p>
                            <p className="font-medium">
                              {request.vendor?.name || "—"}
                            </p>
                            <p className="text-sm text-gray-500">
                              {request.vendor?.phone || ""}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-gray-500">Issue Type</p>
                            <p className="font-medium capitalize">
                              {request.issueType?.replace("_", " ") || "—"}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs text-gray-500">Request Date</p>
                            <p className="font-medium">
                              {formatDate(request.createdAt)}
                            </p>
                          </div>
                        </div>

                        <div className="mt-5">
                          <p className="text-xs text-gray-500">Description</p>
                          <p className="mt-1 text-sm text-gray-700">
                            {request.description}
                          </p>
                        </div>

                        {request.vendorResponse && (
                          <div className="mt-4 rounded-lg bg-red-50 p-3">
                            <p className="text-xs font-semibold text-red-700">
                              Vendor Response
                            </p>
                            <p className="mt-1 text-sm text-gray-700">
                              {request.vendorResponse}
                            </p>
                          </div>
                        )}

                        {request.resolutionNotes && (
                          <div className="mt-4 rounded-lg bg-green-50 p-3">
                            <p className="text-xs font-semibold text-green-700">
                              Resolution Notes
                            </p>
                            <p className="mt-1 text-sm text-gray-700">
                              {request.resolutionNotes}
                            </p>
                          </div>
                        )}

                        <div className="mt-5 space-y-3">
                          {request.status === "requested" && (
                            <>
                              <textarea
                                rows="2"
                                maxLength={1000}
                                placeholder="Reason for rejection (required only when rejecting)"
                                value={responses[request._id] || ""}
                                onChange={(e) =>
                                  setResponses((prev) => ({
                                    ...prev,
                                    [request._id]: e.target.value
                                  }))
                                }
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                              />

                              <div className="flex flex-wrap gap-4">
                                <button
                                  onClick={() => handleStatusUpdate(request, "accepted")}
                                  disabled={updatingId === request._id}
                                  className="font-medium text-green-700 hover:underline disabled:opacity-50"
                                >
                                  Accept Request
                                </button>

                                <button
                                  onClick={() => handleStatusUpdate(request, "rejected")}
                                  disabled={updatingId === request._id}
                                  className="font-medium text-red-600 hover:underline disabled:opacity-50"
                                >
                                  Reject Request
                                </button>
                              </div>
                            </>
                          )}

                          {request.status === "accepted" && (
                            <button
                              onClick={() => handleStatusUpdate(request, "in_progress")}
                              disabled={updatingId === request._id}
                              className="font-medium text-orange-700 hover:underline disabled:opacity-50"
                            >
                              Start Work
                            </button>
                          )}

                          {request.status === "in_progress" && (
                            <>
                              <textarea
                                rows="2"
                                maxLength={1000}
                                placeholder="Enter resolution notes..."
                                value={resolutionNotes[request._id] || ""}
                                onChange={(e) =>
                                  setResolutionNotes((prev) => ({
                                    ...prev,
                                    [request._id]: e.target.value
                                  }))
                                }
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                              />

                              <button
                                onClick={() => handleStatusUpdate(request, "resolved")}
                                disabled={updatingId === request._id}
                                className="font-medium text-green-700 hover:underline disabled:opacity-50"
                              >
                                Mark as Resolved
                              </button>
                            </>
                          )}

                          {updatingId === request._id && (
                            <p className="text-sm text-gray-500">
                              Updating request...
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {!loading && !error && totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-4">
              <button
                onClick={() => setPage((current) => current - 1)}
                disabled={page === 1}
                className="rounded-lg border px-4 py-2 disabled:opacity-40"
              >
                Previous
              </button>

              <span className="text-gray-600">
                Page {page} of {totalPages}
              </span>

              <button
                onClick={() => setPage((current) => current + 1)}
                disabled={page === totalPages}
                className="rounded-lg border px-4 py-2 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

export default AdminMaintenance;
