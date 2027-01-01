-- MGM ISP Management System - MySQL Schema
-- Database: mgm_isp

CREATE DATABASE IF NOT EXISTS mgm_isp CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE mgm_isp;

-- ===================== STAFF & USERS =====================
CREATE TABLE staff (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  gender ENUM('Male','Female','Other') DEFAULT 'Male',
  phone VARCHAR(30),
  department VARCHAR(50),
  position VARCHAR(50),
  level VARCHAR(30) DEFAULT 'Staff',
  status ENUM('Active','Inactive') DEFAULT 'Active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL DEFAULT 'password123',
  staff_id INT,
  role ENUM('Admin','Accountant','Technician','Staff') DEFAULT 'Staff',
  status ENUM('Active','Inactive') DEFAULT 'Active',
  last_login DATETIME,
  FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE SET NULL
);

-- ===================== CUSTOMERS =====================
CREATE TABLE customers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  name VARCHAR(150) NOT NULL,
  gender ENUM('Male','Female','Other','Business','Organization') DEFAULT 'Male',
  phone VARCHAR(30),
  email VARCHAR(100),
  address TEXT,
  type ENUM('Individual','Business','Organization') DEFAULT 'Individual',
  status ENUM('Active','Inactive','Suspended','Pending') DEFAULT 'Active',
  register_date DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ===================== PACKAGES =====================
CREATE TABLE packages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  type ENUM('Home','Business','VIP') DEFAULT 'Home',
  speed VARCHAR(30),
  price DECIMAL(10,2) NOT NULL DEFAULT 0,
  duration VARCHAR(30) DEFAULT '1 Month',
  status ENUM('Active','Inactive','Promotion') DEFAULT 'Active'
);

-- ===================== SUBSCRIPTIONS =====================
CREATE TABLE subscriptions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  customer_id INT,
  package_id INT,
  start_date DATE,
  end_date DATE,
  status ENUM('Active','Expired','Cancelled','Pending') DEFAULT 'Active',
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
  FOREIGN KEY (package_id) REFERENCES packages(id) ON DELETE SET NULL
);

-- ===================== INSTALLATIONS =====================
CREATE TABLE installations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  customer_id INT,
  install_date DATE,
  address TEXT,
  technician VARCHAR(100),
  status ENUM('Scheduled','In Progress','Completed','Cancelled') DEFAULT 'Scheduled',
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL
);

-- ===================== NETWORKS & ROUTERS =====================
CREATE TABLE networks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  type VARCHAR(50) DEFAULT 'Fiber',
  location VARCHAR(100),
  status ENUM('Online','Offline','Maintenance') DEFAULT 'Online'
);

CREATE TABLE routers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  model VARCHAR(50),
  ip VARCHAR(45),
  network_id INT,
  status ENUM('Online','Offline') DEFAULT 'Online',
  FOREIGN KEY (network_id) REFERENCES networks(id) ON DELETE SET NULL
);

-- ===================== MONITORING =====================
CREATE TABLE monitoring (
  id INT AUTO_INCREMENT PRIMARY KEY,
  recorded_at DATETIME,
  network_id INT,
  download VARCHAR(30),
  upload VARCHAR(30),
  connection_status VARCHAR(30),
  signal_strength VARCHAR(30),
  latency VARCHAR(30),
  packet_loss VARCHAR(30),
  FOREIGN KEY (network_id) REFERENCES networks(id) ON DELETE SET NULL
);

-- ===================== COMPLAINTS / SUPPORT =====================
CREATE TABLE complaints (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  customer_id INT,
  type VARCHAR(50),
  complaint_date DATE,
  description TEXT,
  status ENUM('Open','In Progress','Resolved','Closed') DEFAULT 'Open',
  staff_assigned VARCHAR(100),
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL
);

-- ===================== PAYMENTS =====================
CREATE TABLE payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  customer_id INT,
  subscription_id INT,
  payment_date DATE,
  amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  method VARCHAR(30),
  status ENUM('Paid','Pending','Failed') DEFAULT 'Pending',
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
  FOREIGN KEY (subscription_id) REFERENCES subscriptions(id) ON DELETE SET NULL
);

-- ===================== INVOICES =====================
CREATE TABLE invoices (
  id INT AUTO_INCREMENT PRIMARY KEY,
  number VARCHAR(30) NOT NULL UNIQUE,
  customer_id INT,
  invoice_date DATE,
  due_date DATE,
  total DECIMAL(10,2) NOT NULL DEFAULT 0,
  status ENUM('Paid','Pending','Overdue','Cancelled') DEFAULT 'Pending',
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL
);

-- ===================== PROMOTIONS =====================
CREATE TABLE promotions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  name VARCHAR(100) NOT NULL,
  type ENUM('Percentage','Fixed') DEFAULT 'Percentage',
  value VARCHAR(20),
  start_date DATE,
  end_date DATE,
  status ENUM('Active','Expired','Inactive') DEFAULT 'Active'
);

-- ===================== SEED DATA =====================

INSERT INTO staff (code, name, gender, phone, department, position, level, status) VALUES
('STF-001', 'Admin User', 'Male', '012 111 111', 'IT', 'Manager', 'Manager', 'Active'),
('STF-002', 'Sok Vannak', 'Male', '012 222 222', 'Technical', 'Technician', 'Staff', 'Active'),
('STF-003', 'Chan Dara', 'Female', '012 333 333', 'Finance', 'Accountant', 'Staff', 'Active'),
('STF-004', 'Maly Kim', 'Female', '012 444 444', 'Customer Service', 'Customer Service', 'Staff', 'Inactive');

INSERT INTO users (username, password, staff_id, role, status, last_login) VALUES
('admin', 'admin123', 1, 'Admin', 'Active', '2026-09-22 08:30:00'),
('finance', 'finance123', 3, 'Accountant', 'Active', '2026-09-22 09:12:00'),
('tech', 'tech123', 2, 'Technician', 'Active', '2026-09-22 08:55:00');

INSERT INTO customers (code, name, gender, phone, email, address, type, status, register_date) VALUES
('CUS-0001', 'Sok Dara', 'Male', '012 345 678', 'sokdara@gmail.com', 'Phnom Penh', 'Individual', 'Active', '2026-01-10'),
('CUS-0002', 'MGM Coffee Co.', 'Business', '011 222 333', 'info@mgmcoffee.com', 'Sen Sok, Phnom Penh', 'Business', 'Active', '2026-02-15'),
('CUS-0003', 'Chantha Kim', 'Female', '097 444 555', 'chantha@gmail.com', 'Kandal', 'Individual', 'Suspended', '2026-03-02'),
('CUS-0004', 'Royal Office', 'Organization', '023 888 999', 'admin@royaloffice.com', 'Chamkarmon', 'Organization', 'Active', '2026-04-12');

INSERT INTO packages (code, name, type, speed, price, duration, status) VALUES
('PKG-50', 'Home 50 Mbps', 'Home', '50 Mbps', 18.00, '1 Month', 'Active'),
('PKG-100', 'Home 100 Mbps', 'Home', '100 Mbps', 25.00, '1 Month', 'Active'),
('PKG-200', 'Business 200 Mbps', 'Business', '200 Mbps', 45.00, '1 Month', 'Active'),
('PKG-VIP', 'VIP 500 Mbps', 'VIP', '500 Mbps', 80.00, '1 Month', 'Promotion');

INSERT INTO subscriptions (code, customer_id, package_id, start_date, end_date, status) VALUES
('SUB-0001', 1, 2, '2026-08-01', '2026-09-30', 'Active'),
('SUB-0002', 2, 3, '2026-08-10', '2026-09-30', 'Active'),
('SUB-0003', 3, 1, '2026-06-01', '2026-07-31', 'Expired'),
('SUB-0004', 4, 4, '2026-09-01', '2026-09-30', 'Active');

INSERT INTO installations (code, customer_id, install_date, address, technician, status) VALUES
('INS-0001', 1, '2026-01-11', 'Phnom Penh', 'Vannak', 'Completed'),
('INS-0002', 2, '2026-02-16', 'Sen Sok', 'Dara Tech', 'Completed'),
('INS-0003', 4, '2026-09-25', 'Chamkarmon', 'Vannak', 'Scheduled');

INSERT INTO networks (code, name, type, location, status) VALUES
('NET-001', 'PP Central Network', 'Fiber', 'Phnom Penh', 'Online'),
('NET-002', 'Kandal Network', 'Fiber', 'Kandal', 'Online'),
('NET-003', 'Sen Sok Network', 'Fiber', 'Sen Sok', 'Maintenance');

INSERT INTO routers (code, name, model, ip, network_id, status) VALUES
('RTR-001', 'MGM Router Central', 'Huawei', '10.0.0.1', 1, 'Online'),
('RTR-002', 'MGM Router Kandal', 'Huawei', '10.0.1.1', 2, 'Online'),
('RTR-003', 'MGM Router Sen Sok', 'ZTE', '10.0.2.1', 3, 'Offline');

INSERT INTO monitoring (recorded_at, network_id, download, upload, connection_status, signal_strength, latency, packet_loss) VALUES
('2026-09-22 17:30:00', 1, '78 Mbps', '31 Mbps', 'Connected', '-18 dBm', '12 ms', '0.1%'),
('2026-09-22 17:25:00', 2, '45 Mbps', '20 Mbps', 'Connected', '-21 dBm', '19 ms', '0.2%'),
('2026-09-22 17:20:00', 3, '0 Mbps', '0 Mbps', 'Disconnected', '—', '—', '100%');

INSERT INTO complaints (code, customer_id, type, complaint_date, description, status, staff_assigned) VALUES
('CMP-0001', 3, 'Slow Internet', '2026-09-20', 'Internet speed is slow at night.', 'Open', 'Customer Service'),
('CMP-0002', 2, 'Payment', '2026-09-18', 'Payment status needs checking.', 'Resolved', 'Finance'),
('CMP-0003', 1, 'No Internet', '2026-09-21', 'Connection stopped for 20 minutes.', 'In Progress', 'Technical');

INSERT INTO payments (code, customer_id, subscription_id, payment_date, amount, method, status) VALUES
('PAY-0001', 1, 1, '2026-09-01', 25.00, 'ABA', 'Paid'),
('PAY-0002', 2, 2, '2026-09-02', 45.00, 'ACLEDA', 'Paid'),
('PAY-0003', 3, 3, '2026-09-05', 18.00, 'Cash', 'Pending'),
('PAY-0004', 4, 4, '2026-09-03', 80.00, 'Wing', 'Paid');

INSERT INTO invoices (number, customer_id, invoice_date, due_date, total, status) VALUES
('INV-2026-0001', 1, '2026-09-01', '2026-09-10', 25.00, 'Paid'),
('INV-2026-0002', 2, '2026-09-02', '2026-09-10', 45.00, 'Paid'),
('INV-2026-0003', 3, '2026-09-05', '2026-09-15', 18.00, 'Overdue'),
('INV-2026-0004', 4, '2026-09-03', '2026-09-10', 80.00, 'Paid');

INSERT INTO promotions (code, name, type, value, start_date, end_date, status) VALUES
('PROMO-001', 'New Customer 10%', 'Percentage', '10%', '2026-09-01', '2026-09-30', 'Active'),
('PROMO-002', 'VIP Month', 'Fixed', '$5', '2026-09-10', '2026-10-10', 'Active'),
('PROMO-003', 'Old Promotion', 'Percentage', '15%', '2026-06-01', '2026-07-31', 'Expired');
