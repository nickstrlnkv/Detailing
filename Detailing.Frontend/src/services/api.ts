import axios from 'axios';
import type { WorkerRating, CreateWorkerRatingRequest, Notification } from '../types/api';

class ApiService {
  private api;

  constructor() {
    this.api = axios.create({
      baseURL: '/api',
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Add request interceptor to include auth token
    this.api.interceptors.request.use((config) => {
      const token = localStorage.getItem('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    // Add response interceptor to handle auth errors
    this.api.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          localStorage.removeItem('token');
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );
  }

  // Auth API
  async login(credentials: { username: string; password: string }) {
    const response = await this.api.post('/auth/login', credentials);
    return response.data;
  }

  // Report API
  async getRevenueReport(startDate: string, endDate: string) {
    const response = await this.api.get('/report/revenue', {
      params: { startDate, endDate },
    });
    return response.data;
  }

  async getServiceStats(startDate: string, endDate: string) {
    const response = await this.api.get('/report/services', {
      params: { startDate, endDate },
    });
    return response.data;
  }

  async getWorkerStats(startDate: string, endDate: string) {
    const response = await this.api.get('/report/workers', {
      params: { startDate, endDate },
    });
    return response.data;
  }

  async getTimeSeriesData(startDate: string, endDate: string) {
    const response = await this.api.get('/report/timeseries', {
      params: { startDate, endDate },
    });
    return response.data;
  }

  // Client API
  async getClients() {
    const response = await this.api.get('/client');
    return response.data;
  }

  async getClient(id: number) {
    const response = await this.api.get(`/client/${id}`);
    return response.data;
  }

  async createClient(data: any) {
    const response = await this.api.post('/client', data);
    return response.data;
  }

  async updateClient(id: number, data: any) {
    const response = await this.api.put(`/client/${id}`, data);
    return response.data;
  }

  async deleteClient(id: number) {
    const response = await this.api.delete(`/client/${id}`);
    return response.data;
  }

  async getClientVehicles(clientId: number) {
    const response = await this.api.get(`/client/${clientId}/vehicles`);
    return response.data;
  }

  async addClientVehicle(clientId: number, data: any) {
    const response = await this.api.post(`/client/${clientId}/vehicles`, data);
    return response.data;
  }

  async updateClientVehicle(vehicleId: number, data: any) {
    const response = await this.api.put(`/client/vehicles/${vehicleId}`, data);
    return response.data;
  }

  async deleteClientVehicle(vehicleId: number) {
    const response = await this.api.delete(`/client/vehicles/${vehicleId}`);
    return response.data;
  }

  // Service API
  async getServices() {
    const response = await this.api.get('/services');
    return response.data;
  }

  async getService(id: number) {
    const response = await this.api.get(`/services/${id}`);
    return response.data;
  }

  async createService(data: any) {
    const response = await this.api.post('/services', data);
    return response.data;
  }

  async updateService(id: number, data: any) {
    const response = await this.api.put(`/services/${id}`, data);
    return response.data;
  }

  async deleteService(id: number) {
    const response = await this.api.delete(`/services/${id}`);
    return response.data;
  }

  // Order API
  async getOrders() {
    const response = await this.api.get('/order');
    return response.data;
  }

  async getOrder(id: number) {
    const response = await this.api.get(`/order/${id}`);
    return response.data;
  }

  async createOrder(data: any) {
    const response = await this.api.post('/order', data);
    return response.data;
  }

  async updateOrder(id: number, data: any) {
    const response = await this.api.put(`/order/${id}`, data);
    return response.data;
  }

  async updateOrderDetails(id: number, data: any) {
    const response = await this.api.put(`/order/${id}/details`, data);
    return response.data;
  }

  async addInventoryToOrder(id: number, data: any) {
    const response = await this.api.post(`/order/${id}/inventory`, data);
    return response.data;
  }

  async updateOrderWorkers(id: number, workers: {userId: number; commissionPercent: number}[]) {
    const response = await this.api.put(`/order/${id}/workers`, { workers });
    return response.data;
  }

  async addServicesToOrder(id: number, services: {serviceId: number; customPrice?: number}[]) {
    const response = await this.api.post(`/order/${id}/services`, { services });
    return response.data;
  }

  async removeServiceFromOrder(orderId: number, orderServiceId: number) {
    const response = await this.api.delete(`/order/${orderId}/services/${orderServiceId}`);
    return response.data;
  }

  async deleteOrder(id: number) {
    const response = await this.api.delete(`/order/${id}`);
    return response.data;
  }

  // Inventory API
  async getInventoryItems() {
    const response = await this.api.get('/inventory');
    return response.data;
  }

  async getInventoryItem(id: number) {
    const response = await this.api.get(`/inventory/${id}`);
    return response.data;
  }

  async createInventoryItem(data: any) {
    const response = await this.api.post('/inventory', data);
    return response.data;
  }

  async updateInventoryItem(id: number, data: any) {
    const response = await this.api.put(`/inventory/${id}`, data);
    return response.data;
  }

  async deleteInventoryItem(id: number) {
    const response = await this.api.delete(`/inventory/${id}`);
    return response.data;
  }

  // User API
  async getUsers() {
    const response = await this.api.get('/user');
    return response.data;
  }

  async createUser(data: any) {
    const response = await this.api.post('/user', data);
    return response.data;
  }

  async updateUser(id: number, data: any) {
    const response = await this.api.put(`/user/${id}`, data);
    return response.data;
  }

  async deleteUser(id: number) {
    const response = await this.api.delete(`/user/${id}`);
    return response.data;
  }

  async getUserProfileStats(userId: number, dateFrom?: string, dateTo?: string) {
    const response = await this.api.get(`/user/${userId}/profile-stats`, {
      params: { dateFrom, dateTo },
    });
    return response.data;
  }

  // Balance API
  async getBalances() {
    const response = await this.api.get('/balance');
    return response.data;
  }

  async getBalanceTransactions(from?: string, to?: string) {
    const response = await this.api.get('/balance/transactions', {
      params: { from, to },
    });
    return response.data;
  }

  async paySalary(data: any) {
    const response = await this.api.post('/balance/pay-salary', data);
    return response.data;
  }

  async updateBalance(id: number, amount: number) {
    const response = await this.api.put(`/balance/${id}`, amount);
    return response.data;
  }

  async updateAcquiringFee(id: number, feePercent: number) {
    const response = await this.api.put(`/balance/${id}/acquiring-fee`, feePercent);
    return response.data;
  }

  async calculateMonth(data: any) {
    const response = await this.api.post('/balance/calculate-month', data);
    return response.data;
  }

  async resetAllBalances() {
    const response = await this.api.post('/balance/reset-all');
    return response.data;
  }

  // Worker Ratings
  async getWorkerRatings(workerId: number): Promise<WorkerRating[]> {
    const response = await this.api.get(`/workerrating/worker/${workerId}`);
    return response.data;
  }

  async getOrderRatings(orderId: number): Promise<WorkerRating[]> {
    const response = await this.api.get(`/workerrating/order/${orderId}`);
    return response.data;
  }

  async getWorkerAverageRating(workerId: number): Promise<{ averageRating: number }> {
    const response = await this.api.get(`/workerrating/worker/${workerId}/average`);
    return response.data;
  }

  async createWorkerRating(data: CreateWorkerRatingRequest): Promise<WorkerRating> {
    const response = await this.api.post('/workerrating', data);
    return response.data;
  }

  async updateWorkerRating(ratingId: number, data: { rating: number; comment?: string }): Promise<WorkerRating> {
    const response = await this.api.put(`/workerrating/${ratingId}`, data);
    return response.data;
  }

  // Notification API
  async getUserNotifications(userId: number): Promise<Notification[]> {
    const response = await this.api.get(`/notification/user/${userId}`);
    return response.data;
  }

  async getUnreadNotificationsCount(userId: number): Promise<{ unreadCount: number }> {
    const response = await this.api.get(`/notification/user/${userId}/unread-count`);
    return response.data;
  }

  async markNotificationAsRead(notificationId: number) {
    const response = await this.api.put(`/notification/${notificationId}/mark-read`);
    return response.data;
  }

  async markMultipleNotificationsAsRead(notificationIds: number[]) {
    const response = await this.api.put('/notification/mark-multiple-read', { notificationIds });
    return response.data;
  }

  async deleteNotification(notificationId: number) {
    const response = await this.api.delete(`/notification/${notificationId}`);
    return response.data;
  }

  // First-time App Setup API (AllowAnonymous)
  async getAppSetupStatus() {
    const response = await this.api.get('/setup/status');
    return response.data;
  }

  async completeAppSetup(data: any) {
    const response = await this.api.post('/setup/complete', data);
    return response.data;
  }

  // System Settings API
  async getSystemSettings() {
    const response = await this.api.get('/settings');
    return response.data;
  }

  async updateSystemSettings(data: { defaultConsumablesPercent: number; defaultWorkerPercent: number; defaultReservePercent: number }) {
    const response = await this.api.put('/settings', data);
    return response.data;
  }

  // Partners API
  async getPartnerSetupStatus() {
    const response = await this.api.get('/partners/setup-status');
    return response.data;
  }

  async completeInitialPartnerSetup(partners: Array<{ sortOrder: number; displayName: string; username: string; password: string; defaultSharePercent: number }>) {
    const response = await this.api.post('/partners/initial-setup', { partners });
    return response.data;
  }

  async getPartners() {
    const response = await this.api.get('/partners');
    return response.data;
  }

  async updatePartner(id: number, data: { displayName: string; defaultSharePercent: number }) {
    const response = await this.api.put(`/partners/${id}`, data);
    return response.data;
  }

  async payoutPartner(id: number, data: { amount: number; paymentType: number; description?: string }) {
    const response = await this.api.post(`/partners/${id}/payout`, data);
    return response.data;
  }

  async getPartnerTransactions(partnerId?: number, from?: string, to?: string) {
    const response = await this.api.get('/partners/transactions', {
      params: { partnerId, from, to },
    });
    return response.data;
  }

  async getPersonalExpenses(partnerId?: number, onlyPending?: boolean) {
    const response = await this.api.get('/partners/personal-expenses', {
      params: { partnerId, onlyPending },
    });
    return response.data;
  }

  async addPersonalExpense(data: { partnerId: number; amount: number; description?: string; expenseDate?: string }) {
    const response = await this.api.post('/partners/personal-expenses', data);
    return response.data;
  }

  async reimbursePersonalExpense(id: number, data: { paymentType: number; description?: string }) {
    const response = await this.api.post(`/partners/personal-expenses/${id}/reimburse`, data);
    return response.data;
  }

  // Funds API
  async getFunds() {
    const response = await this.api.get('/funds');
    return response.data;
  }

  async getFundTransactions(fundCode?: string, from?: string, to?: string) {
    const response = await this.api.get('/funds/transactions', {
      params: { fundCode, from, to },
    });
    return response.data;
  }

  async spendFromFund(data: { fundCode: string; amount: number; category: string; paymentType?: number; description?: string }) {
    const response = await this.api.post('/funds/spend', data);
    return response.data;
  }

  // Trainings API
  async getTrainings(from?: string, to?: string) {
    const response = await this.api.get('/trainings', {
      params: { from, to },
    });
    return response.data;
  }

  async createTraining(data: { amount: number; paymentType: number; targetCategory: string; description?: string; trainingDate?: string }) {
    const response = await this.api.post('/trainings', data);
    return response.data;
  }

  async deleteTraining(id: number) {
    const response = await this.api.delete(`/trainings/${id}`);
    return response.data;
  }
}

export const apiService = new ApiService();
