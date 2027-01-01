const DEFAULT_API_BASE_URL = 'http://localhost:5000/api';

const buildHeaders = (token) => {
  const headers = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
};

const handleResponse = async (response) => {
  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok || (payload && payload.success === false)) {
    const message =
      (payload && payload.message) || `Request failed with status ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return payload;
};

/**
 * GET /api/transactions?month=YYYY-MM&categoryId=...&startDate=...&endDate=...
 */
export const fetchTransactions = async ({
  baseUrl = DEFAULT_API_BASE_URL,
  token,
  month,
  categoryId,
  startDate,
  endDate,
} = {}) => {
  const params = new URLSearchParams();
  if (month) params.append('month', month);
  if (categoryId) params.append('categoryId', categoryId);
  if (startDate) params.append('startDate', startDate);
  if (endDate) params.append('endDate', endDate);

  const query = params.toString();
  const url = `${baseUrl}/transactions${query ? `?${query}` : ''}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: buildHeaders(token),
  });
  return handleResponse(response);
};

/**
 * GET /api/transactions/:id
 */
export const fetchTransactionById = async ({
  baseUrl = DEFAULT_API_BASE_URL,
  token,
  id,
} = {}) => {
  const response = await fetch(`${baseUrl}/transactions/${encodeURIComponent(id)}`, {
    method: 'GET',
    headers: buildHeaders(token),
  });
  return handleResponse(response);
};

/**
 * POST /api/transactions
 */
export const createTransaction = async ({
  baseUrl = DEFAULT_API_BASE_URL,
  token,
  transaction,
} = {}) => {
  const response = await fetch(`${baseUrl}/transactions`, {
    method: 'POST',
    headers: buildHeaders(token),
    body: JSON.stringify(transaction),
  });
  return handleResponse(response);
};

/**
 * PUT /api/transactions/:id
 */
export const updateTransaction = async ({
  baseUrl = DEFAULT_API_BASE_URL,
  token,
  id,
  updates,
} = {}) => {
  const response = await fetch(`${baseUrl}/transactions/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: buildHeaders(token),
    body: JSON.stringify(updates),
  });
  return handleResponse(response);
};

/**
 * DELETE /api/transactions/:id
 */
export const deleteTransaction = async ({
  baseUrl = DEFAULT_API_BASE_URL,
  token,
  id,
} = {}) => {
  const response = await fetch(`${baseUrl}/transactions/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: buildHeaders(token),
  });
  return handleResponse(response);
};
