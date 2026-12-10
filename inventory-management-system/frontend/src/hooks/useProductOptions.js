import api from '../services/api';
import useFetch from './useFetch';

// Loads every product (name order) for dropdowns in forms and filters.
export default function useProductOptions() {
  const { data, reload } = useFetch(() => api.get('/products', { params: { limit: 1000, sortBy: 'name', order: 'asc' } }), []);
  return { products: data?.data || [], reloadProducts: reload };
}
