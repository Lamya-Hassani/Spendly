import AsyncStorage from '@react-native-async-storage/async-storage';
import { mockCategories, mockMonthly, mockTransactions } from './statisticsMock';

// Example in mobile/.env:  EXPO_PUBLIC_API_URL=http://192.168.1.20:5001
// Without it, the screens use mock data.
const API_URL = process.env.EXPO_PUBLIC_API_URL;
export const usesMockData = !API_URL;

const TIMEOUT_MS = 10000;
// To agree with the auth module: the key under which login stores the JWT
const TOKEN_KEY = 'token';

const request = async (path, token) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${API_URL}${path}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      signal: controller.signal,
    });
    return { status: response.status, body: await response.json() };
  } catch (error) {
    throw new Error('Cannot reach the server. Check your connection and try again.');
  } finally {
    clearTimeout(timer);
  }
};

const getToken = async () => {
  const token = await AsyncStorage.getItem(TOKEN_KEY);
  if (token || !__DEV__) return token;
  // Development only: demo session from backend/dev/startStatisticsDev.js
  const { body } = await request('/dev/token');
  return body.token;
};

const getData = async (path) => {
  const { status, body } = await request(path, await getToken());
  if (status === 401) throw new Error('Your session has expired. Please log in again.');
  if (!body.success) throw new Error(body.message || 'Something went wrong');
  return body.data;
};

export const fetchMonthlyStatistics = async (month) =>
  usesMockData ? mockMonthly(month) : getData(`/api/statistics/monthly?month=${month}`);

export const fetchCategoryStatistics = async (month) =>
  usesMockData ? mockCategories(month) : getData(`/api/statistics/categories?month=${month}`);

export const fetchRecentTransactions = async (month, limit = 5) => {
  const transactions = usesMockData
    ? mockTransactions(month)
    : await getData(`/api/transactions?month=${month}`);
  return transactions.slice(0, limit);
};
