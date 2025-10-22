# Balance System Documentation

## Overview
This document describes the balance management system implemented for the detailing center application.

## Features

### 1. Payment Types
The system supports three payment types:
- **BankTerminal** (1) - Банковский терминал
- **Cash** (2) - Наличные
- **Card** (3) - Карта

### 2. Balance Tracking
- **Balance Table**: Tracks the current balance for each payment type
- **BalanceTransaction Table**: Records all transactions (income, expenses, salary payments)
- **User Balance**: Each user has a balance field that accumulates their earnings

### 3. Database Schema

#### Balance Table
```sql
CREATE TABLE balance (
    id SERIAL PRIMARY KEY,
    payment_type VARCHAR(50) NOT NULL,
    amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    updated_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()
);
```

#### BalanceTransaction Table
```sql
CREATE TABLE balance_transaction (
    id SERIAL PRIMARY KEY,
    balance_id INTEGER NOT NULL REFERENCES balance(id) ON DELETE CASCADE,
    payment_type VARCHAR(50) NOT NULL,
    amount NUMERIC(12, 2) NOT NULL,
    transaction_type VARCHAR(50) NOT NULL, -- 'Income', 'Expense', 'SalaryPayment'
    description TEXT,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    order_id INTEGER REFERENCES orders(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()
);
```

#### Users Table Update
```sql
ALTER TABLE users ADD COLUMN balance NUMERIC(12, 2) DEFAULT 0;
```

### 4. Workflow

#### Order Completion
When an order is completed:
1. The system calculates gross profit: `total_amount - total_cost`
2. For each worker on the order:
   - Calculate earned amount: `gross_profit * (commission_percent / 100)`
   - Add earned amount to the worker's balance
   - Record in `orderworkers.earned_amount`
3. Calculate net profit: `gross_profit - total_commissions`

#### Salary Payment
When paying salary to an employee:
1. Check if user has sufficient balance
2. Check if the selected payment type has sufficient funds
3. Deduct amount from both user balance and payment type balance
4. Create a `BalanceTransaction` record with type "SalaryPayment"

### 5. API Endpoints

#### Balance Controller
- `GET /api/balance` - Get all balances by payment type
- `GET /api/balance/transactions?from=&to=` - Get transaction history with optional date filter
- `POST /api/balance/pay-salary` - Pay salary to an employee
  ```json
  {
    "userId": 1,
    "amount": 5000,
    "paymentType": 2,
    "description": "Salary payment"
  }
  ```
- `PUT /api/balance/{id}` - Update balance amount

### 6. Frontend Pages

#### Expenses Page (`/expenses`)
Features:
- Display total balance across all payment types
- Show individual balances for each payment type (Bank Terminal, Cash, Card)
- Transaction history with filtering by date range
- Pay salary modal for employee payments
- Transaction types: Income (green), Expense (yellow), Salary Payment (red)

#### Settings Page Updates
- Added "Balance" column to users table
- Shows current balance for each employee

#### User Profile Page Updates
- Added "Current Balance" card showing employee's accumulated earnings
- Displays alongside "Total Orders" and "Total Earned"

### 7. Installation

1. Run the migration script:
```bash
psql -U your_username -d your_database -f Detailing.Core/Migrations/add_balance_system.sql
```

2. The script will:
   - Add `balance` column to `users` table
   - Create `balance` table
   - Create `balance_transaction` table
   - Initialize balance records for each payment type
   - Create necessary indexes

### 8. Usage Examples

#### Viewing Balances
Navigate to `/expenses` to see:
- Total balance across all payment types
- Individual balances for Bank Terminal, Cash, and Card
- Recent transactions

#### Paying Salary
1. Go to `/expenses`
2. Click "Выплатить зарплату" (Pay Salary)
3. Select employee (only employees with balance > 0 are shown)
4. Enter amount
5. Select payment type
6. Add optional description
7. Confirm payment

#### Checking Employee Balance
- **Admin View**: Go to `/settings` to see all employees and their balances
- **Employee Profile**: Go to `/user-profile/{id}` to see detailed stats including current balance

### 9. Business Logic

#### Commission Calculation
- Workers receive a percentage of the **gross profit** (not revenue)
- Gross profit = Total Amount - Total Cost (inventory used)
- Each worker's commission is based on their `commission_percent` setting
- The system automatically adds earnings to worker balance when order is marked as "Done"

#### Salary Payment Rules
- Can only pay salary up to the employee's current balance
- Payment type must have sufficient funds
- Both employee balance and payment type balance are reduced
- Transaction is recorded for audit trail

### 10. Security Considerations
- All balance endpoints require authentication
- Only authenticated users can access balance information
- Salary payments create immutable transaction records
- All operations are wrapped in database transactions for consistency

### 11. Future Enhancements
Potential improvements:
- Add balance adjustment functionality for corrections
- Implement balance reports and analytics
- Add notifications for low balance warnings
- Support for partial salary payments
- Export transaction history to Excel/PDF
- Multi-currency support
