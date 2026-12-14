
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  fetchAllRentals,
  completeRental,
  resolveDepositDispute
} from "../services/api";

function AdminRentals() {
  const [rentals, setRentals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [completingId, setCompletingId] = useState("");
  const [dispute, setDispute] = useState("");
  const [resolveForms, setResolveForms] = useState({});
  const [resolvingId, setResolvingId] = useState("");

  const loadRentals = async () => {
    setLoading(true);
    setError("");

    try {
      const data = await fetchAllRentals({
        status,
        dispute,
        search: search.trim(),
        page,
        limit: 10
      });

      setRentals(data.rentals || []);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRentals();
  }, [status, dispute, search, page]);

  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  const formatCurrency = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN")}`;

  const updateResolveForm = (rentalId, changes) =>
    setResolveForms((current) => ({
      ...current,
      [rentalId]: { ...current[rentalId], ...changes }
    }));

  const handleResolveDispute = async (rental) => {
    const form = resolveForms[rental._id] || {};
    const decision = form.decision;
    const adminResponse = (form.adminResponse || "").trim();

    setError("");
    setMessage("");

    if (!["upheld", "adjusted"].includes(decision)) {
      setError("Please choose a decision for the dispute.");
      return;
    }

    if (adminResponse.length < 3) {
      setError("Please write a response for the customer.");
      return;
    }

    const payload = { decision, adminResponse };

    if (decision === "adjusted") {
      const newDeduction = Number(form.damageDeduction);

      if (
        form.damageDeduction === undefined ||
        form.damageDeduction === "" ||
        !Number.isFinite(newDeduction) ||
        newDeduction < 0 ||
        newDeduction >= rental.damageDeduction
      ) {
        setError(
          "The adjusted deduction must be lower than the current deduction."
        );
        return;
      }

      payload.damageDeduction = newDeduction;
    }

    try {
      setResolvingId(rental._id);
      const data = await resolveDepositDispute(rental._id, payload);
      setMessage(data.message);
      setResolveForms((current) => {
        const updated = { ...current };
        delete updated[rental._id];
        return updated;
      });
      await loadRentals();
    } catch (err) {
      setError(err.message);
    } finally {
      setResolvingId("");
    }
  };

  const handleCompleteRental = async (rental) => {
    const confirmed = window.confirm(
      `Are you sure you want to complete the rental for "${rental.productName}"? Make sure its pickup has been received.`
    );

    if (!confirmed) return;

    setCompletingId(rental._id);
    setError("");
    setMessage("");

    try {
      const data = await completeRental(rental._id);

      setMessage(
        data.orderCompleted
          ? "Rental completed successfully. The parent order is also completed."
          : "Rental completed successfully."
      );

      await loadRentals();
    } catch (err) {
      setError(err.message);
    } finally {
      setCompletingId("");
    }
  };

    return (
    <div className="min-h-screen bg-gray-50">

      <div className="px-4 py-10">
      <div className="max-w-7xl mx-auto">

        <header className="mb-6 border-b border-gray-200 pb-5">
          <p className="text-sm font-medium text-green-700">
            RentEase Admin
          </p>
          <h1 className="text-2xl font-bold text-gray-900">
            Rental Management
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Monitor and manage all platform rentals.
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

        <div className="bg-white rounded-xl shadow-sm p-5 mb-6">
          <div className="flex flex-col md:flex-row gap-4">

            <input
              type="text"
              placeholder="Search product, customer or vendor..."
              value={search}
              maxLength={100}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="flex-1 border border-gray-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
            />

            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="border border-gray-300 rounded-lg px-4 py-3 bg-white"
            >
              <option value="">All Rentals</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
            </select>

            <select
              value={dispute}
              onChange={(e) => {
                setDispute(e.target.value);
                setPage(1);
              }}
              className="border border-gray-300 rounded-lg px-4 py-3 bg-white"
            >
              <option value="">All Disputes</option>
              <option value="open">Open Disputes</option>
              <option value="resolved">Resolved Disputes</option>
            </select>

          </div>
        </div>

        {message && (
          <div className="bg-green-50 text-green-700 p-4 rounded-lg mb-5">
            {message}
          </div>
        )}

        {error && (
          <div className="bg-red-50 text-red-700 p-4 rounded-lg mb-5">
            {error}
          </div>
        )}

        {loading ? (
          <div className="text-center py-16 text-gray-600">
            Loading platform rentals...
          </div>
        ) : rentals.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm text-center py-16">
            <h2 className="text-xl font-semibold text-gray-800">
              No rentals found
            </h2>
            <p className="text-gray-500 mt-2">
              Platform rental records will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-5">

            {rentals.map((rental) => {
              const productName =
                rental.product?.name || rental.productName || "Product";

              return (
                <div
                  key={rental._id}
                  className="bg-white rounded-xl shadow-sm p-5"
                >
                  <div className="flex flex-col lg:flex-row lg:justify-between gap-5">

                    <div className="flex-1">

                      <div className="flex flex-wrap items-center gap-3">
                        <h2 className="text-xl font-semibold text-gray-900">
                          {productName}
                        </h2>

                        <span
                          className={`px-3 py-1 rounded-full text-sm font-medium capitalize ${
                            rental.status === "active"
                              ? "bg-green-100 text-green-700"
                              : "bg-gray-100 text-gray-700"
                          }`}
                        >
                          {rental.status}
                        </span>

                        {rental.depositDispute?.status === "open" && (
                          <span className="px-3 py-1 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800">
                            Dispute open
                          </span>
                        )}

                        {rental.depositDispute?.status === "resolved" && (
                          <span className="px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                            Dispute resolved
                          </span>
                        )}
                      </div>

                      <p className="text-sm text-gray-500 mt-2">
                        Rental ID: {rental._id}
                      </p>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-5">

                        <div>
                          <p className="text-xs text-gray-500">Customer</p>
                          <p className="font-medium">
                            {rental.customer?.name || "—"}
                          </p>
                          <p className="text-sm text-gray-500">
                            {rental.customer?.phone || ""}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-500">Vendor</p>
                          <p className="font-medium">
                            {rental.vendor?.name || "—"}
                          </p>
                          <p className="text-sm text-gray-500">
                            {rental.vendor?.phone || ""}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-500">Monthly Rent</p>
                          <p className="font-semibold">
                            {formatCurrency(rental.monthlyRent)}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-500">Deposit</p>
                          <p className="font-semibold">
                            {formatCurrency(rental.securityDeposit)}
                          </p>
                        </div>

                      </div>

                      <div className="flex flex-wrap gap-x-8 gap-y-2 mt-5 text-sm text-gray-600">
                        <p>Quantity: {rental.quantity}</p>
                        <p>Tenure: {rental.tenureMonths} Months</p>
                        <p>Start: {formatDate(rental.startDate)}</p>
                        <p>End: {formatDate(rental.endDate)}</p>
                      </div>

                      {rental.depositDispute?.status === "open" && (
                        <div className="mt-5 rounded-lg border border-yellow-300 bg-yellow-50 p-4 text-sm">
                          <p className="font-semibold text-yellow-800">
                            Deposit dispute raised by the customer
                          </p>
                          <p className="mt-1 text-gray-700">
                            <strong>Reason:</strong> {rental.depositDispute.reason}
                          </p>
                          <p className="mt-1 text-gray-700">
                            <strong>Current damage deduction:</strong>{" "}
                            {formatCurrency(rental.damageDeduction)} of{" "}
                            {formatCurrency(rental.securityDeposit * rental.quantity)} deposit
                          </p>

                          <div className="mt-3 grid gap-3 md:grid-cols-2">
                            <select
                              value={resolveForms[rental._id]?.decision || ""}
                              onChange={(e) =>
                                updateResolveForm(rental._id, {
                                  decision: e.target.value
                                })
                              }
                              className="border rounded-lg px-3 py-2 bg-white"
                            >
                              <option value="">Select decision</option>
                              <option value="upheld">Uphold original deduction</option>
                              <option value="adjusted">Reduce deduction</option>
                            </select>

                            {resolveForms[rental._id]?.decision === "adjusted" && (
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                placeholder="New deduction amount (₹)"
                                value={resolveForms[rental._id]?.damageDeduction ?? ""}
                                onChange={(e) =>
                                  updateResolveForm(rental._id, {
                                    damageDeduction: e.target.value
                                  })
                                }
                                className="border rounded-lg px-3 py-2"
                              />
                            )}
                          </div>

                          <textarea
                            rows={2}
                            maxLength={1000}
                            placeholder="Response to the customer..."
                            value={resolveForms[rental._id]?.adminResponse || ""}
                            onChange={(e) =>
                              updateResolveForm(rental._id, {
                                adminResponse: e.target.value
                              })
                            }
                            className="border rounded-lg px-3 py-2 w-full mt-3"
                          />

                          <button
                            onClick={() => handleResolveDispute(rental)}
                            disabled={resolvingId === rental._id}
                            className="mt-3 rounded-lg bg-green-600 px-4 py-2 font-medium text-white hover:bg-green-700 disabled:opacity-50"
                          >
                            {resolvingId === rental._id
                              ? "Resolving..."
                              : "Resolve Dispute"}
                          </button>
                        </div>
                      )}

                      {rental.depositDispute?.status === "resolved" && (
                        <div className="mt-5 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-gray-700">
                          <p>
                            <strong>Decision:</strong>{" "}
                            {rental.depositDispute.decision === "adjusted"
                              ? "Deduction reduced"
                              : "Original deduction upheld"}{" "}
                            (original{" "}
                            {formatCurrency(
                              rental.depositDispute.originalDamageDeduction
                            )}
                            , now {formatCurrency(rental.damageDeduction)})
                          </p>
                          <p className="mt-1">
                            <strong>Response:</strong>{" "}
                            {rental.depositDispute.adminResponse}
                          </p>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-5 mt-5">
                        <Link
                          to={`/rentals/${rental._id}`}
                          className="text-blue-600 font-medium hover:underline"
                        >
                          View Rental Details →
                        </Link>

                        {rental.status === "active" && (
                          <button
                            onClick={() => handleCompleteRental(rental)}
                            disabled={completingId === rental._id}
                            className="text-green-700 font-medium hover:underline disabled:opacity-50"
                          >
                            {completingId === rental._id
                              ? "Completing..."
                              : "Complete Rental"}
                          </button>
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
    </div>
  );
}

export default AdminRentals;
