const { hasUnsafeMongoKeys } = require("../utils/security");

// Block MongoDB query operators (like $ne or $gt) in request body or query params
const blockNoSqlOperators = (req, res, next) => {
    if (hasUnsafeMongoKeys(req.body) || hasUnsafeMongoKeys(req.query)) {
        console.warn(
            `NOSQL_INJECTION_BLOCKED method=${req.method} path=${req.originalUrl} ip=${req.ip}`
        );
        return res.status(400).json({
            message: "Invalid characters in request input",
        });
    }

    next();
};

module.exports = blockNoSqlOperators;
