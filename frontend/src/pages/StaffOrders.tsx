import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import {
  getStaffOrders,
  payForOrder,
  updateOrderStatus,
  type OrderScope,
  type StaffOrder,
  type StaffOrderStatus,
} from "../api/orderService";
import StaffCustomers from "./StaffCustomers";
import StaffProducts from "./StaffProducts";
import "./StaffOrders.css";

type StaffOrdersProps = {
  staff: {
    staff_id: string;
    role_name: string;
  };
  onLogout: () => void;
};

const getCashChangeCents = (
  order: StaffOrder,
  cashAmounts: Record<number, string>,
) => {
  const amountText = cashAmounts[order.order_id];

  if (amountText === undefined || amountText === "") {
    return null;
  }

  const amount = Number(amountText);

  if (!Number.isFinite(amount) || amount <= 0) {
    return null;
  }

  return (
    Math.round(amount * 100) - Math.round(Number(order.total) * 100)
  );
};

const orderHasPayment = (order: StaffOrder) =>
  order.payment_method !== null || order.status === "Paid";

const matchesStatusFilter = (
  order: StaffOrder,
  status: "All" | StaffOrderStatus,
) => {
  if (status === "All") {
    return true;
  }

  if (status === "Paid") {
    return orderHasPayment(order);
  }

  return order.status === status;
};

function StaffOrders({ staff, onLogout }: StaffOrdersProps) {
  const [activeView, setActiveView] = useState<
    "orders" | "customers" | "products"
  >("orders");
  const [selectedCustomerPhone, setSelectedCustomerPhone] = useState<
    string | number | null
  >(null);
  const [scope, setScope] = useState<OrderScope>("today");
  const [statusFilter, setStatusFilter] = useState<"All" | StaffOrderStatus>(
    "All",
  );
  const [orders, setOrders] = useState<StaffOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [updatingOrderId, setUpdatingOrderId] = useState<number | null>(null);
  const [updateError, setUpdateError] = useState("");
  const [updateSuccess, setUpdateSuccess] = useState("");
  const [cashReceivedByOrder, setCashReceivedByOrder] = useState<
    Record<number, string>
  >({});
  const [printOrderId, setPrintOrderId] = useState<number | null>(null);

  useEffect(() => {
    const fetchOrders = async () => {
      if (activeView !== "orders") {
        return;
      }

      setIsLoading(true);
      setError("");

      try {
        setOrders(await getStaffOrders(scope));
      } catch (fetchError) {
        console.error("Could not fetch staff orders", fetchError);
        setError("Orders could not be loaded. Please try again.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchOrders();
  }, [activeView, scope, refreshKey]);

  const totalRevenue = orders.reduce(
    (total, order) =>
      orderHasPayment(order) ? total + Number(order.total) : total,
    0,
  );
  const pendingOrders = orders.filter(
    (order) => order.status.toLowerCase() === "pending",
  ).length;
  const visibleOrders =
    statusFilter === "All"
      ? orders
      : orders.filter((order) => matchesStatusFilter(order, statusFilter));

  const handleStatusChange = async (
    orderId: number,
    status: Exclude<StaffOrderStatus, "Paid">,
  ) => {
    setUpdatingOrderId(orderId);
    setUpdateError("");
    setUpdateSuccess("");

    try {
      const result = await updateOrderStatus(orderId, status);
      setOrders((currentOrders) =>
        currentOrders.map((order) =>
          order.order_id === result.order.order_id
            ? { ...order, status: result.order.status }
            : order,
        ),
      );
      setUpdateSuccess(
        result.pointsAdded > 0
          ? `Order #${orderId} marked Paid. ${result.pointsAdded.toFixed(2)} points were added to the customer account.`
          : `Order #${orderId} marked ${status}.`,
      );
    } catch (statusError) {
      console.error("Could not update order status", statusError);
      setUpdateError(`Order #${orderId} could not be updated.`);
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handlePayment = async (
    order: StaffOrder,
    paymentMethod: "cash" | "credit",
  ) => {
    const cashReceived = Number(cashReceivedByOrder[order.order_id]);
    const totalCents = Math.round(Number(order.total) * 100);
    const cashReceivedCents = Math.round(cashReceived * 100);

    if (
      paymentMethod === "cash" &&
      (!Number.isFinite(cashReceived) ||
        cashReceived <= 0 ||
        cashReceivedCents < totalCents)
    ) {
      setUpdateSuccess("");
      setUpdateError(
        `Enter at least $${Number(order.total).toFixed(2)} cash for order #${order.order_id}.`,
      );
      return;
    }

    setUpdatingOrderId(order.order_id);
    setUpdateError("");
    setUpdateSuccess("");

    try {
      const result = await payForOrder(
        order.order_id,
        paymentMethod,
        paymentMethod === "cash" ? cashReceived : undefined,
      );

      setOrders((currentOrders) =>
        currentOrders.map((currentOrder) => ({
          ...currentOrder,
          ...(currentOrder.order_id === result.order.order_id
            ? {
                status: result.order.status,
                payment_method: result.order.payment_method,
                cash_received: result.order.cash_received,
                change: result.order.change,
              }
            : {}),
          ...(currentOrder.member_id === order.member_id
            ? { member_balance: result.remainingBalance }
            : {}),
        })),
      );

      setCashReceivedByOrder((currentAmounts) => {
        const nextAmounts = { ...currentAmounts };
        delete nextAmounts[order.order_id];
        return nextAmounts;
      });

      setUpdateSuccess(
        paymentMethod === "cash"
          ? `Order #${order.order_id} paid with cash. Change: $${Number(result.change).toFixed(2)}. ${result.pointsAdded.toFixed(2)} points added.`
          : `Order #${order.order_id} paid with account credit. Remaining credit: $${result.remainingBalance.toFixed(2)}. ${result.pointsAdded.toFixed(2)} points added.`,
      );
    } catch (paymentError) {
      console.error("Could not process order payment", paymentError);
      const message = isAxiosError<{ message?: string }>(paymentError)
        ? paymentError.response?.data?.message
        : null;
      setUpdateError(
        message || `Payment for order #${order.order_id} could not be processed.`,
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleViewCustomer = (phone: string | number) => {
    setSelectedCustomerPhone(phone);
    setActiveView("customers");
  };

  const handlePrintReceipt = (orderId: number) => {
    setPrintOrderId(orderId);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.addEventListener(
          "afterprint",
          () => setPrintOrderId(null),
          { once: true },
        );
        window.print();
      });
    });
  };

  return (
    <main className="staff-orders-page">
      <header className="staff-dashboard-header">
        <div className="staff-dashboard-brand">
          <span aria-hidden="true">☕</span>
          <div>
            <p>Prima Cafe Operations</p>
            <h1>Order Management System</h1>
          </div>
        </div>

        <nav className="staff-dashboard-nav" aria-label="Order Management System">
          <button
            className={activeView === "orders" ? "active" : ""}
            onClick={() => setActiveView("orders")}
          >
            Orders
          </button>
          <button
            className={activeView === "customers" ? "active" : ""}
            onClick={() => {
              setSelectedCustomerPhone(null);
              setActiveView("customers");
            }}
          >
            Customer accounts
          </button>
          <button
            className={activeView === "products" ? "active" : ""}
            onClick={() => setActiveView("products")}
          >
            Products
          </button>
        </nav>

        <div className="staff-dashboard-user">
          <div>
            <strong>{staff.staff_id}</strong>
            <span>{staff.role_name}</span>
          </div>
          <button onClick={onLogout}>Sign out</button>
        </div>
      </header>

      {activeView === "customers" ? (
        <section className="staff-dashboard-content">
          <StaffCustomers
            key={selectedCustomerPhone ?? "customer-search"}
            initialPhone={selectedCustomerPhone}
          />
        </section>
      ) : activeView === "products" ? (
        <section className="staff-dashboard-content">
          <StaffProducts />
        </section>
      ) : (
      <section className="staff-dashboard-content">
        <div className="staff-orders-toolbar">
          <div>
            <p className="staff-section-eyebrow">Order queue</p>
            <h2>{scope === "today" ? "Today's orders" : "All orders"}</h2>
          </div>

          <div className="staff-order-actions">
            <div className="order-scope-tabs" aria-label="Order date range">
              <button
                className={scope === "today" ? "active" : ""}
                onClick={() => setScope("today")}
              >
                Today
              </button>
              <button
                className={scope === "all" ? "active" : ""}
                onClick={() => setScope("all")}
              >
                All orders
              </button>
            </div>
            <button
              className="refresh-orders-button"
              onClick={() => setRefreshKey((key) => key + 1)}
              disabled={isLoading}
            >
              Refresh
            </button>
          </div>
        </div>

        <div className="staff-order-metrics">
          <article>
            <span>Orders</span>
            <strong>{orders.length}</strong>
          </article>
          <article>
            <span>Pending</span>
            <strong>{pendingOrders}</strong>
          </article>
          <article>
            <span>Revenue</span>
            <strong>${totalRevenue.toFixed(2)}</strong>
          </article>
        </div>

        <div className="order-status-filters" aria-label="Filter by order status">
          {(["All", "Pending", "Paid", "Served"] as const).map((status) => (
            <button
              key={status}
              className={statusFilter === status ? "active" : ""}
              onClick={() => setStatusFilter(status)}
            >
              {status}
              <span>
                {status === "All"
                  ? orders.length
                  : orders.filter((order) => matchesStatusFilter(order, status))
                      .length}
              </span>
            </button>
          ))}
        </div>

        {isLoading && <div className="staff-orders-message">Loading orders...</div>}
        {error && <div className="staff-orders-error">{error}</div>}
        {updateError && <div className="staff-update-error">{updateError}</div>}
        {updateSuccess && (
          <div className="staff-update-success">{updateSuccess}</div>
        )}
        {!isLoading && !error && visibleOrders.length === 0 && (
          <div className="staff-orders-message">
            {orders.length === 0
              ? scope === "today"
                ? "No orders have been placed today."
                : "There are no orders to display."
              : `There are no ${statusFilter.toLowerCase()} orders in this view.`}
          </div>
        )}

        {!isLoading && !error && visibleOrders.length > 0 && (
          <div className="staff-orders-list">
            {visibleOrders.map((order) => (
              <article className="staff-order-card" key={order.order_id}>
                <div className="staff-order-main">
                  <div className="staff-order-number">
                    <span>Order</span>
                    <strong>#{order.order_id}</strong>
                  </div>
                  <button
                    type="button"
                    className="staff-order-customer"
                    onClick={() => handleViewCustomer(order.member_phone)}
                    aria-label={`View ${order.member_name}'s customer account`}
                  >
                    <strong>{order.member_name}</strong>
                    <span>{order.member_phone}</span>
                    <small>View account →</small>
                  </button>
                  <time dateTime={order.created_at}>
                    {new Date(order.created_at).toLocaleString()}
                  </time>
                  <span
                    className="staff-order-status"
                    data-status={order.status.toLowerCase()}
                  >
                    {order.status}
                  </span>
                  <strong className="staff-order-total">
                    ${Number(order.total).toFixed(2)}
                  </strong>
                </div>

                <div className="staff-order-items">
                  <div className="staff-order-item-tags">
                    {order.items.map((item) => (
                      <span key={`${order.order_id}-${item.product_id}`}>
                        {item.quantity} × {item.name}
                      </span>
                    ))}
                  </div>

                  <div className="staff-status-actions">
                    <button
                      className="mark-pending-button"
                      onClick={() =>
                        handleStatusChange(order.order_id, "Pending")
                      }
                      disabled={
                          updatingOrderId === order.order_id ||
                          order.status === "Pending" ||
                          orderHasPayment(order)
                      }
                    >
                      {updatingOrderId === order.order_id
                        ? "Updating..."
                        : order.status === "Pending"
                          ? "Pending"
                          : "Mark Pending"}
                    </button>
                    <button
                      className="mark-served-button"
                      onClick={() => handleStatusChange(order.order_id, "Served")}
                      disabled={
                          updatingOrderId === order.order_id ||
                          order.status === "Served" ||
                          !orderHasPayment(order)
                      }
                    >
                      {updatingOrderId === order.order_id
                        ? "Updating..."
                        : order.status === "Served"
                          ? "Served"
                          : "Mark Served"}
                    </button>
                  </div>
                </div>

                {!orderHasPayment(order) && (
                  <div className="staff-payment-panel">
                    <div className="staff-payment-heading">
                      <span>Take payment</span>
                      <strong>
                        Amount due: ${Number(order.total).toFixed(2)}
                      </strong>
                    </div>

                    <form
                      className="staff-cash-payment"
                      onSubmit={(event) => {
                        event.preventDefault();
                        handlePayment(order, "cash");
                      }}
                    >
                      <label>
                        Cash received
                        <div className="cash-input-wrapper">
                          <span>$</span>
                          <input
                            type="number"
                            min="0.01"
                            step="0.01"
                            inputMode="decimal"
                            value={cashReceivedByOrder[order.order_id] ?? ""}
                            onChange={(event) =>
                              setCashReceivedByOrder((currentAmounts) => ({
                                ...currentAmounts,
                                [order.order_id]: event.target.value,
                              }))
                            }
                            placeholder="0.00"
                            aria-label={`Cash received for order ${order.order_id}`}
                          />
                        </div>
                      </label>

                      <div
                        className="cash-change-display"
                        data-short={
                          (getCashChangeCents(
                            order,
                            cashReceivedByOrder,
                          ) ?? 0) < 0
                            ? "true"
                            : "false"
                        }
                      >
                        <span>
                          {(getCashChangeCents(
                            order,
                            cashReceivedByOrder,
                          ) ?? 0) < 0
                            ? "Still due"
                            : "Change"}
                        </span>
                        <strong>
                          ${(
                            Math.abs(
                              getCashChangeCents(
                                order,
                                cashReceivedByOrder,
                              ) ?? 0,
                            ) / 100
                          ).toFixed(2)}
                        </strong>
                      </div>

                      <button
                        className="accept-cash-button"
                        disabled={
                          updatingOrderId === order.order_id ||
                          getCashChangeCents(order, cashReceivedByOrder) ===
                            null ||
                          (getCashChangeCents(
                            order,
                            cashReceivedByOrder,
                          ) ?? -1) < 0
                        }
                      >
                        {updatingOrderId === order.order_id
                          ? "Processing..."
                          : "Pay with cash"}
                      </button>
                    </form>

                    <div className="staff-credit-payment">
                      <div>
                        <span>Customer credit</span>
                        <strong>
                          ${Number(order.member_balance).toFixed(2)} available
                        </strong>
                      </div>
                      <button
                        className="pay-credit-button"
                        onClick={() => handlePayment(order, "credit")}
                        disabled={
                          updatingOrderId === order.order_id ||
                          Number(order.member_balance) < Number(order.total)
                        }
                      >
                        {Number(order.member_balance) < Number(order.total)
                          ? "Insufficient credit"
                          : updatingOrderId === order.order_id
                            ? "Processing..."
                            : "Pay using credit"}
                      </button>
                    </div>
                  </div>
                )}

                {orderHasPayment(order) && (
                  <section
                    className={`staff-receipt${
                      printOrderId === order.order_id ? " is-printing" : ""
                    }`}
                    aria-label={`Receipt for order ${order.order_id}`}
                  >
                    <header className="staff-receipt-header">
                      <div>
                        <strong>Prima Cafe</strong>
                        <span>Payment receipt</span>
                      </div>
                      <div>
                        <span>Order</span>
                        <strong>#{order.order_id}</strong>
                      </div>
                    </header>

                    <div className="staff-receipt-meta">
                      <div>
                        <span>Customer</span>
                        <strong>{order.member_name}</strong>
                        <small>{order.member_phone}</small>
                      </div>
                      <div>
                        <span>Order date</span>
                        <time dateTime={order.created_at}>
                          {new Date(order.created_at).toLocaleString()}
                        </time>
                      </div>
                    </div>

                    <div className="staff-receipt-items">
                      <div className="staff-receipt-row receipt-column-headings">
                        <span>Item</span>
                        <span>Qty</span>
                        <span>Amount</span>
                      </div>
                      {order.items.map((item) => (
                        <div
                          className="staff-receipt-row"
                          key={`receipt-${order.order_id}-${item.product_id}`}
                        >
                          <span>{item.name}</span>
                          <span>{item.quantity}</span>
                          <strong>
                            ${(
                              Number(item.price) * Number(item.quantity)
                            ).toFixed(2)}
                          </strong>
                        </div>
                      ))}
                    </div>

                    <div className="staff-receipt-totals">
                      <div>
                        <span>Total</span>
                        <strong>${Number(order.total).toFixed(2)}</strong>
                      </div>
                      <div>
                        <span>Payment method</span>
                        <strong>
                          {order.payment_method === "cash"
                            ? "Cash"
                            : order.payment_method === "credit"
                              ? "Account credit"
                              : "Not recorded"}
                        </strong>
                      </div>
                      {order.payment_method === "cash" && (
                        <>
                          <div>
                            <span>Cash received</span>
                            <strong>
                              ${Number(order.cash_received).toFixed(2)}
                            </strong>
                          </div>
                          <div className="receipt-change-row">
                            <span>Change</span>
                            <strong>${Number(order.change).toFixed(2)}</strong>
                          </div>
                        </>
                      )}
                    </div>

                    <footer className="staff-receipt-footer">
                      <span>Thank you for visiting Prima Cafe.</span>
                      <button
                        type="button"
                        onClick={() => handlePrintReceipt(order.order_id)}
                      >
                        Print receipt
                      </button>
                    </footer>
                  </section>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
      )}
    </main>
  );
}

export default StaffOrders;
