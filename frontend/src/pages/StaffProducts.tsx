import { useEffect, useState } from "react";
import {
  getAllProducts,
  updateProductAvailability,
  type Product,
} from "../api/productApi";
import "./StaffProducts.css";

function StaffProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    getAllProducts()
      .then(setProducts)
      .catch((loadError) => {
        console.error("Could not load products", loadError);
        setError("Products could not be loaded.");
      })
      .finally(() => setIsLoading(false));
  }, []);

  const handleAvailabilityChange = async (product: Product) => {
    setUpdatingId(product.id);
    setError("");
    setSuccess("");

    try {
      const updatedProduct = await updateProductAvailability(
        product.id,
        !product.availability,
      );
      setProducts((currentProducts) =>
        currentProducts.map((currentProduct) =>
          currentProduct.id === updatedProduct.id
            ? updatedProduct
            : currentProduct,
        ),
      );
      setSuccess(
        `${updatedProduct.name} is now ${updatedProduct.availability ? "available" : "unavailable"}.`,
      );
    } catch (updateError) {
      console.error("Could not update product availability", updateError);
      setError("Product availability could not be updated.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <section className="staff-products-view">
      <header className="staff-products-heading">
        <div>
          <p className="staff-section-eyebrow">Menu management</p>
          <h2>Product availability</h2>
          <span>
            Unavailable products are disabled on the customer menu and removed
            from active carts.
          </span>
        </div>
        <strong>
          {products.filter((product) => product.availability).length} of{
            " "
          }{products.length} available
        </strong>
      </header>

      {error && <div className="staff-product-error">{error}</div>}
      {success && <div className="staff-product-success">{success}</div>}
      {isLoading && <div className="staff-products-message">Loading products...</div>}

      {!isLoading && (
        <div className="staff-products-grid">
          {products.map((product) => (
            <article
              className={`staff-product-card${
                product.availability ? "" : " unavailable"
              }`}
              key={product.id}
            >
              <img src={product.image_url} alt="" />
              <div className="staff-product-info">
                <span>{product.category}</span>
                <strong>{product.name}</strong>
                <small>${Number(product.price).toFixed(2)}</small>
              </div>
              <button
                type="button"
                className={product.availability ? "available" : "unavailable"}
                onClick={() => handleAvailabilityChange(product)}
                disabled={updatingId === product.id}
                aria-pressed={!product.availability}
              >
                {updatingId === product.id
                  ? "Updating..."
                  : product.availability
                    ? "Available"
                    : "Unavailable"}
              </button>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default StaffProducts;
