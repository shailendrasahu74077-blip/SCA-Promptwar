/**
 * Unified API Response standardizer
 */
function success(res, data = {}, message = 'Operation successful', statusCode = 200) {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
}

function error(res, message = 'Internal server error', statusCode = 500, errors = null) {
  return res.status(statusCode).json({
    success: false,
    message,
    ...(errors && { errors }),
  });
}

function projectFields(item, fieldsStr) {
  if (!item || typeof item !== 'object') return item;
  if (!fieldsStr || typeof fieldsStr !== 'string') return item;
  const allowed = fieldsStr.split(',').map(s => s.trim()).filter(Boolean);
  if (allowed.length === 0) return item;
  const res = {};
  for (const k of allowed) {
    if (item[k] !== undefined) res[k] = item[k];
  }
  return res;
}

module.exports = {
  success,
  error,
  projectFields,
};
