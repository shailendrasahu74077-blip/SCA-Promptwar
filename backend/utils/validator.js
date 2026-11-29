const { ValidationError } = require('./errors');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateEmail(email) {
  if (!email || typeof email !== 'string') return false;
  return EMAIL_REGEX.test(email.trim());
}

function validatePassword(password) {
  if (!password || typeof password !== 'string') return false;
  return password.length >= 6;
}

function requireFields(obj, fields) {
  const missing = [];
  for (const field of fields) {
    if (obj[field] === undefined || obj[field] === null || obj[field] === '') {
      missing.push(field);
    }
  }
  if (missing.length > 0) {
    throw new ValidationError(`Missing required field(s): ${missing.join(', ')}`, { missing });
  }
}

function validateOfferPayload(body) {
  requireFields(body, ['companyName', 'jobDesignation', 'annualCtc']);
  const ctc = parseFloat(body.annualCtc);
  if (isNaN(ctc) || ctc <= 0) {
    throw new ValidationError('Annual CTC must be a positive number.');
  }
  if (body.issueDate) {
    const d = new Date(body.issueDate);
    if (isNaN(d.getTime())) {
      throw new ValidationError('Issue date must be a valid date.');
    }
  }
}

function validateFraudPayload(body) {
  requireFields(body, ['reportedEntityName', 'reportedEntityType', 'category', 'description']);
  if (body.description.trim().length < 10) {
    throw new ValidationError('Description must be at least 10 characters long.');
  }
}

function validateConsentPayload(body) {
  requireFields(body, ['candidateId', 'fields']);
  if (!Array.isArray(body.fields) || body.fields.length === 0) {
    throw new ValidationError('Requested fields must be a non-empty array.');
  }
  const validFields = ['annual_ctc', 'fixed_component', 'variable_component', 'stocks_value', 'joining_bonus'];
  const invalid = body.fields.filter(f => !validFields.includes(f));
  if (invalid.length > 0) {
    throw new ValidationError(`Invalid compensation fields requested: ${invalid.join(', ')}`);
  }
}

module.exports = {
  validateEmail,
  validatePassword,
  requireFields,
  validateOfferPayload,
  validateFraudPayload,
  validateConsentPayload,
};
