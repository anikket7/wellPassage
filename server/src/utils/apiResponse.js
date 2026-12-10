export function sendSuccess(
  res,
  { statusCode = 200, data = undefined, message = undefined, meta = undefined } = {}
) {
  const payload = { success: true };
  if (message !== undefined) payload.message = message;
  if (data !== undefined) payload.data = data;
  if (meta !== undefined) payload.meta = meta;
  return res.status(statusCode).json(payload);
}
