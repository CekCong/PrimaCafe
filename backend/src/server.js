const express = require("express");
const cors = require("cors");
const productsRoute = require("./routes/productsRoute");
const authRoute  = require("./routes/authRoute");
const cartRoute = require("./routes/cartRoute");
const signupRoute = require("./routes/signupRoute");
require("dotenv").config();    //Load .env file

const app = express();
app.use(cors());
app.use(express.json());
app.use("/api/login", authRoute);
app.use("/api", productsRoute);
app.use("/api/cart", cartRoute);
app.use("/api/signup", signupRoute);


const PORT = process.env.BACKEND_PORT;
app.listen(PORT, () => {
  console.log("Server running on port " + PORT);
});
