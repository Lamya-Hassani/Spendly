const API_URL = process.env.EXPO_PUBLIC_API_URL;

const request = async (path, token, options = {}) => {
  if (!API_URL) {
    throw new Error('Set EXPO_PUBLIC_API_URL to the backend URL.');
  }
  if (!token) {
    throw new Error('Please log in to manage categories and budgets.');
  }

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: options.method || 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(options.body ? { body: JSON.stringify(options.body) } : {}),
    });
  } catch {
    throw new Error('Cannot reach the server. Check your connection and try again.');
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error('The server returned an invalid response.');
  }

  if (!response.ok || !payload.success) {
    throw new Error(payload.message || `Request failed with status ${response.status}`);
  }
  return payload.data;
};

const queryString = (filters = {}) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      params.append(key, String(value));
    }
  });
  const query = params.toString();
  return query ? `?${query}` : '';
};

export const fetchCategories = (token) =>
  request('/api/categories', token);

export const createCategory = (token, category) =>
  request('/api/categories', token, { method: 'POST', body: category });

export const updateCategory = (token, id, updates) =>
  request(`/api/categories/${encodeURIComponent(id)}`, token, {
    method: 'PUT',
    body: updates,
  });

export const deleteCategory = (token, id) =>
  request(`/api/categories/${encodeURIComponent(id)}`, token, {
    method: 'DELETE',
  });

export const fetchBudgets = (token, filters) =>
  request(`/api/budgets${queryString(filters)}`, token);

export const createBudget = (token, budget) =>
  request('/api/budgets', token, { method: 'POST', body: budget });

export const updateBudget = (token, id, updates) =>
  request(`/api/budgets/${encodeURIComponent(id)}`, token, {
    method: 'PUT',
    body: updates,
  });

export const deleteBudget = (token, id) =>
  request(`/api/budgets/${encodeURIComponent(id)}`, token, {
    method: 'DELETE',
  });

export const fetchMonthlyTransactions = (token, month) =>
  request(`/api/transactions${queryString({ month })}`, token);
