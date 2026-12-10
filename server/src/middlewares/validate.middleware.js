import ApiError from '../utils/ApiError.js';

export function validate(schema) {
  return (req, _res, next) => {
    const target = {};
    if (schema.shape?.body) target.body = req.body;
    if (schema.shape?.query) target.query = req.query;
    if (schema.shape?.params) target.params = req.params;

    const result = schema.safeParse(target);
    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
      return next(new ApiError(400, 'Validation failed', errors));
    }

    if (result.data.body !== undefined) req.body = result.data.body;
    if (result.data.query !== undefined) req.query = result.data.query;
    if (result.data.params !== undefined) req.params = result.data.params;
    return next();
  };
}
