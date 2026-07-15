-- Database Schema for iQBAL DAiRY FARM Management System
-- This schema represents a relational structure suitable for MySQL, PostgreSQL, or Supabase.

-- 1. Users & Authentication
CREATE TABLE users (
    id VARCHAR(50) PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL,
    permissions JSON
);

-- 2. Animals
CREATE TABLE animals (
    id VARCHAR(50) PRIMARY KEY,
    tagNumber VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(100),
    type VARCHAR(50), -- Cow, Buffalo, etc.
    breed VARCHAR(50),
    gender VARCHAR(10),
    dob DATE,
    purchaseDate DATE,
    purchasePrice DECIMAL(12, 2),
    status VARCHAR(20), -- Active, Sold, Deceased
    sectionNo VARCHAR(50),
    weight DECIMAL(10, 2),
    lastMilkingDate DATE,
    isPregnant BOOLEAN DEFAULT FALSE,
    pregnancyDate DATE,
    expectedDeliveryDate DATE
);

-- 3. Milk Management
CREATE TABLE milk_logs (
    id VARCHAR(50) PRIMARY KEY,
    animalId VARCHAR(50) REFERENCES animals(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    session VARCHAR(10), -- Morning, Evening
    quantity DECIMAL(10, 2) NOT NULL,
    fatPercentage DECIMAL(4, 2),
    ratePerKg DECIMAL(10, 2),
    totalAmount DECIMAL(12, 2)
);

-- 4. Feed Management
CREATE TABLE feed_stocks (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    type VARCHAR(50),
    totalQuantity DECIMAL(12, 2) DEFAULT 0,
    usedQuantity DECIMAL(12, 2) DEFAULT 0,
    unitPrice DECIMAL(10, 2),
    lastUpdated TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE feed_plans (
    id VARCHAR(50) PRIMARY KEY,
    animalId VARCHAR(50) REFERENCES animals(id) ON DELETE CASCADE,
    section VARCHAR(50),
    wandaDaily DECIMAL(10, 2),
    silageDaily DECIMAL(10, 2),
    bhosaDaily DECIMAL(10, 2),
    mineralDaily DECIMAL(10, 2),
    bufferDaily DECIMAL(10, 2),
    startDate DATE,
    wandaUsed DECIMAL(12, 2) DEFAULT 0,
    silageUsed DECIMAL(12, 2) DEFAULT 0,
    bhosaUsed DECIMAL(12, 2) DEFAULT 0,
    mineralUsed DECIMAL(12, 2) DEFAULT 0,
    bufferUsed DECIMAL(12, 2) DEFAULT 0,
    totalUsed INTEGER DEFAULT 0
);

-- 5. Health & Breeding
CREATE TABLE breeding_records (
    id VARCHAR(50) PRIMARY KEY,
    animalId VARCHAR(50) REFERENCES animals(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    type VARCHAR(50), -- AI, Natural
    bullName VARCHAR(100),
    semenType VARCHAR(50),
    cost DECIMAL(10, 2),
    result VARCHAR(50), -- Pending, Positive, Negative
    notes TEXT
);

CREATE TABLE health_records (
    id VARCHAR(50) PRIMARY KEY,
    animalId VARCHAR(50) REFERENCES animals(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    diagnosis TEXT,
    treatment TEXT,
    medication TEXT,
    cost DECIMAL(10, 2),
    veterinarian VARCHAR(100),
    followUpDate DATE
);

-- 6. Financials
CREATE TABLE account_transactions (
    id VARCHAR(50) PRIMARY KEY,
    date DATE NOT NULL,
    description TEXT,
    amount DECIMAL(12, 2) NOT NULL,
    type VARCHAR(10), -- Credit, Debit
    category VARCHAR(50),
    accountType VARCHAR(10) -- Cash, Bank
);

-- 7. Human Resources
CREATE TABLE workers (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    role VARCHAR(50),
    salary DECIMAL(12, 2),
    joinDate DATE,
    contact VARCHAR(20),
    status VARCHAR(20) -- Active, Inactive
);

CREATE TABLE salary_records (
    id VARCHAR(50) PRIMARY KEY,
    workerId VARCHAR(50) REFERENCES workers(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    type VARCHAR(20), -- Monthly, Advance, Bonus
    notes TEXT
);
