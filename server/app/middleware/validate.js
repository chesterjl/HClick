// server/app/middleware/validate.js
// Validates req.body with a zod schema. Unknown fields are stripped (blocks mass assignment).
// A ZodError is turned into a 400 by errorHandler.

const validate = (schema) => (req, _res, next) => {
  req.body = schema.parse(req.body ?? {});
  next();
};

module.exports = { validate };