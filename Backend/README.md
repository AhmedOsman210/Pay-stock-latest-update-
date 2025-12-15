# PayStock Management System - Backend

A comprehensive inventory and order management system built with Node.js, Express, and MySQL.

## 🚀 Quick Start

### Prerequisites
- Node.js (v16 or higher)
- MySQL Server (v8.0 or higher)
- npm or yarn package manager

### Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   - Copy `.env` file and update database credentials if needed
   - Default configuration connects to local MySQL with empty password

3. **Set up database:**
   ```bash
   npm run setup
   ```
   This will create the database, tables, and insert sample data.

4. **Start the server:**
   ```bash
   # Development mode with auto-reload
   npm run dev

   # Production mode
   npm start
   ```

5. **Test the API:**
   - Health check: http://localhost:3001/api/health
   - Default admin login: `admin@paystock.com` / `admin123`

## 📋 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update profile
- `PUT /api/auth/change-password` - Change password

### Products
- `GET /api/products` - Get all products
- `GET /api/products/:id` - Get single product
- `POST /api/products` - Create product (admin/staff)
- `PUT /api/products/:id` - Update product (admin/staff)
- `PUT /api/products/:id/stock` - Update stock (admin/staff)
- `DELETE /api/products/:id` - Delete product (admin)
- `GET /api/products/alerts/low-stock` - Get low stock alerts

### Orders
- `GET /api/orders` - Get all orders
- `GET /api/orders/:id` - Get single order
- `POST /api/orders` - Create new order
- `PUT /api/orders/:id/status` - Update order status (admin/staff)
- `PUT /api/orders/:id/payment` - Update payment status (admin/staff)
- `GET /api/orders/stats/overview` - Get order statistics (admin/staff)

## 🔧 Database Schema

The system includes the following tables:
- **users** - User accounts and authentication
- **categories** - Product categories
- **products** - Product inventory
- **orders** - Customer orders
- **order_items** - Individual items in orders
- **stock_movements** - Stock change tracking

## 🛡️ Security Features

- JWT-based authentication
- Role-based access control (admin, staff, customer)
- Password hashing with bcrypt
- Input validation and sanitization
- CORS protection

## 🔍 Testing

Create test users:
```bash
npm run create-user
```

Test registration endpoint:
```bash
node test-registration.js
```

## 📁 Project Structure

```
Backend/
├── config/
│   └── database.js          # Database connection
├── middleware/
│   └── auth.js              # Authentication middleware
├── models/
│   ├── User.js              # User model
│   ├── Product.js           # Product model
│   └── Order.js             # Order model
├── routes/
│   ├── auth.js              # Authentication routes
│   ├── products.js          # Product routes
│   └── orders.js            # Order routes
├── app.js                   # Main application
├── setup.js                 # Database setup script
├── database_schema.sql      # Database schema
└── package.json             # Dependencies
```

## 🐛 Troubleshooting

### Database Connection Issues
1. Ensure MySQL server is running
2. Check database credentials in `.env`
3. Verify database name is `paystock_db`

### Permission Errors
- Make sure user has proper role (admin/staff) for restricted endpoints
- Check JWT token is included in Authorization header

### Port Conflicts
- Default port is 3001, change PORT in `.env` if needed

## 📝 Environment Variables

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=paystock_db
JWT_SECRET=your_jwt_secret_key_change_me
JWT_EXPIRES_IN=1h
PORT=3001
```

## 🚀 Production Deployment

1. Set `NODE_ENV=production`
2. Use a strong JWT secret
3. Configure proper database credentials
4. Set up SSL/HTTPS
5. Use a process manager like PM2
