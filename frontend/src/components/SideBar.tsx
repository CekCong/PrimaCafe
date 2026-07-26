import "./SideBar.css";

//create TypeScript type that is passed in as props
type SideBarProps = {
  setSelectedCategory: (category: string) => void;
};

function SideBar({ setSelectedCategory }: SideBarProps) {
  return (
    <aside className="sidebar">
      <div className="cafe-logo">
        <span aria-hidden="true">☕</span>
        <div>
          <h2>Prima Cafe</h2>
          <p>Made with care</p>
        </div>
      </div>

      <p className="menu-label">Explore our menu</p>

      <div className="sidebar-links-container">
        <button
          className="sidebar-item"
          onClick={() => setSelectedCategory("Hot Beverages")}
        >
          <img src="/images/Hot-Beverages.jpg" className="sidebar-image" alt="" />
          <span>Hot Beverages</span>
        </button>

        <button
          className="sidebar-item"
          onClick={() => setSelectedCategory("Cold Beverages")}
        >
          <img src="/images/Cold-Beverages.png" className="sidebar-image" alt="" />
          <span>Cold Beverages</span>
        </button>

        <button
          className="sidebar-item"
          onClick={() => setSelectedCategory("Cakes")}
        >
          <img src="/images/Cakes.jpg" className="sidebar-image" alt="" />
          <span>Cakes</span>
        </button>

        <button
          className="sidebar-item"
          onClick={() => setSelectedCategory("Pastries")}
        >
          <img src="/images/Pastries.jfif" className="sidebar-image" alt="" />
          <span>Pastries</span>
        </button>

        <button
          className="sidebar-item"
          onClick={() => setSelectedCategory("Desserts")}
        >
          <img src="/images/Desserts.png" className="sidebar-image" alt="" />
          <span>Desserts</span>
        </button>

        <button
          className="sidebar-item"
          onClick={() => setSelectedCategory("Others")}
        >
          <img src="/images/Others.jpg" className="sidebar-image" alt="" />
          <span>Others</span>
        </button>
      </div>
    </aside>
  );
}

export default SideBar;
