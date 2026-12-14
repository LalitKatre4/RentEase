
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  fetchAllPickups,
  updatePickupStatus
} from "../services/api";

function AdminPickups() {
  const [pickups, setPickups] = useState([]);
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
  const [scheduledDates, setScheduledDates] = useState({});
  const [inspectionData, setInspectionData] = useState({});

  const loadPickups = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await fetchAllPickups({
        status,
        search,
        page,
        limit: 10
      });

      setPickups(data.pickups || []);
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

  useEffect(() => {
    loadPickups();
  }, [status, search, page]);

  const handleStatusUpdate = async (
  pickupId,
  newStatus,
  inspection = {}
) => {
  try {
    setUpdatingId(pickupId);
    setError("");

    const updates = { status: newStatus };

    if (newStatus === "scheduled") {
      const selectedDate = scheduledDates[pickupId];

      if (!selectedDate) {
        setError("Please select a pickup date.");
        return;
      }

      const date = new Date(`${selectedDate}T00:00:00`);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (date <= today) {
        setError("Pickup date must be at least tomorrow.");
        return;
      }

      updates.scheduledDate = new Date(
        `${selectedDate}T12:00:00`
      ).toISOString();
    }

    if (newStatus === "received") {
      const condition = inspection.condition;

      if (!["good", "damaged", "missing_parts"].includes(condition)) {
        setError("Please select the returned product condition.");
        return;
      }

      const damageDescription =
        inspection.damageDescription?.trim() || "";

      const missingPartsDescription =
        inspection.missingPartsDescription?.trim() || "";

      const inspectionNotes =
        inspection.inspectionNotes?.trim() || "";
            const damageAmount =
              condition === "good" ? 0 : Number(inspection.damageAmount);
      if (
  condition !== "good" &&
  (
    inspection.damageAmount === undefined ||
    inspection.damageAmount === "" ||
    !Number.isFinite(damageAmount) ||
    damageAmount < 0
  )
) {
  setError("Please enter a valid damage amount.");
  return;
}

      if (condition === "good" && damageAmount > 0) {
        setError("Damage amount must be zero for a good condition product.");
        return;
      }

      if (condition === "damaged" && !damageDescription) {
        setError("Please describe the product damage.");
        return;
      }

      if (
        condition === "missing_parts" &&
        !missingPartsDescription
      ) {
        setError("Please describe the missing parts.");
        return;
      }

      updates.condition = condition;
      updates.damageDescription = damageDescription;
      updates.missingPartsDescription = missingPartsDescription;
      updates.inspectionNotes = inspectionNotes;
      updates.damageAmount = damageAmount;
    }

    await updatePickupStatus(pickupId, updates);
    await loadPickups();

    if (newStatus === "received") {
      setInspectionData((current) => {
        const updated = { ...current };
        delete updated[pickupId];
        return updated;
      });
    }
  } catch (err) {
    setError(err.message);
  } finally {
    setUpdatingId("");
  }
};

  const getNextStatus = (pickupStatus) => {
    if (pickupStatus === "requested") return "scheduled";
    if (pickupStatus === "scheduled") return "picked_up";
    if (pickupStatus === "picked_up") return "received";
    return null;
  };

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="max-w-7xl mx-auto">
            

        <header className="mb-6 border-b border-gray-200 pb-5">
          <p className="text-sm font-medium text-green-700">
            RentEase Admin
          </p>
          <h1 className="text-2xl font-bold text-gray-900">
            Pickup Management
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Monitor and manage all customer pickup requests.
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
            Loading pickups...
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
            <option value="">All Pickup Statuses</option>
            <option value="requested">Requested</option>
            <option value="scheduled">Scheduled</option>
            <option value="picked_up">Picked Up</option>
            <option value="received">Received</option>
          </select>
        </div>

        {!loading && !error && pickups.length === 0 && (
          <div className="bg-white rounded-xl shadow-sm p-10 text-center mt-6">
            <h2 className="text-xl font-semibold text-gray-800">
              No Pickups Found
            </h2>
            <p className="text-gray-500 mt-2">
              Pickup records will appear here when customers request them.
            </p>
          </div>
        )}

        {!loading && !error && pickups.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
            {pickups.map((pickup) => {
              const nextStatus = getNextStatus(pickup.status);

              return (
                <div
                  key={pickup._id}
                  className="bg-white rounded-xl shadow-sm p-6"
                >
                  <div className="flex justify-between items-start gap-3 mb-4">
                    <h2 className="text-lg font-semibold text-gray-800">
                      {pickup.productName ||
                        pickup.product?.name ||
                        "Product"}
                    </h2>

                    <span className="text-xs font-semibold px-3 py-1 rounded-full bg-blue-100 text-blue-700">
                      {pickup.status?.replaceAll("_", " ")}
                    </span>
                  </div>

                  <div className="space-y-2 text-sm text-gray-600">
                    <p>
                      <strong>Customer:</strong>{" "}
                      {pickup.customer?.name || "N/A"}
                    </p>

                    <p>
                      <strong>Vendor:</strong>{" "}
                      {pickup.vendor?.name || "N/A"}
                    </p>

                    <p>
                      <strong>Phone:</strong>{" "}
                      {pickup.customer?.phone || "N/A"}
                    </p>

                    <p>
                      <strong>Quantity:</strong>{" "}
                      {pickup.quantity || 0}
                    </p>

                    <p>
                      <strong>Scheduled Date:</strong>{" "}
                      {pickup.scheduledDate
                        ? new Date(pickup.scheduledDate).toLocaleDateString(
                            "en-IN"
                          )
                        : "Not scheduled"}
                    </p>
                    {pickup.status === "received" && (
                      <div className="mt-4 border-t pt-4 space-y-2">
                        <h3 className="font-semibold text-gray-800">
                          Return Inspection Details
                        </h3>

                        <p>
                          <strong>Condition:</strong>{" "}
                          {pickup.condition?.replaceAll("_", " ") || "N/A"}
                        </p>

                        {pickup.damageDescription && (
                          <p>
                            <strong>Damage:</strong> {pickup.damageDescription}
                          </p>
                        )}

                        {pickup.missingPartsDescription && (
                          <p>
                            <strong>Missing Parts:</strong>{" "}
                            {pickup.missingPartsDescription}
                          </p>
                        )}

                        {pickup.inspectionNotes && (
                          <p>
                            <strong>Inspection Notes:</strong>{" "}
                            {pickup.inspectionNotes}
                          </p>
                        )}
                        <p>
                          <strong>Damage Deduction:</strong>{" "}
                          <span className="font-semibold text-red-600">
                            ₹{Number(pickup.damageAmount || 0).toLocaleString("en-IN")}
                          </span>
                        </p>

                        <p>
                          <strong>Inspected By:</strong>{" "}
                          {pickup.inspectedBy?.name || "N/A"}
                        </p>

                        <p>
                          <strong>Inspected At:</strong>{" "}
                          {pickup.inspectedAt
                            ? new Date(pickup.inspectedAt).toLocaleString("en-IN")
                            : "N/A"}
                        </p>
                      </div>
                    )}
                  </div>

                  {pickup.status === "requested" && (
                    <div className="mt-5">
                      <label className="block text-sm text-gray-600 mb-2">
                        Schedule Pickup Date
                      </label>

                      <input
                        type="date"
                        min={new Date(Date.now() + 86400000)
                          .toISOString()
                          .split("T")[0]}
                        value={scheduledDates[pickup._id] || ""}
                        onChange={(e) =>
                          setScheduledDates((current) => ({
                            ...current,
                            [pickup._id]: e.target.value
                          }))
                        }
                        className="border rounded-lg px-3 py-2 w-full"
                      />
                    </div>
                  )}

                  {pickup.status === "picked_up" && (
                    <div className="mt-5 border-t pt-5">
                      <h3 className="font-semibold text-gray-800 mb-3">
                        Product Return Inspection
                      </h3>

                      <label className="block text-sm text-gray-600 mb-2">
                        Returned Product Condition
                      </label>

                      <select
                        value={inspectionData[pickup._id]?.condition || ""}
                        onChange={(e) =>
                          setInspectionData((current) => ({
                            ...current,
                            [pickup._id]: {
                              ...current[pickup._id],
                              condition: e.target.value
                            }
                          }))
                        }
                        className="border rounded-lg px-3 py-2 w-full"
                      >
                        <option value="">Select condition</option>
                        <option value="good">Good - No Damage</option>
                        <option value="damaged">Damaged</option>
                        <option value="missing_parts">Missing Parts</option>
                      </select>

                      {inspectionData[pickup._id]?.condition === "damaged" && (
                        <textarea
                          placeholder="Describe the product damage..."
                          maxLength={1000}
                          value={inspectionData[pickup._id]?.damageDescription || ""}
                          onChange={(e) =>
                            setInspectionData((current) => ({
                              ...current,
                              [pickup._id]: {
                                ...current[pickup._id],
                                damageDescription: e.target.value
                              }
                            }))
                          }
                          className="border rounded-lg px-3 py-2 w-full mt-3"
                          rows={3}
                        />
                      )}
                                            {["damaged", "missing_parts"].includes(
                        inspectionData[pickup._id]?.condition
                      ) && (
                        <div className="mt-3">
                          <label className="block text-sm text-gray-600 mb-2">
                            Damage Deduction Amount (₹)
                          </label>

                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder="Enter damage amount"
                            value={
                              inspectionData[pickup._id]?.damageAmount ?? ""
                            }
                            onChange={(e) =>
                              setInspectionData((current) => ({
                                ...current,
                                [pickup._id]: {
                                  ...current[pickup._id],
                                  damageAmount: e.target.value
                                }
                              }))
                            }
                            className="border rounded-lg px-3 py-2 w-full"
                          />
                        </div>
                      )}

                      {inspectionData[pickup._id]?.condition === "missing_parts" && (
                        <textarea
                          placeholder="Describe the missing parts..."
                          maxLength={1000}
                          value={inspectionData[pickup._id]?.missingPartsDescription || ""}
                          onChange={(e) =>
                            setInspectionData((current) => ({
                              ...current,
                              [pickup._id]: {
                                ...current[pickup._id],
                                missingPartsDescription: e.target.value
                              }
                            }))
                          }
                          className="border rounded-lg px-3 py-2 w-full mt-3"
                          rows={3}
                        />
                      )}

                      <textarea
                        placeholder="Additional inspection notes (optional)..."
                        maxLength={1000}
                        value={inspectionData[pickup._id]?.inspectionNotes || ""}
                        onChange={(e) =>
                          setInspectionData((current) => ({
                            ...current,
                            [pickup._id]: {
                              ...current[pickup._id],
                              inspectionNotes: e.target.value
                            }
                          }))
                        }
                        className="border rounded-lg px-3 py-2 w-full mt-3"
                        rows={2}
                      />

                      <button
                        onClick={() =>
                          handleStatusUpdate(
                            pickup._id,
                            "received",
                            inspectionData[pickup._id] || {}
                          )
                        }
                        disabled={updatingId === pickup._id}
                        className="mt-4 w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 disabled:opacity-50"
                      >
                        {updatingId === pickup._id
                          ? "Updating..."
                          : "Complete Inspection & Receive"}
                      </button>
                    </div>
                  )}

                  {nextStatus && pickup.status !== "picked_up" && (
                    <button
                      onClick={() =>
                        handleStatusUpdate(pickup._id, nextStatus)
                      }
                      disabled={updatingId === pickup._id}
                      className="mt-5 w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
                    >
                      {updatingId === pickup._id
                        ? "Updating..."
                        : nextStatus === "scheduled"
                        ? "Schedule Pickup"
                        : "Mark as Picked Up"}
                    </button>
                  )}

                  {!nextStatus && (
                    <p className="mt-5 text-green-600 font-medium text-sm">
                      Pickup Completed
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

export default AdminPickups;
