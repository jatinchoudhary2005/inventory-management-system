import axios from 'axios';

// The API URL comes from the VITE_API_URL environment variable (see .env.example).
// Never hardcode localhost in components - always use this shared instance.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 20000,
});

// Success: return only the response body ({ success, message, data, pagination... }).
// Failure: throw a plain Error with a friendly message that pages can show in a toast.
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    let message = 'Something went wrong. Please try again.';
    if (error.response?.data?.message) {
      message = error.response.data.message;
    } else if (error.code === 'ECONNABORTED') {
      message = 'The request timed out. Please try again.';
    } else if (error.request) {
      message = 'Cannot reach the server. Please check that the backend is running.';
    }
    const err = new Error(message);
    err.status = error.response?.status;
    return Promise.reject(err);
  }
);

export default api;
