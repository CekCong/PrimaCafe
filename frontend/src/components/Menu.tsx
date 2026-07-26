import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { getAllProducts, type Product } from "../api/productApi";
import "./Menu.css";
import "../styles/AlertBar.css";
import api from "../api/axios";

type MenuProps = {
  selectedCategory: string;
  setRefreshCart: React.Dispatch<React.SetStateAction<boolean>>;
};

function Menu({ selectedCategory, setRefreshCart }: MenuProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [notificationId, setNotificationId] = useState(0);

  useEffect(() => {
    let isCurrent = true;

    const fetchProducts = async () => {
      try {
        const data = await getAllProducts();
        if (isCurrent) {
          setProducts(data);
        }
      } catch (error) {
        console.error("Could not refresh products", error);
      }
    };

    fetchProducts();

    const refreshInterval = window.setInterval(fetchProducts, 10000);

    return () => {
      isCurrent = false;
      window.clearInterval(refreshInterval);
    };
  }, []);

  //filters products
  const filteredProducts = products.filter(
    (product) => product.category === selectedCategory,
  );

  const handlePurchase = async (product: Product) => {
    if (!product.availability) {
      setMessage(`${product.name} is currently unavailable.`);
      setMessageType("error");
      setNotificationId((previousId) => previousId + 1);
      return;
    }

    try {
      await api.post("/cart/add", {
        product_id: product.id,
        quantity: 1,
      });
      setMessage(`${product.name} added to your cart!`);
      setMessageType("success");
      setNotificationId((previousId) => previousId + 1);
      console.log(`Purchasing product with ID: ${product.id}`);
      setRefreshCart((prev) => !prev);
    } catch (error) {
      console.error(`Error adding product ${product.id} to cart:`, error);
      const errorMessage = isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message
        : null;
      setMessage(errorMessage || "Error adding item to cart!");
      setMessageType("error");
      setNotificationId((previousId) => previousId + 1);

      if (errorMessage?.toLowerCase().includes("unavailable")) {
        setProducts((currentProducts) =>
          currentProducts.map((currentProduct) =>
            currentProduct.id === product.id
              ? { ...currentProduct, availability: false }
              : currentProduct,
          ),
        );
      }
    }
  };

  return (
    <div className="menu-content">
      {message && (
        <div
          key={notificationId}
          className={`alert-bar cart-alert ${messageType}`}
          role="status"
          aria-live="polite"
        >
          <div className="cart-alert-content">
            {messageType === "success" && (
              <span className="cart-alert-icon" aria-hidden="true">
                ✓
              </span>
            )}
            <span>{message}</span>
          </div>

          <button className="alert-close" onClick={() => setMessage("")}>
            ×
          </button>
        </div>
      )}
      <header className="menu-header">
        <div>
          <p>Fresh from our cafe</p>
          <h1>{selectedCategory}</h1>
        </div>
        <span>Choose a favourite and make yourself at home.</span>
      </header>
      <div className="products-grid">
        {filteredProducts.map((product) => (
          <div
            className={`product-item${
              product.availability ? "" : " unavailable"
            }`}
            key={product.id}
          >
            {!product.availability && (
              <span className="product-unavailable-badge">Unavailable</span>
            )}
            <img
              className="product-image"
              src={product.image_url}
              alt={product.name}
              width="150"
            />
            <div className="product-content">
              <h2 className="product-name">{product.name}</h2>
              <p className="product-description">{product.description}</p>
              <div className="product-footer">
                <p className="price">${Number(product.price).toFixed(2)}</p>
                <button
                  className="add-to-cart-btn"
                  onClick={() => handlePurchase(product)}
                  disabled={!product.availability}
                >
                  {product.availability ? "Add to cart" : "Unavailable"}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Menu;
