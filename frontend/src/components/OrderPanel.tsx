import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import api from "../api/axios";
import {
  getOrderHistory,
  type Order,
  type OrderSummary,
} from "../api/orderService";
import "./OrderPanel.css";

type Member = {
  id: number;
  phone: string | number;
  name: string;
  balance: number;
  points: number;
  membership_tier: string;
};

type OrderPanelProps = {
  member: Member;
  onLogout: () => void;
  refreshCart: boolean;
  setRefreshCart: React.Dispatch<React.SetStateAction<boolean>>;
  latestOrder: OrderSummary | null;
  setLatestOrder: React.Dispatch<React.SetStateAction<OrderSummary | null>>;
};

type CartItem = {
  product_id: number;
  name: string;
  price: number;
  quantity: number;
};

type CartResponse = {
  items: CartItem[];
  removed_items: string[];
};

function OrderPanel({
  member,
  onLogout,
  refreshCart,
  setRefreshCart,
  latestOrder,
  setLatestOrder,
}: OrderPanelProps) {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");
  const [updatingProductId, setUpdatingProductId] = useState<number | null>(null);
  const [cartError, setCartError] = useState("");
  const [cartNotice, setCartNotice] = useState("");
  const [isCheckingOut, setIsCheckingOut] = useState(false);

  useEffect(() => {
    let isCurrent = true;

    const fetchCartItems = async () => {
      try {
        const res = await api.post<CartResponse>("/cart/sync");

        if (!isCurrent) {
          return;
        }

        setCartItems(res.data.items);

        if (res.data.removed_items.length > 0) {
          setCartNotice(
            `${res.data.removed_items.join(", ")} ${
              res.data.removed_items.length === 1 ? "was" : "were"
            } removed from your cart because ${
              res.data.removed_items.length === 1 ? "it is" : "they are"
            } unavailable.`,
          );
        }
      } catch (error) {
        console.error("Error fetching cart", error);
      }
    };

    fetchCartItems();

    const refreshInterval = window.setInterval(fetchCartItems, 10000);

    return () => {
      isCurrent = false;
      window.clearInterval(refreshInterval);
    };
  }, [refreshCart]);

  useEffect(() => {
    const fetchOrderHistory = async () => {
      setHistoryLoading(true);
      setHistoryError("");

      try {
        const data = await getOrderHistory(member.id);
        setOrders(data);
      } catch (error) {
        console.error("Error fetching order history", error);
        setHistoryError("Could not load order history.");
      } finally {
        setHistoryLoading(false);
      }
    };

    fetchOrderHistory();
  }, [member.id, latestOrder]);

  const totalPrice = cartItems.reduce(
    (total, item) => total + Number(item.price) * item.quantity,
    0,
  );

  const handleCheckout = async () => {
    setCartError("");
    setIsCheckingOut(true);

    try {
      const response = await api.post<{ order: OrderSummary }>("/orders/checkout");

      setLatestOrder(response.data.order);
      setRefreshCart((prev) => !prev);
    } catch (error) {
      console.error("Checkout failed", error);
      const removedItems = isAxiosError<{
        message?: string;
        removed_items?: string[];
      }>(error)
        ? error.response?.data?.removed_items
        : undefined;

      if (removedItems && removedItems.length > 0) {
        setCartNotice(
          `${removedItems.join(", ")} ${
            removedItems.length === 1 ? "was" : "were"
          } removed because ${
            removedItems.length === 1 ? "it is" : "they are"
          } unavailable.`,
        );
        setRefreshCart((previous) => !previous);
      } else {
        setCartError("Checkout could not be completed. Please try again.");
      }
    } finally {
      setIsCheckingOut(false);
    }
  };

  const handleQuantityChange = async (
    productId: number,
    quantity: number,
  ) => {
    setUpdatingProductId(productId);
    setCartError("");

    try {
      await api.patch("/cart/item/quantity", {
        product_id: productId,
        quantity,
      });
      setCartItems((currentItems) =>
        quantity === 0
          ? currentItems.filter((item) => item.product_id !== productId)
          : currentItems.map((item) =>
              item.product_id === productId ? { ...item, quantity } : item,
            ),
      );
      setRefreshCart((previous) => !previous);
    } catch (error) {
      console.error("Could not update cart quantity", error);
      const response = isAxiosError<{ message?: string; removed?: boolean }>(
        error,
      )
        ? error.response?.data
        : undefined;

      if (response?.removed) {
        setCartItems((currentItems) =>
          currentItems.filter((item) => item.product_id !== productId),
        );
        setCartNotice(
          "That product became unavailable and was removed from your cart.",
        );
      } else {
        setCartError(
          response?.message || "Could not update your cart. Please try again.",
        );
      }
    } finally {
      setUpdatingProductId(null);
    }
  };

  return (
    <div className="order-panel">
      <section className="member-wallet" aria-label="Account balance">
        <div className="member-wallet-heading">
          <div className="member-profile">
            <span>My account</span>
            <div className="member-identity">
              <strong title={member.name}>{member.name}</strong>
              <span className="membership-tier">{member.membership_tier}</span>
            </div>
          </div>
          <button className="logout-button" onClick={onLogout}>
            Log out
          </button>
        </div>

        <div className="member-wallet-stats">
          <div className="wallet-stat">
            <span>Credit</span>
            <strong>${Number(member.balance).toFixed(2)}</strong>
          </div>
          <div className="wallet-stat">
            <span>Points</span>
            <strong>{Number(member.points).toLocaleString()}</strong>
          </div>
        </div>
      </section>

      <h2>Cart</h2>

      {cartError && <p className="cart-error">{cartError}</p>}
      {cartNotice && (
        <div className="cart-notice" role="status" aria-live="polite">
          <span>{cartNotice}</span>
          <button
            type="button"
            aria-label="Dismiss cart notification"
            onClick={() => setCartNotice("")}
          >
            &times;
          </button>
        </div>
      )}

      <div className="cart-items">
        {cartItems.length === 0 && (
          <p className="empty-cart">Your cart is ready for something delicious.</p>
        )}
        {cartItems.map((item) => (
          <div className="cart-item" key={item.product_id}>
            <div>
              <h4>{item.name}</h4>
              <p>${Number(item.price).toFixed(2)}</p>
            </div>

            <div className="cart-item-actions">
              <div className="quantity-control" aria-label={`${item.name} quantity`}>
                <button
                  aria-label={`Reduce ${item.name} quantity`}
                  onClick={() =>
                    handleQuantityChange(item.product_id, item.quantity - 1)
                  }
                  disabled={updatingProductId === item.product_id}
                >
                  −
                </button>
                <span>{item.quantity}</span>
                <button
                  aria-label={`Increase ${item.name} quantity`}
                  onClick={() =>
                    handleQuantityChange(item.product_id, item.quantity + 1)
                  }
                  disabled={updatingProductId === item.product_id}
                >
                  +
                </button>
              </div>
              <button
                className="remove-cart-item"
                onClick={() => handleQuantityChange(item.product_id, 0)}
                disabled={updatingProductId === item.product_id}
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="order-summary">
        <h3>Total: ${totalPrice.toFixed(2)}</h3>

        <button
          onClick={handleCheckout}
          disabled={cartItems.length === 0 || isCheckingOut}
        >
          {isCheckingOut ? "Checking out..." : "Checkout"}
        </button>
      </div>

      <section className="order-history">
        <h2>Order History</h2>

        {historyLoading && <p className="history-message">Loading orders...</p>}
        {historyError && <p className="history-error">{historyError}</p>}
        {!historyLoading && !historyError && orders.length === 0 && (
          <p className="history-message">You have no past orders yet.</p>
        )}

        <div className="history-list">
          {orders.map((order) => (
            <article className="history-order" key={order.order_id}>
              <div className="history-order-header">
                <div>
                  <h3>Order #{order.order_id}</h3>
                  <time dateTime={order.created_at}>
                    {new Date(order.created_at).toLocaleString()}
                  </time>
                </div>
                <span className="order-status">{order.status}</span>
              </div>

              <div className="history-items">
                {order.items.map((item) => (
                  <div
                    className="history-item"
                    key={`${order.order_id}-${item.product_id}`}
                  >
                    <span>
                      {item.quantity} x {item.name}
                    </span>
                    <span>
                      ${(Number(item.price) * item.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              <strong className="history-total">
                Total: ${Number(order.total).toFixed(2)}
              </strong>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

export default OrderPanel;
