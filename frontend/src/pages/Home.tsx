//files
import Menu from "../components/Menu";
import SideBar from "../components/SideBar";
import OrderPanel from "../components/OrderPanel";
import type { OrderSummary } from "../api/orderService";
import "./Home.css";

type Member = {
  id: number;
  phone: string | number;
  name: string;
  balance: number;
  points: number;
  membership_tier: string;
  created_at: string;
};

//libraries
import { useState } from "react";

type HomeProps = {
  member: Member;
  onLogout: () => void;
};

function Home({ member, onLogout }: HomeProps) {
  const [selectedCategory, setSelectedCategory] = useState("Hot Beverages");
  const [refreshCart, setRefreshCart] = useState(false);
  const [latestOrder, setLatestOrder] = useState<OrderSummary | null>(null);
  return (
    <div className="page-layout">
      <SideBar setSelectedCategory={setSelectedCategory} />

      <main className="menu-section">
        <Menu
          selectedCategory={selectedCategory}
          setRefreshCart={setRefreshCart}
        />
      </main>

      <aside className="cart-section">
        <OrderPanel
          member={member}
          onLogout={onLogout}
          refreshCart={refreshCart}
          setRefreshCart={setRefreshCart}
          latestOrder={latestOrder}
          setLatestOrder={setLatestOrder}
        />
      </aside>
    </div>
  );
}
export default Home;
