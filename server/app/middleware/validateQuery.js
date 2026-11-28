// server/app/middleware/validateQuery.js
// Validates req.query with a zod schema. Unknown params are stripped.
// Express 5 makes req.query read-only, so we shadow it with the cleaned copy.
// That way services and controllers keep reading req.query unchanged.

const validateQuery = (schema) => (req, _res, next) => {
  const clean = schema.parse(req.query ?? {});
  Object.defineProperty(req, 'query', { value: clean, writable: true, configurable: true, enumerable: true });
  next();
};

module.exports = { validateQuery };