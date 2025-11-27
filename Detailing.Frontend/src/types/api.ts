// API Response Types
export interface ApiResponse<T> {
  data: T;
  message?: string;
  success: boolean;
}

// Auth Types
export interface LoginRequest {
  username: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  username: string;
  role: string;
}

// Report Types
export interface RevenueReport {
  totalRevenue: number;
  totalProfit: number;
  totalOrders: number;
  startDate: string;
  endDate: string;
}

export interface ServiceStats {
  serviceName: string;
  ordersCount: number;
  totalRevenue: number;
}

export interface WorkerStats {
  userId: number;
  username: string;
  name?: string;
  role: string;
  ordersCompleted: number;
  totalEarned: number;
  averageEarningPerOrder: number;
}

export interface TimeSeriesDataPoint {
  date: string;
  revenue: number;
  profit: number;
}

// Client Source Enum
export enum ClientSource {
  Instagram = 1,
  Telegram = 2,
  VK = 3,
  TwoGIS = 4,
  YandexMaps = 5,
  Avito = 6,
  Friend = 7,
  Other = 8,
}

// Client Vehicle Types
export interface ClientVehicle {
  id: number;
  clientId: number;
  carManufacturer?: string;
  carModel?: string;
  carColor?: string;
  vehicleRegistrationPlate?: string;
  isPrimary: boolean;
  createdAt: string;
}

export interface CreateClientVehicleRequest {
  carManufacturer?: string;
  carModel?: string;
  carColor?: string;
  vehicleRegistrationPlate?: string;
  isPrimary?: boolean;
}

// Client Types
export interface Client {
  id: number;
  name: string;
  phoneNumber?: string;
  carManufacturer?: string;
  carModel?: string;
  carColor?: string;
  vehicleRegistrationPlate?: string;
  source?: ClientSource;
  createdAt: string;
  vehicles?: ClientVehicle[];
}

export interface CreateClientRequest {
  name: string;
  phoneNumber?: string;
  carManufacturer?: string;
  carModel?: string;
  carColor?: string;
  vehicleRegistrationPlate?: string;
  source?: ClientSource;
  additionalVehicles?: CreateClientVehicleRequest[];
}

export interface UpdateClientRequest extends Partial<CreateClientRequest> {
  id: number;
}

// Service Types
export interface Service {
  id: number;
  name: string;
  basePrice: number;
  createdAt: string;
}

export interface CreateServiceRequest {
  name: string;
  basePrice: number;
}

export interface UpdateServiceRequest extends Partial<CreateServiceRequest> {
  id: number;
}

// Order Types
export interface OrderWorker {
  id: number;
  userId: number;
  username: string;
  name?: string;
  commissionPercent?: number;
  earnedAmount?: number;
  paymentType?: string; // "Percent" или "Fixed"
  fixedAmount?: number;
}

export interface OrderServiceDetail {
  id: number;
  serviceId: number;
  serviceName: string;
  customPrice: number;
}

export interface OrderInventoryUsageDetail {
  id: number;
  inventoryItemId: number;
  inventoryItemName: string;
  quantityUsed: number;
  unit: string;
  costPrice: number;
}

export interface Order {
  id: number;
  clientId: number;
  vehicleId?: number;
  clientName: string;
  clientPhone?: string;
  carManufacturer?: string;
  carModel?: string;
  carColor?: string;
  vehicleRegistrationPlate?: string;
  orderDate: string;
  completedAt?: string;
  totalAmount: number;
  totalCost: number;
  profit: number;
  workerSalary: number;
  paymentType?: string;
  acquiringFee?: number;
  overheadAmount?: number;
  manualConsumablesCost?: number;
  status: OrderStatus;
  workers: OrderWorker[];
  services: OrderServiceDetail[];
  inventoryUsages: OrderInventoryUsageDetail[];
  client?: Client;
  vehicle?: ClientVehicle;
}

export enum OrderStatus {
  Created = 'Created',
  InGarage = 'InGarage',
  InProgress = 'InProgress',
  Done = 'Done',
  Taken = 'Taken'
}

export interface CreateOrderRequest {
  clientId: number;
  vehicleId?: number;
  services: Array<{
    serviceId: number;
    customPrice: number;
  }>;
  inventoryItems?: Array<{
    inventoryItemId: number;
    quantityUsed: number;
  }>;
  workers?: Array<{
    userId: number;
    commissionPercent: number;
  }>;
  overheadAmount?: number;
}

export interface UpdateOrderRequest {
  id: number;
  status?: OrderStatus;
  services?: Array<{
    serviceId: number;
    customPrice: number;
  }>;
  inventoryItems?: Array<{
    inventoryItemId: number;
    quantityUsed: number;
  }>;
  workers?: Array<{
    userId: number;
    commissionPercent: number;
  }>;
}

// Inventory Types
export interface InventoryItem {
  id: number;
  name: string;
  quantity: number;
  unit: string;
  costPrice: number;
  paymentType?: string;
  createdAt: string;
}

export interface CreateInventoryItemRequest {
  name: string;
  quantity: number;
  unit: string;
  costPrice: number;
  paymentType?: string;
}

export interface UpdateInventoryItemRequest extends Partial<CreateInventoryItemRequest> {
  id: number;
}

// User Types
export interface User {
  id: number;
  username: string;
  name?: string;
  role: UserRole;
  commissionPercent?: number;
  balance?: number;
  createdAt: string;
}

export interface UserOrder {
  orderId: number;
  clientName: string;
  status: string;
  carInfo?: string;
  vehicleRegistrationPlate?: string;
  orderDate: string;
  earnedAmount: number;
  services: string[];
}

export interface WorkerRating {
  id: number;
  orderId: number;
  workerId: number;
  rating: number;
  comment?: string;
  createdAt: string;
}

export interface Notification {
  id: number;
  userId: number;
  orderId?: number;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface CreateNotificationRequest {
  userId: number;
  orderId?: number;
  title: string;
  message: string;
}

export interface CreateWorkerRatingRequest {
  orderId: number;
  workerId: number;
  rating: number;
  comment?: string;
}

export interface UserProfileStats {
  userId: number;
  username: string;
  name?: string;
  role: string;
  commissionPercent?: number;
  totalOrders: number;
  totalEarned: number;
  orders: UserOrder[];
}

export enum UserRole {
  Owner = 'Owner',
  Admin = 'Admin',
  Accountant = 'Accountant',
  Worker = 'Worker'
}

export interface CreateUserRequest {
  username: string;
  name?: string;
  password: string;
  role: UserRole;
  commissionPercent?: number;
}

export interface UpdateUserRequest {
  id: number;
  commissionPercent?: number;
  username?: string;
  password?: string;
  role?: UserRole;
}

// Balance Types
export enum PaymentType {
  BankTerminal = 1,
  Cash = 2,
  Card = 3
}

export interface Balance {
  id: number;
  paymentType: string;
  amount: number;
  acquiringFeePercent: number;
  updatedAt: string;
}

export interface BalanceTransaction {
  id: number;
  balanceId: number;
  paymentType: string;
  amount: number;
  transactionType: string;
  description?: string;
  userId?: number;
  username?: string;
  name?: string;
  orderId?: number;
  createdAt: string;
}

export interface PaySalaryRequest {
  userId: number;
  amount: number;
  paymentType: PaymentType;
  description?: string;
}

export interface BalanceSource {
  paymentType: PaymentType;
  amount: number;
}

export interface CalculateMonthRequest {
  paymentType?: PaymentType; // Для обратной совместимости
  balanceSources?: BalanceSource[]; // Новый способ - список счетов с суммами
  description?: string;
  resetBalancesAfterPayment?: boolean;
}

export interface SalaryPaymentDetail {
  userId: number;
  username: string;
  name?: string;
  amount: number;
  paymentType?: string; // Тип счета, с которого была выплата
  success: boolean;
  errorMessage?: string;
}

export interface CalculateMonthResult {
  totalWorkersPaid: number;
  totalAmountPaid: number;
  payments: SalaryPaymentDetail[];
  balancesReset: boolean;
}