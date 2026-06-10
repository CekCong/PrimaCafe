import { useEffect, useState } from "react";
import api from "../api/axios";
import "./OrderPanel.css";

type Member = {
  phone: string;
};

type OrderPanelProps = {
  member: Member;
  refreshCart: boolean;
};

type CartItems = {
  product_id: number;
  name: string;
  price: number;
  quantity: number;
};

function OrderPanel({ member, refreshCart }: OrderPanelProps) {
  const [cartItems, setCartItems] = useState<CartItems[]>([]);
  useEffect(() => {
    const fetchCartItems = async () => {
      try {
        console.log("member phone:", member.phone);
        const res = await api.get(`/cart/${member.phone}`);
        console.log("cart data:", res.data);
        setCartItems(res.data);
      } catch (error) {
        console.error("Error fetching cart", error);
      }
    };

    fetchCartItems();
  }, [member.phone, refreshCart]); //fetchCartItems when member.phone is modified (e.g logged in with diff acc)

  const totalPrice = cartItems.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  );

  return (
    <div className="order-panel">
      <h2>Cart</h2>

      <div className="cart-items">
        {cartItems.map((item) => (
          <div className="cart-item" key={item.product_id}>
            <div>
              <h4>{item.name}</h4>
              <p>${item.price.toFixed(2)}</p>
            </div>

            <span>x{item.quantity}</span>
          </div>
        ))}
      </div>

      <div className="order-summary">
        <h3>Total: ${totalPrice.toFixed(2)}</h3>

        <button>Checkout</button>
      </div>
    </div>
  );
}

export default OrderPanel;
