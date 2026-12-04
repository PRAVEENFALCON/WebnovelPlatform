const { hasUnsafeMongoKeys } = require("../utils/security");
const { logAuditEvent } = require("../utils/auditLogger");

// Block MongoDB query operators (like $ne or $gt) in request body or query params
const blockNoSqlOperators = (req, res, next) => {
    if (hasUnsafeMongoKeys(req.body) || hasUnsafeMongoKeys(req.query)) {
        console.warn(
            `NOSQL_INJECTION_BLOCKED method=${req.method} path=${req.originalUrl} ip=${req.ip}`
        );
        logAuditEvent({
            action: "NOSQL_INJECTION_BLOCKED",
            userId: req.session?.userId || null,
            ipAddress: req.ip,
            details: `${req.method} ${req.originalUrl}`,
        });
        return res.status(400).json({
            message: "Invalid characters in request input",
        });
    }

    next();
};

module.exports = blockNoSqlOperators;
