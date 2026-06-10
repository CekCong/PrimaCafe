//files
import Menu from "../components/Menu";
import SideBar from "../components/SideBar";
import OrderPanel from "../components/OrderPanel";
import "./Home.css";

type Member = {
  id: number;
  phone: string;
  name: string;
  balance: number;
  points: number;
  membership_tier: string;
  created_at: string;
};

//libraries
import { useState } from "react";

function Home({ member }: { member: Member }) {
  const [selectedCategory, setSelectedCategory] = useState("Hot Beverages");
  const [refreshCart, setRefreshCart] = useState(false);
  return (
    <div className="page-layout">
      <SideBar setSelectedCategory={setSelectedCategory} />

      <main className="menu-section">
        <Menu
          selectedCategory={selectedCategory}
          member={member}
          setRefreshCart={setRefreshCart}
        />
      </main>

      <aside className="cart-section">
        <OrderPanel member={member} refreshCart={refreshCart} />
      </aside>
    </div>
  );
}
export default Home;
