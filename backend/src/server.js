require("dotenv").config();

const express = require("express");
const session = require("express-session");
const MongoStore = require("connect-mongo").default;
const helmet = require("helmet");
const cors = require("cors");
const rateLimit = require("express-rate-limit");

const connectDB = require("./config/db");
const blockNoSqlOperators = require("./middleware/sanitizeMiddleware");
const { verifyCsrfToken } = require("./middleware/csrfMiddleware");

const authRoutes = require("./routes/authRoutes");
const novelRoutes = require("./routes/novelRoutes");
const chapterRoutes = require("./routes/chapterRoutes");
const bookmarkRoutes = require("./routes/bookmarkRoutes");
const adminRoutes = require("./routes/adminRoutes");

const app = express();

const PORT = process.env.PORT || 5000;

// Ensure required environment variables exist
if (!process.env.SESSION_SECRET) {
    throw new Error("SESSION_SECRET is missing from environment variables");
}

if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is missing from environment variables");
}

// Trust proxy only in production.
// Adjust this setting based on your actual deployment proxy.
if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
}

// Security headers (CSP, X-Frame-Options: DENY, nosniff, Referrer-Policy, Permissions-Policy)
app.use(
    helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                scriptSrc: ["'self'"],
                styleSrc: ["'self'"],
                imgSrc: ["'self'", "https:"],
                objectSrc: ["'none'"],
                frameAncestors: ["'none'"],
                baseUri: ["'self'"],
            },
        },
        frameguard: { action: "deny" },
        referrerPolicy: { policy: "strict-origin-when-cross-origin" },
    })
);

app.use((req, res, next) => {
    res.setHeader(
        "Permissions-Policy",
        "camera=(), microphone=(), geolocation=()"
    );
    next();
});

// CORS
app.use(
    cors({
        origin: process.env.FRONTEND_URL,
        credentials: true,
        allowedHeaders: ["Content-Type", "X-CSRF-Token"],
    })
);

// Request body limits
app.use(express.json({ limit: "200kb" }));
app.use(express.urlencoded({ extended: false, limit: "200kb" }));

// Block NoSQL operator injection keys ($ne, $gt, dotted keys)
app.use(blockNoSqlOperators);

// Rate limiting
const generalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 200,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
        message: "Too many requests. Please try again later.",
    },
});

app.use("/api", generalLimiter);

// Session middleware
app.use(
    session({
        name: "webnovel.sid",
        secret: process.env.SESSION_SECRET,
        resave: false,
        saveUninitialized: false,

        store: MongoStore.create({
            mongoUrl: process.env.MONGODB_URI,
            collectionName: "sessions",
            ttl: 60 * 60,
        }),

        cookie: {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
            maxAge: 60 * 60 * 1000,
        },
    })
);

// CSRF verification for state-changing API requests (POST, PUT, PATCH, DELETE)
app.use("/api", verifyCsrfToken);

// Root endpoint
app.get("/", (req, res) => {
    res.status(200).json({
        message: "Webnovel Publishing & Reading Platform API",
    });
});

// Health check
app.get("/api/health", (req, res) => {
    res.status(200).json({
        status: "success",
        message: "API is running",
    });
});

// Authentication routes
app.use("/api/auth", authRoutes);

// Novel routes
app.use("/api/novels", novelRoutes);

// Chapter routes
app.use("/api/chapters", chapterRoutes);

// Bookmark routes
app.use("/api/bookmarks", bookmarkRoutes);

// Admin routes
app.use("/api/admin", adminRoutes);

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        message: "Endpoint not found",
    });
});

// Start application after database connection
const startServer = async () => {
    try {
        await connectDB();

        app.listen(PORT, () => {
            console.log(`Server running on http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error("Failed to start application:", error.message);
        process.exit(1);
    }
};

startServer();