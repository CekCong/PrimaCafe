import { useEffect, useState } from "react";
import { getAllProducts } from "../api/productApi";
import "./Menu.css";
import api from "../api/axios";

type Product = {
  //define struct of product data
  id: number;
  name: string;
  description: string;
  price: number; //int or float
  image_url: string;
  availability: boolean;
  category: string;
};

type Member = {
  id: number;
  phone: string;
  name: string;
  balance: number;
  points: number;
  membership_tier: string;
  created_at: string;
};

type MenuProps = {
  selectedCategory: string;
  member: Member;
  setRefreshCart: React.Dispatch<React.SetStateAction<boolean>>;
};

function Menu({ selectedCategory, member, setRefreshCart }: MenuProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");

  useEffect(() => {
    const fetchProducts = async () => {
      const data = await getAllProducts();
      setProducts(data);
    };
    fetchProducts();
  }, []);

  //filters products
  const filteredProducts = products.filter(
    (product) => product.category === selectedCategory,
  );

  const handlePurchase = async (productId: number) => {
    try {
      await api.post("/cart/add", {
        member_id: member.id,
        product_id: productId,
        quantity: 1,
      });
      setMessage("Item added to cart!");
      setMessageType("success");
      console.log(`Purchasing product with ID: ${productId}`);
      setRefreshCart((prev) => !prev);
    } catch (error) {
      console.error(`Error adding product ${productId} to cart:`, error);
      setMessage("Error adding item to cart!");
      setMessageType("error");
    }
  };

  return (
    <div>
      {message && (
        <div className={`alert-bar ${messageType}`}>
          <span>{message}</span>

          <button onClick={() => setMessage("")}>×</button>
        </div>
      )}
      <h1>{selectedCategory}</h1>
      <div className="products-grid">
        {filteredProducts.map((product) => (
          <div className="product-item" key={product.id}>
            <h2 className="product-name">{product.name}</h2>
            <img
              className="product-image"
              src={product.image_url}
              alt={product.name}
              width="150"
            />
            <p className="product-description">{product.description}</p>
            <p className="product-item .price">${product.price.toFixed(2)}</p>
            <button
              className="add-to-cart-btn"
              onClick={() => handlePurchase(product.id)}
            >
              Add to Cart
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default Menu;
