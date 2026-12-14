
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  fetchMyRentals,
  requestPickup,
  fetchMyPickups,
  createMaintenanceRequest,
  extendRental
} from "../services/api";

function MyRentals() {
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
  const [requestingRentalId, setRequestingRentalId] = useState("");
  const [maintenanceRentalId, setMaintenanceRentalId] = useState("");
  const [maintenanceIssueType, setMaintenanceIssueType] = useState("malfunction");
  const [maintenanceDescription, setMaintenanceDescription] = useState("");
  const [maintenanceSubmitting, setMaintenanceSubmitting] = useState(false);
  const [maintenanceError, setMaintenanceError] = useState("");
  const [maintenanceSuccessRentalId, setMaintenanceSuccessRentalId] = useState("");

  const [extensionRentalId, setExtensionRentalId] = useState("");
  const [extensionMonths, setExtensionMonths] = useState({});
  const [extensionSubmitting, setExtensionSubmitting] = useState(false);
  const [extensionError, setExtensionError] = useState("");
  const [extensionSuccessRentalId, setExtensionSuccessRentalId] = useState("");

  useEffect(() => {
    const loadRentals = async () => {
      setLoading(true);
      setError("");

      try {
        const data = await fetchMyRentals({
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

        const data = await fetchMyPickups({ limit: 100 });
        setPickups(data.pickups || []);
      } catch (err) {
        setPickupError(err.message);
      } finally {
        setPickupLoading(false);
      }
    };

    loadPickups();
  }, []);

    const handlePickupRequest = async (rentalId) => {
    try {
      setRequestingRentalId(rentalId);
      setPickupError("");

      await requestPickup(rentalId);

      const data = await fetchMyPickups({ limit: 100 });
      setPickups(data.pickups || []);

    } catch (err) {
      setPickupError(err.message);
    } finally {
      setRequestingRentalId("");
    }
  };

  const handleMaintenanceRequest = async (e, rentalId) => {
  e.preventDefault();

  try {
    setMaintenanceSubmitting(true);
    setMaintenanceError("");
    setMaintenanceSuccessRentalId("");

    await createMaintenanceRequest(rentalId, {
      issueType: maintenanceIssueType,
      description: maintenanceDescription.trim()
    });

    setMaintenanceSuccessRentalId(rentalId);
    setMaintenanceRentalId("");
    setMaintenanceDescription("");
    setMaintenanceIssueType("malfunction");

  } catch (err) {
    setMaintenanceError(err.message);
  } finally {
    setMaintenanceSubmitting(false);
  }
};
  const handleRentalExtension = async (e, rentalId) => {
  e.preventDefault();

  const additionalMonths = Number(extensionMonths[rentalId]);

  try {
    setExtensionSubmitting(true);
    setExtensionError("");
    setExtensionSuccessRentalId("");

    await extendRental(rentalId, additionalMonths);

    setExtensionSuccessRentalId(rentalId);
    setExtensionRentalId("");

    const data = await fetchMyRentals({
      status,
      search: search.trim(),
      page,
      limit: 10
    });

    setRentals(data.rentals || []);
    setTotalPages(data.totalPages || 1);

  } catch (err) {
    setExtensionError(err.message);
  } finally {
    setExtensionSubmitting(false);
  }
};
    const getPickupForRental = (rentalId) => {
    return pickups.find(
      (pickup) =>
        String(pickup.rental?._id || pickup.rental) === String(rentalId)
    );
  };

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

  const getStatusStyle = (rentalStatus) => {
    return rentalStatus === "active"
      ? "bg-green-100 text-green-700"
      : "bg-gray-100 text-gray-700";
  };

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="max-w-6xl mx-auto">

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            My Rentals
          </h1>
          <p className="text-gray-600 mt-2">
            View your active rentals and completed rental history.
          </p>
        </div>
        <div className="mb-6">
          <Link
            to="/my-maintenance"
            className="inline-block bg-orange-500 text-white px-5 py-2.5 rounded-lg hover:bg-orange-600"
          >
            View Maintenance Requests →
          </Link>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-5 mb-6">
          <div className="flex flex-col md:flex-row gap-4">

            <input
              type="text"
              placeholder="Search by product name..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              maxLength={100}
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

        {pickupLoading && (
          <p className="text-sm text-gray-500 mb-4">
            Loading pickup history...
          </p>
        )}

        {pickupError && (
          <div className="bg-red-50 text-red-700 p-3 rounded-lg mb-4">
            {pickupError}
          </div>
        )}

        {loading ? (
          <div className="text-center py-16 text-gray-600">
            Loading your rentals...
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
              Your active and completed rentals will appear here.
            </p>
            <Link
              to="/products"
              className="inline-block mt-5 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700"
            >
              Browse Products
            </Link>
          </div>
        ) : (
          <div className="space-y-5">

            {rentals.map((rental) => {
              const pickup = getPickupForRental(rental._id);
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
                            {rental.product?.category || "Rental"}{" "}
                            {rental.product?.subCategory
                              ? `• ${rental.product.subCategory}`
                              : ""}
                          </p>
                        </div>

                        <span
                          className={`px-3 py-1 rounded-full text-sm font-medium capitalize h-fit ${getStatusStyle(rental.status)}`}
                        >
                          {rental.status}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-5">

                        <div>
                          <p className="text-xs text-gray-500">
                            Monthly Rent
                          </p>
                          <p className="font-semibold text-gray-900">
                            {formatCurrency(rental.monthlyRent)}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-500">
                            Quantity
                          </p>
                          <p className="font-semibold text-gray-900">
                            {rental.quantity}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-500">
                            Rental Period
                          </p>
                          <p className="font-semibold text-gray-900">
                            {rental.tenureMonths} Months
                          </p>
                        </div>

                        <div>
                          <p className="text-xs text-gray-500">
                            Security Deposit
                          </p>
                          <p className="font-semibold text-gray-900">
                            {formatCurrency(rental.securityDeposit)}
                          </p>
                        </div>

                      </div>

                      <div className="flex flex-wrap gap-x-8 gap-y-2 mt-5 text-sm text-gray-600">
                        <p>
                          Start: {formatDate(rental.startDate)}
                        </p>
                        <p>
                          End: {formatDate(rental.endDate)}
                        </p>
                        {rental.completedAt && (
                          <p>
                            Completed: {formatDate(rental.completedAt)}
                          </p>
                        )}
                      </div>

                      
                      <div className="mt-5 flex flex-wrap items-center gap-4">
                        <Link
                          to={`/rentals/${rental._id}`}
                          className="text-blue-600 font-medium hover:underline"
                        >
                          View Rental Details →
                        </Link>

                        {rental.status === "active" && !pickup && (
                          <button
                            onClick={() => handlePickupRequest(rental._id)}
                            disabled={requestingRentalId === rental._id}
                            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
                          >
                            {requestingRentalId === rental._id
                              ? "Requesting..."
                              : "Request Pickup"}
                          </button>
                        )}
                        {rental.status === "active" && (
                          <button
                            onClick={() => {
                              setMaintenanceRentalId(
                                maintenanceRentalId === rental._id ? "" : rental._id
                              );
                              setMaintenanceError("");
                              setMaintenanceSuccessRentalId("");
                            }}
                            className="bg-orange-500 text-white px-4 py-2 rounded-lg hover:bg-orange-600"
                          >
                            Request Maintenance
                          </button>
                        )}
                        {rental.status === "active" && !pickup && (
                        <button
                          onClick={() => {
                            setExtensionRentalId(
                              extensionRentalId === rental._id ? "" : rental._id
                            );
                            setExtensionError("");
                            setExtensionSuccessRentalId("");
                          }}
                          className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
                        >
                          Extend Rental
                        </button>
                      )}

                        {pickup && (
                          <span className="text-sm font-medium text-gray-700">
                            Pickup Status:{" "}
                            <span className="capitalize">
                              {pickup.status?.replaceAll("_", " ")}
                            </span>
                          </span>
                        )}
                      </div>
                      {maintenanceRentalId === rental._id && (
  <form
    onSubmit={(e) => handleMaintenanceRequest(e, rental._id)}
    className="mt-5 border border-gray-200 rounded-lg p-4 bg-gray-50"
  >
    <h3 className="text-lg font-semibold text-gray-900 mb-4">
      Request Maintenance
    </h3>

    <div className="mb-4">
      <label className="block text-sm font-medium text-gray-700 mb-2">
        Issue Type
      </label>

      <select
        value={maintenanceIssueType}
        onChange={(e) => setMaintenanceIssueType(e.target.value)}
        className="w-full border border-gray-300 rounded-lg px-3 py-2 bg-white"
        required
      >
        <option value="malfunction">Malfunction</option>
        <option value="damage">Damage</option>
        <option value="repair">Repair</option>
        <option value="other">Other</option>
      </select>
    </div>

    <div className="mb-4">
      <label className="block text-sm font-medium text-gray-700 mb-2">
        Describe the Issue
      </label>

      <textarea
        value={maintenanceDescription}
        onChange={(e) => setMaintenanceDescription(e.target.value)}
        placeholder="Describe the problem with your rented product..."
        minLength={10}
        maxLength={1000}
        rows={4}
        required
        className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-orange-500"
      />
      <p className="text-xs text-gray-500 mt-1">
        Minimum 10 and maximum 1000 characters.
      </p>
    </div>

    {maintenanceError && (
      <p className="text-sm text-red-600 mb-3">
        {maintenanceError}
      </p>
    )}

    <div className="flex gap-3">
      <button
        type="submit"
        disabled={
          maintenanceSubmitting ||
          maintenanceDescription.trim().length < 10
        }
        className="bg-orange-500 text-white px-5 py-2 rounded-lg hover:bg-orange-600 disabled:opacity-50"
      >
        {maintenanceSubmitting ? "Submitting..." : "Submit Request"}
      </button>

      <button
        type="button"
        onClick={() => {
          setMaintenanceRentalId("");
          setMaintenanceError("");
        }}
        className="border border-gray-300 px-5 py-2 rounded-lg hover:bg-gray-100"
      >
        Cancel
      </button>
    </div>
  </form>
)}

{maintenanceSuccessRentalId === rental._id && (
  <p className="mt-3 text-sm text-green-700 font-medium">
    Maintenance request submitted successfully!
  </p>
)}
{extensionRentalId === rental._id && (
  <form
    onSubmit={(e) => handleRentalExtension(e, rental._id)}
    className="mt-5 border border-gray-200 rounded-lg p-4 bg-gray-50"
  >
    <h3 className="text-lg font-semibold text-gray-900 mb-4">
      Extend Rental Period
    </h3>

    <label className="block text-sm font-medium text-gray-700 mb-2">
      Additional Months
    </label>

    <select
      value={extensionMonths[rental._id] || ""}
      onChange={(e) =>
        setExtensionMonths((current) => ({
          ...current,
          [rental._id]: e.target.value
        }))
      }
      required
      className="w-full border border-gray-300 rounded-lg px-3 py-2 bg-white mb-3"
    >
      <option value="">Select extension period</option>
      {(rental.product?.tenureOptions || []).map((months) => (
        <option key={months} value={months}>
          {months} Months
        </option>
      ))}
    </select>

    {extensionMonths[rental._id] && (
      <p className="text-sm text-gray-700 mb-4">
        Additional Rent:{" "}
        <strong>
          {formatCurrency(
            Number(rental.monthlyRent || 0) *
            Number(rental.quantity || 0) *
            Number(extensionMonths[rental._id])
          )}
        </strong>
      </p>
    )}

    <p className="text-xs text-gray-500 mb-4">
      Additional payment will remain pending until payment is completed.
    </p>

    {extensionError && (
      <p className="text-sm text-red-600 mb-3">
        {extensionError}
      </p>
    )}

    <div className="flex gap-3">
      <button
        type="submit"
        disabled={extensionSubmitting || !extensionMonths[rental._id]}
        className="bg-green-600 text-white px-5 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50"
      >
        {extensionSubmitting ? "Extending..." : "Confirm Extension"}
      </button>

      <button
        type="button"
        onClick={() => {
          setExtensionRentalId("");
          setExtensionError("");
        }}
        className="border border-gray-300 px-5 py-2 rounded-lg hover:bg-gray-100"
      >
        Cancel
      </button>
    </div>
  </form>
)}
{extensionSuccessRentalId === rental._id && (
  <p className="mt-3 text-sm text-green-700 font-medium">
    Rental extended successfully! Additional payment is pending.
  </p>
)}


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

export default MyRentals;
