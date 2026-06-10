CREATE TABLE Hot_Beverages( 
	id INT PRIMARY KEY, 
	name VARCHAR(30) UNIQUE NOT NULL, 
	description TEXT NOT NULL, 
	price FLOAT NOT NULL, 
	image_url TEXT NOT NULL, 
	availability BOOLEAN NOT NULL, 
	category VARCHAR(30) 
);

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
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE order_items (
    id SERIAL PRIMARY KEY,
    order_id INT NOT NULL REFERENCES orders(id),
    product_id INT NOT NULL REFERENCES products(id),
    quantity INT NOT NULL,
    price FLOAT NOT NULL
);
