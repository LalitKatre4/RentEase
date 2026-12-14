
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  fetchVendorRentals,
  fetchVendorPickups,
  updatePickupStatus
} from "../services/api";

function VendorRentals() {
  const navigate = useNavigate();

const handleLogout = () => {
  localStorage.removeItem("rentease_token");
  localStorage.removeItem("rentease_user");
  navigate("/");
};
  const [rentals, setRentals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [pickups, setPickups] = useState([]);
  const [pickupLoading, setPickupLoading] = useState(false);
  const [pickupError, setPickupError] = useState("");
  const [updatingPickupId, setUpdatingPickupId] = useState("");
  const [scheduledDates, setScheduledDates] = useState({});
  const [inspectionData, setInspectionData] = useState({});

  useEffect(() => {
    const loadRentals = async () => {
      setLoading(true);
      setError("");

      try {
        const data = await fetchVendorRentals({
          status,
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

    loadRentals();
  }, [status, search, page]);

  useEffect(() => {
  const loadPickups = async () => {
    try {
      setPickupLoading(true);
      setPickupError("");

      const data = await fetchVendorPickups({ limit: 100 });
      setPickups(data.pickups || []);
    } catch (err) {
      setPickupError(err.message);
    } finally {
      setPickupLoading(false);
    }
  };

  loadPickups();
}, []);


    const handlePickupUpdate = async (
  pickupId,
  status,
  inspection = {}
) => {
  try {
    setUpdatingPickupId(pickupId);
    setPickupError("");

    const updates = { status };

    if (status === "scheduled") {
      const scheduledDate = scheduledDates[pickupId];

      if (!scheduledDate) {
        setPickupError("Please select a pickup date.");
        return;
      }

      const selectedDate = new Date(`${scheduledDate}T00:00:00`);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (selectedDate <= today) {
        setPickupError("Pickup date must be at least tomorrow.");
        return;
      }

      updates.scheduledDate = new Date(
        `${scheduledDate}T12:00:00`
      ).toISOString();
    }

    if (status === "received") {
      const condition = inspection.condition;

      if (!["good", "damaged", "missing_parts"].includes(condition)) {
        setPickupError("Please select the returned product condition.");
        return;
      }

      const damageDescription =
        inspection.damageDescription?.trim() || "";

      const missingPartsDescription =
        inspection.missingPartsDescription?.trim() || "";

      const inspectionNotes =
        inspection.inspectionNotes?.trim() || "";

      if (condition === "damaged" && !damageDescription) {
        setPickupError("Please describe the product damage.");
        return;
      }

      if (
        condition === "missing_parts" &&
        !missingPartsDescription
      ) {
        setPickupError("Please describe the missing parts.");
        return;
      }

      const damageAmount =
        condition === "good" ? 0 : Number(inspection.damageAmount);

      if (
        condition !== "good" &&
        (inspection.damageAmount === undefined ||
          inspection.damageAmount === "" ||
          !Number.isFinite(damageAmount) ||
          damageAmount < 0)
      ) {
        setPickupError("Please enter a valid damage amount.");
        return;
      }

      updates.condition = condition;
      updates.damageDescription = damageDescription;
      updates.missingPartsDescription = missingPartsDescription;
      updates.inspectionNotes = inspectionNotes;
      updates.damageAmount = damageAmount;
    }

    await updatePickupStatus(pickupId, updates);

    const data = await fetchVendorPickups({ limit: 100 });
    setPickups(data.pickups || []);

    if (status === "received") {
      setInspectionData((current) => {
        const updated = { ...current };
        delete updated[pickupId];
        return updated;
      });
    }
  } catch (err) {
    setPickupError(err.message);
  } finally {
    setUpdatingPickupId("");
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

  const getNextPickupStatus = (pickupStatus) => {
  if (pickupStatus === "requested") return "scheduled";
  if (pickupStatus === "scheduled") return "picked_up";
  if (pickupStatus === "picked_up") return "received";

  return null;
};

  const formatCurrency = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN")}`;

  const pickupActions = (pickup) => {
  const nextStatus = getNextPickupStatus(pickup.status);

  return (
    <div className="mt-4 space-y-3">
      {pickup.status === "requested" && (
        <div>
          <label className="block text-sm text-gray-600 mb-1">
            Schedule Pickup Date
          </label>

          <input
            type="date"
            min={new Date().toISOString().split("T")[0]}
            value={scheduledDates[pickup._id] || ""}
            onChange={(e) =>
              setScheduledDates((current) => ({
                ...current,
                [pickup._id]: e.target.value
              }))
            }
            className="border border-gray-300 rounded-lg px-3 py-2"
          />
        </div>
      )}

      {pickup.status === "picked_up" && (
  <div className="border-t pt-4">
    <h4 className="font-semibold text-gray-800 mb-3">
      Product Return Inspection
    </h4>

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
          value={inspectionData[pickup._id]?.damageAmount ?? ""}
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
        handlePickupUpdate(
          pickup._id,
          "received",
          inspectionData[pickup._id] || {}
        )
      }
      disabled={updatingPickupId === pickup._id}
      className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50 w-full"
    >
      {updatingPickupId === pickup._id
        ? "Updating..."
        : "Complete Inspection & Receive"}
    </button>
  </div>
)}

{nextStatus && pickup.status !== "picked_up" && (
  <button
    onClick={() => handlePickupUpdate(pickup._id, nextStatus)}
    disabled={updatingPickupId === pickup._id}
    className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
  >
    {updatingPickupId === pickup._id
      ? "Updating..."
      : pickup.status === "requested"
        ? "Schedule Pickup"
        : "Mark as Picked Up"}
  </button>
)}
    </div>
  );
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
        Rental Management
      </h1>
      <p className="mt-1 text-sm text-gray-500">
        Track active and completed rentals for your products.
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
        {pickupLoading && (
        <p className="text-gray-500 mb-4">Loading pickup requests...</p>
      )}

      {pickupError && (
        <div className="bg-red-50 text-red-700 p-3 rounded-lg mb-4">
          {pickupError}
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm p-5 mb-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">
          Pickup Management
        </h2>

        {pickups.length === 0 ? (
          <p className="text-gray-500">No pickup requests found.</p>
        ) : (
          <div className="space-y-4">
            {pickups.map((pickup) => (
              <div key={pickup._id} className="border rounded-lg p-4">
                <div className="flex flex-wrap justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-gray-900">
                      {pickup.productName || pickup.product?.name || "Product"}
                    </h3>

                    <p className="text-sm text-gray-600 mt-1">
                      Customer: {pickup.customer?.name || "—"}
                    </p>

                    <p className="text-sm text-gray-600">
                      Phone: {pickup.customer?.phone || "—"}
                    </p>

                    <p className="text-sm text-gray-600">
                      Quantity: {pickup.quantity}
                    </p>
                  </div>

                  <span className="text-sm font-medium capitalize">
                    {pickup.status?.replaceAll("_", " ")}
                  </span>
                </div>

                {pickup.scheduledDate && (
                  <p className="text-sm text-gray-600 mt-2">
                    Scheduled: {formatDate(pickup.scheduledDate)}
                  </p>
                
                )}
                {pickup.status === "received" && (
                  <div className="mt-4 border-t pt-4 space-y-2 text-sm text-gray-600">
                    <h4 className="font-semibold text-gray-800">
                      Return Inspection Details
                    </h4>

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

                    {Number(pickup.damageAmount) > 0 && (
                      <p>
                        <strong>Damage Deduction:</strong>{" "}
                        ₹{Number(pickup.damageAmount).toLocaleString("en-IN")}
                      </p>
                    )}

                    <p>
                      <strong>Inspected At:</strong>{" "}
                      {pickup.inspectedAt
                        ? new Date(pickup.inspectedAt).toLocaleString("en-IN")
                        : "N/A"}
                    </p>
                  </div>
                )}

                {pickupActions(pickup)}
              </div>
            ))}
          </div>
        )}
      </div>

        <div className="bg-white rounded-xl shadow-sm p-5 mb-6">
          <div className="flex flex-col md:flex-row gap-4">

            <input
              type="text"
              placeholder="Search by product name..."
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

          </div>
        </div>

        {loading ? (
          <div className="text-center py-16 text-gray-600">
            Loading rentals...
          </div>
        ) : error ? (
          <div className="bg-red-50 text-red-700 p-4 rounded-lg">
            {error}
          </div>
        ) : rentals.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm text-center py-16 px-4">
            <h2 className="text-xl font-semibold text-gray-800">
              No rentals found
            </h2>
            <p className="text-gray-500 mt-2">
              Your product rentals will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-5">

            {rentals.map((rental) => {
              const productName =
                rental.product?.name || rental.productName || "Product";

              const imageValue = rental.product?.images?.[0];
              const imageUrl =
                typeof imageValue === "string"
                  ? imageValue
                  : imageValue?.url;

              return (
                <div
                  key={rental._id}
                  className="bg-white rounded-xl shadow-sm p-5"
                >
                  <div className="flex flex-col md:flex-row gap-5">

                    <div className="w-full md:w-36 h-36 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                      {imageUrl ? (
                        <img
                          src={imageUrl}
                          alt={productName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-400">
                          No Image
                        </div>
                      )}
                    </div>

                    <div className="flex-1">

                      <div className="flex flex-wrap justify-between gap-3">
                        <div>
                          <h2 className="text-xl font-semibold text-gray-900">
                            {productName}
                          </h2>

                          <p className="text-sm text-gray-500 mt-1">
                            Customer: {rental.customer?.name || "—"}
                          </p>

                          <p className="text-sm text-gray-500">
                            Phone: {rental.customer?.phone || "—"}
                          </p>
                        </div>

                        <span
                          className={`px-3 py-1 rounded-full text-sm font-medium capitalize h-fit ${
                            rental.status === "active"
                              ? "bg-green-100 text-green-700"
                              : "bg-gray-100 text-gray-700"
                          }`}
                        >
                          {rental.status}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-5">

                        <div>
                          <p className="text-xs text-gray-500">Monthly Rent</p>
                          <p className="font-semibold">
                            {formatCurrency(rental.monthlyRent)}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-500">Quantity</p>
                          <p className="font-semibold">{rental.quantity}</p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-500">Tenure</p>
                          <p className="font-semibold">
                            {rental.tenureMonths} Months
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
                        <p>Start: {formatDate(rental.startDate)}</p>
                        <p>End: {formatDate(rental.endDate)}</p>
                      </div>

                      <div className="mt-5">
                        <Link
                          to={`/rentals/${rental._id}`}
                          className="text-blue-600 font-medium hover:underline"
                        >
                          View Rental Details →
                        </Link>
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
  );
}

export default VendorRentals;
