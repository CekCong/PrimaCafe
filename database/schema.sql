CREATE TABLE products(
	id INT PRIMARY KEY,
	name VARCHAR(30) UNIQUE NOT NULL,
	description TEXT NOT NULL,
	price FLOAT NOT NULL,
	image_url TEXT NOT NULL,
	availability BOOLEAN NOT NULL,
	category VARCHAR(30)
);

INSERT INTO products (
	id,
	name,
	description,
	price,
	image_url,
	availability,
	category
)
VALUES
	-- HOT BEVERAGES
	(1, 'Hot Cappuccino', 'Classic hot cappuccino', 5.20, '/images/Hot-Cappuccino.jpg', true, 'Hot Beverages'),
	(2, 'Cafe Latte', 'Espresso with steamed milk', 5.50, '/images/Cafe-Latte.jpg', true, 'Hot Beverages'),
	(3, 'Americano', 'Hot americano coffee', 4.20, '/images/Americano.webp', true, 'Hot Beverages'),
	(4, 'Mocha', 'Chocolate flavored coffee', 6.20, '/images/Mocha.jpg', true, 'Hot Beverages'),
	(5, 'Hot Matcha Latte', 'Japanese matcha with milk', 6.50, '/images/Hot-Matcha-Latte.jpg', true, 'Hot Beverages'),
	(6, 'Hot Chocolate', 'Rich creamy hot chocolate', 5.80, '/images/Hot-Chocolate.jpg', true, 'Hot Beverages'),

	-- COLD BEVERAGES
	(7, 'Iced Latte', 'Cold espresso with milk', 5.90, '/images/Iced-Latte.jpg', true, 'Cold Beverages'),
	(8, 'Matcha Milk Tea', 'Creamy matcha milk tea', 6.50, '/images/Matcha-Milk-Tea.jpg', true, 'Cold Beverages'),
	(9, 'Strawberry Soda', 'Refreshing strawberry soda', 4.80, '/images/Strawberry-Soda.jpg', true, 'Cold Beverages'),
	(10, 'Chocolate Frappe', 'Blended chocolate drink', 6.90, '/images/Chocolate-Frappe.jpg', true, 'Cold Beverages'),
	(11, 'Iced Americano', 'Cold black coffee', 4.90, '/images/Iced-Americano.jpg', true, 'Cold Beverages'),
	(12, 'Peach Tea', 'Refreshing peach iced tea', 5.20, '/images/Peach-Tea.jpg', true, 'Cold Beverages'),

	-- CAKES
	(13, 'Cheesecake', 'Creamy baked cheesecake', 7.50, '/images/Cheesecake.jpg', true, 'Cakes'),
	(14, 'Chocolate Cake', 'Rich chocolate cake', 7.80, '/images/Chocolate-Cake.jpg', true, 'Cakes'),
	(15, 'Red Velvet Cake', 'Soft red velvet sponge cake', 8.20, '/images/Red-Velvet-Cake.jpg', true, 'Cakes'),
	(16, 'Matcha Cake', 'Japanese matcha cream cake', 8.50, '/images/Matcha-Cake.jpg', true, 'Cakes'),
	(17, 'Tiramisu Cake', 'Coffee-flavored layered cake', 8.90, '/images/Tiramisu-Cake.jpg', true, 'Cakes'),

	-- PASTRIES
	(18, 'Butter Croissant', 'Flaky butter croissant', 4.20, '/images/Butter-Croissant.webp', true, 'Pastries'),
	(19, 'Chocolate Croissant', 'Croissant with chocolate filling', 4.80, '/images/Chocolate-Croissant.jpg', true, 'Pastries'),
	(20, 'Cinnamon Roll', 'Sweet cinnamon pastry roll', 5.50, '/images/Cinnamon-Roll.jpg', true, 'Pastries'),
	(21, 'Apple Pie', 'Classic apple pie slice', 6.20, '/images/Apple-Pie.jpg', true, 'Pastries'),
	(22, 'Blueberry Danish', 'Pastry with blueberry filling', 5.80, '/images/Blueberry-Danish.jpg', true, 'Pastries'),

	-- DESSERTS
	(23, 'Chocolate Brownie', 'Rich chocolate brownie', 4.50, '/images/Chocolate-Brownie.jpg', true, 'Desserts'),
	(24, 'Macarons', 'Colorful French macarons', 5.80, '/images/Macarons.jpg', true, 'Desserts'),
	(25, 'Waffles', 'Crispy waffles with syrup', 6.70, '/images/Waffles.jpg', true, 'Desserts'),
	(26, 'Ice Cream Sundae', 'Vanilla sundae with toppings', 6.50, '/images/Ice-Cream-Sundae.jpg', true, 'Desserts'),
	(27, 'Panna Cotta', 'Italian creamy dessert', 7.20, '/images/Panna-Cotta.jpg', true, 'Desserts'),

	-- OTHERS
	(28, 'French Fries', 'Crispy golden fries', 4.90, '/images/French-Fries.jpg', true, 'Others'),
	(29, 'Chicken Nuggets', 'Crispy chicken nuggets', 5.90, '/images/Chicken-Nuggets.jpeg', true, 'Others'),
	(30, 'Garlic Bread', 'Toasted garlic bread', 4.50, '/images/Garlic-Bread.jpg', true, 'Others');

CREATE TABLE members (
	id SERIAL PRIMARY KEY,
	phone INT UNIQUE NOT NULL,
	name VARCHAR(30) NOT NULL,
	password VARCHAR (255) NOT NULL,
	balance FLOAT NOT NULL DEFAULT 0,
	points FLOAT NOT NULL DEFAULT 0,
	membership_tier VARCHAR(20) NOT NULL DEFAULT 'Bronze',
	created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


CREATE TABLE staff (
    staff_id VARCHAR(30) PRIMARY KEY,
    password VARCHAR(255) NOT NULL,
    role_name VARCHAR(30) NOT NULL
        CHECK (role_name IN ('Staff', 'Manager', 'Admin'))
);


CREATE TABLE cart_items (
    id SERIAL PRIMARY KEY,
    member_id INT NOT NULL REFERENCES members(id),
    product_id INT NOT NULL REFERENCES products(id),
    quantity INT NOT NULL DEFAULT 1
);

CREATE TABLE orders (
    id SERIAL PRIMARY KEY,
    member_id INT NOT NULL REFERENCES members(id),
    total_price FLOAT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'Pending',
    payment_method VARCHAR(20)
        CHECK (
            payment_method IS NULL
            OR payment_method IN ('cash', 'credit')
        ),
    cash_received NUMERIC(10, 2)
        CHECK (
            cash_received IS NULL
            OR cash_received >= 0
        ),
    "change" NUMERIC(10, 2)
        CHECK (
            "change" IS NULL
            OR "change" >= 0
        ),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE order_items (
    id SERIAL PRIMARY KEY,
    order_id INT NOT NULL REFERENCES orders(id),
    product_id INT NOT NULL REFERENCES products(id),
    quantity INT NOT NULL,
    price FLOAT NOT NULL
);


CREATE TABLE staff_action_log (
    id BIGSERIAL PRIMARY KEY,
    staff_id VARCHAR(30) NOT NULL REFERENCES staff(staff_id),
    action VARCHAR(50) NOT NULL,
    member_id INT REFERENCES members(id),
    order_id INT REFERENCES orders(id),
    product_id INT REFERENCES products(id),
    details JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
