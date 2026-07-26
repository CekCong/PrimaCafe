import { useCallback, useEffect, useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import {
  getCustomerByPhone,
  deductCustomerPoints,
  topUpCustomerCash,
  updateStaffCustomer,
  type StaffCustomer,
} from "../api/staffCustomerService";
import "./StaffCustomers.css";

const getErrorMessage = (error: unknown, fallback: string) => {
  if (isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || fallback;
  }

  return fallback;
};

type StaffCustomersProps = {
  initialPhone?: string | number | null;
};

function StaffCustomers({ initialPhone }: StaffCustomersProps) {
  const [lookupPhone, setLookupPhone] = useState(() =>
    initialPhone === null || initialPhone === undefined
      ? ""
      : String(initialPhone),
  );
  const [customer, setCustomer] = useState<StaffCustomer | null>(null);
  const [form, setForm] = useState({
    phone: "",
    name: "",
    membership_tier: "",
  });
  const [pointsToDeduct, setPointsToDeduct] = useState("");
  const [cashTopUp, setCashTopUp] = useState("");
  const [isSearching, setIsSearching] = useState(
    initialPhone !== null && initialPhone !== undefined,
  );
  const [isSaving, setIsSaving] = useState(false);
  const [isDeducting, setIsDeducting] = useState(false);
  const [isToppingUp, setIsToppingUp] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadCustomerIntoForm = useCallback((foundCustomer: StaffCustomer) => {
    setCustomer(foundCustomer);
    setForm({
      phone: String(foundCustomer.phone),
      name: foundCustomer.name,
      membership_tier: foundCustomer.membership_tier,
    });
    setPointsToDeduct("");
    setCashTopUp("");
  }, []);

  useEffect(() => {
    if (initialPhone === null || initialPhone === undefined) {
      return;
    }

    const phone = String(initialPhone);
    let isCurrent = true;

    getCustomerByPhone(phone)
      .then((foundCustomer) => {
        if (isCurrent) {
          loadCustomerIntoForm(foundCustomer);
        }
      })
      .catch((lookupError) => {
        if (isCurrent) {
          setError(
            getErrorMessage(lookupError, "Customer account could not be loaded."),
          );
        }
      })
      .finally(() => {
        if (isCurrent) {
          setIsSearching(false);
        }
      });

    return () => {
      isCurrent = false;
    };
  }, [initialPhone, loadCustomerIntoForm]);

  const handleSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setCustomer(null);

    if (!/^[89]\d{7}$/.test(lookupPhone.trim())) {
      setError("Enter an 8-digit phone number starting with 8 or 9.");
      return;
    }

    setIsSearching(true);

    try {
      loadCustomerIntoForm(await getCustomerByPhone(lookupPhone.trim()));
    } catch (searchError) {
      setError(getErrorMessage(searchError, "Customer could not be found."));
    } finally {
      setIsSearching(false);
    }
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!customer) {
      return;
    }

    setError("");
    setSuccess("");
    setIsSaving(true);

    try {
      const updatedCustomer = await updateStaffCustomer(customer.id, {
        phone: form.phone.trim(),
        name: form.name.trim(),
        membership_tier: form.membership_tier.trim(),
      });
      loadCustomerIntoForm(updatedCustomer);
      setLookupPhone(String(updatedCustomer.phone));
      setSuccess("Customer account updated successfully.");
    } catch (saveError) {
      setError(getErrorMessage(saveError, "Customer could not be updated."));
    } finally {
      setIsSaving(false);
    }
  };

  const handlePointsDeduction = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!customer) {
      return;
    }

    const amount = Number(pointsToDeduct);

    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Enter a points amount above zero.");
      return;
    }

    setError("");
    setSuccess("");
    setIsDeducting(true);

    try {
      const updatedCustomer = await deductCustomerPoints(customer.id, amount);
      setCustomer(updatedCustomer);
      setPointsToDeduct("");
      setSuccess(
        `${amount.toFixed(2)} points deducted. ${Number(updatedCustomer.points).toFixed(2)} points remain.`,
      );
    } catch (deductionError) {
      setError(
        getErrorMessage(deductionError, "Points could not be deducted."),
      );
    } finally {
      setIsDeducting(false);
    }
  };

  const handleCashTopUp = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!customer) {
      return;
    }

    const amount = Number(cashTopUp);

    if (!Number.isFinite(amount) || amount < 0.01 || amount > 10000) {
      setError("Enter a cash amount from $0.01 to $10,000.00.");
      return;
    }

    setError("");
    setSuccess("");
    setIsToppingUp(true);

    try {
      const updatedCustomer = await topUpCustomerCash(customer.id, amount);
      loadCustomerIntoForm(updatedCustomer);
      setCashTopUp("");
      setSuccess(
        `$${amount.toFixed(2)} cash credit added. New balance: $${Number(updatedCustomer.balance).toFixed(2)}.`,
      );
    } catch (topUpError) {
      setError(getErrorMessage(topUpError, "Cash credit could not be added."));
    } finally {
      setIsToppingUp(false);
    }
  };

  return (
    <section className="staff-customers-view">
      <div className="staff-customer-heading">
        <div>
          <p className="staff-section-eyebrow">Customer accounts</p>
          <h2>Find a customer</h2>
          <span>Search by the phone number registered to their account.</span>
        </div>

        <form className="customer-search-form" onSubmit={handleSearch}>
          <label htmlFor="customer-phone-search">Phone number</label>
          <div>
            <input
              id="customer-phone-search"
              inputMode="numeric"
              maxLength={8}
              required
              value={lookupPhone}
              onChange={(event) => setLookupPhone(event.target.value)}
              placeholder="e.g. 91234567"
            />
            <button disabled={isSearching}>
              {isSearching ? "Searching..." : "Search"}
            </button>
          </div>
        </form>
      </div>

      {error && <div className="staff-customer-error">{error}</div>}
      {success && <div className="staff-customer-success">{success}</div>}

      {!customer && !error && (
        <div className="customer-search-empty">
          Enter a customer phone number to view points, membership tier, and
          account details.
        </div>
      )}

      {customer && (
        <div className="customer-account-layout">
          <aside className="customer-account-summary">
            <div className="customer-avatar" aria-hidden="true">
              {customer.name.charAt(0).toUpperCase()}
            </div>
            <h3>{customer.name}</h3>
            <p>{customer.phone}</p>
            <span className="customer-tier-badge">
              {customer.membership_tier}
            </span>

            <div className="customer-account-stats">
              <div>
                <span>Points</span>
                <strong>{Number(customer.points).toLocaleString()}</strong>
              </div>
              <div>
                <span>Credit</span>
                <strong>${Number(customer.balance).toFixed(2)}</strong>
              </div>
            </div>

            <small>
              Member since {new Date(customer.created_at).toLocaleDateString()}
            </small>
          </aside>

          <form className="customer-edit-form" onSubmit={handleSave}>
            <div className="customer-edit-heading">
              <div>
                <p className="staff-section-eyebrow">Account details</p>
                <h3>Edit customer</h3>
              </div>
              <span>Customer #{customer.id}</span>
            </div>

            <div className="customer-form-grid">
              <label>
                Name
                <input
                  value={form.name}
                  maxLength={30}
                  required
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                />
              </label>

              <label>
                Phone number
                <input
                  inputMode="numeric"
                  maxLength={8}
                  required
                  value={form.phone}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      phone: event.target.value,
                    }))
                  }
                />
              </label>

              <label className="tier-field">
                Membership tier
                <select
                  required
                  value={form.membership_tier}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      membership_tier: event.target.value,
                    }))
                  }
                >
                  <option value="Bronze">Bronze</option>
                  <option value="Silver">Silver</option>
                  <option value="Gold">Gold</option>
                  <option value="Platinum">Platinum</option>
                </select>
              </label>
            </div>

            <button className="save-customer-button" disabled={isSaving}>
              {isSaving ? "Saving..." : "Save changes"}
            </button>
          </form>

          <form className="points-deduction-form" onSubmit={handlePointsDeduction}>
            <div>
              <p className="staff-section-eyebrow">Points adjustment</p>
              <h3>Deduct points</h3>
              <span>Available: {Number(customer.points).toFixed(2)} points</span>
            </div>
            <label>
              Points to deduct
              <input
                type="number"
                min="0.01"
                max={Number(customer.points)}
                step="0.01"
                required
                value={pointsToDeduct}
                onChange={(event) => setPointsToDeduct(event.target.value)}
                placeholder="0.00"
              />
            </label>
            <button disabled={isDeducting || Number(customer.points) <= 0}>
              {isDeducting ? "Deducting..." : "Deduct points"}
            </button>
          </form>

          <form className="cash-top-up-form" onSubmit={handleCashTopUp}>
            <div>
              <p className="staff-section-eyebrow">Cash credit</p>
              <h3>Top up balance</h3>
              <span>
                Current balance: ${Number(customer.balance).toFixed(2)}
              </span>
            </div>
            <label>
              Cash received
              <input
                type="number"
                min="0.01"
                max="10000"
                step="0.01"
                required
                value={cashTopUp}
                onChange={(event) => setCashTopUp(event.target.value)}
                placeholder="0.00"
              />
            </label>
            <button disabled={isToppingUp}>
              {isToppingUp ? "Adding credit..." : "Add cash credit"}
            </button>
          </form>
        </div>
      )}
    </section>
  );
}

export default StaffCustomers;
