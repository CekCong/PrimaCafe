const express = require("express");  //import Express Library
const cors = require("cors");        //Cross-Origin Resource Sharing
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const morgan = require("morgan");    //logs HTTP req 
const productsRoute = require("./routes/productsRoute");
const authRoute = require("./routes/authRoute");
const cartRoute = require("./routes/cartRoute");
const signupRoute = require("./routes/signupRoute");
const ordersRoute = require("./routes/ordersRoute");
const staffAuthRoute = require("./routes/staffAuthRoute");
const staffCustomersRoute = require("./routes/staffCustomersRoute");
const membersRoute = require("./routes/membersRoute");
const { requireMember, requireStaff } = require("./middleware/auth");

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);

const allowedOrigins = (process.env.FRONTEND_URLS || "http://localhost:5173,http://127.0.0.1:5173")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

app.use(helmet());
app.use(cors({
    credentials: true,
    origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        return callback(new Error("Origin is not allowed by CORS"));
    },
}));
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());
app.use(morgan("dev"));

const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 500,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { message: "Too many requests. Please try again later" },
});

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    message: { message: "Too many sign-in attempts. Please try again later" },
});

app.use("/api", apiLimiter);

//Testing route
app.get("/",(req,res) => {
    res.send("App running");
});

app.post("/api/login", loginLimiter);
app.use("/api/login", authRoute);
app.use("/api", productsRoute);
app.use("/api/cart", ...requireMember, cartRoute);
app.use("/api/signup", signupRoute);
app.use("/api/orders", ordersRoute);
app.post("/api/staff/login", loginLimiter);
app.use("/api/staff/login", staffAuthRoute);
app.use("/api/staff/customers", ...requireStaff, staffCustomersRoute);
app.use("/api/members", membersRoute);

app.use((error, req, res, next) => {
    if (error?.message === "Origin is not allowed by CORS") {
        return res.status(403).json({ message: "Origin is not allowed" });
    }

    return next(error);
});

module.exports=app;
