import "./SideBar.css";

//create TypeScript type that is passed in as props
type SideBarProps = {
  setSelectedCategory: (category: string) => void;
};

function SideBar({ setSelectedCategory }: SideBarProps) {
  return (
    <aside className="sidebar">
      <h2 className="logo">Menu</h2>

      <div className="sidebar-links-container">
        <button
          className="sidebar-item"
          onClick={() => setSelectedCategory("Hot Beverages")}
        >
          <img src="/images/Hot-Beverages.jpg" className="sidebar-image" />
          <span>Hot Beverages</span>
        </button>

        <button
          className="sidebar-item"
          onClick={() => setSelectedCategory("Cold Beverages")}
        >
          <img src="/images/Cold-Beverages.png" className="sidebar-image" />
          <span>Cold Beverages</span>
        </button>

        <button
          className="sidebar-item"
          onClick={() => setSelectedCategory("Cakes")}
        >
          <img src="/images/Cakes.jpg" className="sidebar-image" />
          <span>Cakes</span>
        </button>

        <button
          className="sidebar-item"
          onClick={() => setSelectedCategory("Pastries")}
        >
          <img src="/images/Pastries.jfif" className="sidebar-image" />
          <span>Pastries</span>
        </button>

        <button
          className="sidebar-item"
          onClick={() => setSelectedCategory("Desserts")}
        >
          <img src="/images/Desserts.png" className="sidebar-image" />
          <span>Desserts</span>
        </button>

        <button
          className="sidebar-item"
          onClick={() => setSelectedCategory("Others")}
        >
          <img src="/images/Others.jpg" className="sidebar-image" />
          <span>Others</span>
        </button>
      </div>
    </aside>
  );
}

export default SideBar;
