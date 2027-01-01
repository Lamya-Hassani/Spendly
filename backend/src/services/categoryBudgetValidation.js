const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;
const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

const isValidObjectId = (value) =>
  typeof value === 'string' && OBJECT_ID_PATTERN.test(value);

const isValidMonth = (value) =>
  typeof value === 'string' &&
  MONTH_PATTERN.test(value) &&
  Number(value.slice(0, 4)) > 0;

const validateFields = (input, allowedFields) => {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return 'Request body must be an object';
  }

  const unexpectedField = Object.keys(input).find(
    (field) => !allowedFields.includes(field)
  );
  return unexpectedField ? `Unexpected field: ${unexpectedField}` : null;
};

const validateCategory = (input, partial = false) => {
  const allowedFields = ['name', 'color', 'icon'];
  const bodyError = validateFields(input, allowedFields);
  if (bodyError) {
    return { error: bodyError };
  }

  if (partial && allowedFields.every((field) => input[field] === undefined)) {
    return { error: 'At least one category field is required' };
  }

  const data = {};
  if (input.name !== undefined) {
    if (typeof input.name !== 'string' || !input.name.trim()) {
      return { error: 'name must be a non-empty string' };
    }
    if (input.name.trim().length > 50) {
      return { error: 'name cannot exceed 50 characters' };
    }
    data.name = input.name.trim();
  } else if (!partial) {
    return { error: 'name is required' };
  }

  if (input.color !== undefined) {
    if (
      typeof input.color !== 'string' ||
      !/^#[0-9a-fA-F]{6}$/.test(input.color)
    ) {
      return { error: 'color must be a 6-digit hex color' };
    }
    data.color = input.color;
  }

  if (input.icon !== undefined) {
    if (typeof input.icon !== 'string' || input.icon.trim().length > 50) {
      return { error: 'icon must be a string of at most 50 characters' };
    }
    data.icon = input.icon.trim();
  }

  return { data };
};

const validateBudget = (input, partial = false) => {
  const allowedFields = ['categoryId', 'month', 'limitMinor', 'currency'];
  const bodyError = validateFields(input, allowedFields);
  if (bodyError) {
    return { error: bodyError };
  }

  if (
    partial &&
    allowedFields.every((field) => input[field] === undefined)
  ) {
    return { error: 'At least one budget field is required' };
  }

  const data = {};
  if (input.categoryId !== undefined) {
    if (input.categoryId !== null && !isValidObjectId(input.categoryId)) {
      return { error: 'categoryId must be a valid category ID or null' };
    }
    data.categoryId = input.categoryId;
  }

  if (input.month !== undefined) {
    if (!isValidMonth(input.month)) {
      return { error: 'month must use YYYY-MM format' };
    }
    data.month = input.month;
  } else if (!partial) {
    return { error: 'month is required' };
  }

  if (input.limitMinor !== undefined) {
    if (!Number.isInteger(input.limitMinor) || input.limitMinor < 1) {
      return { error: 'limitMinor must be a positive integer in centimes' };
    }
    data.limitMinor = input.limitMinor;
  } else if (!partial) {
    return { error: 'limitMinor is required' };
  }

  if (input.currency !== undefined) {
    if (
      typeof input.currency !== 'string' ||
      !/^[A-Za-z]{3}$/.test(input.currency.trim())
    ) {
      return { error: 'currency must be a 3-letter ISO code' };
    }
    data.currency = input.currency.trim().toUpperCase();
  }

  return { data };
};

module.exports = {
  isValidMonth,
  isValidObjectId,
  validateBudget,
  validateCategory,
};
