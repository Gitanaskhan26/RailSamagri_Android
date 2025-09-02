-- Railway Track Fittings Management System Database Schema
-- PostgreSQL Database Structure

-- Create database (run this separately)
-- CREATE DATABASE railway_track_fittings;

-- Connect to the database and create tables

-- =====================================================
-- TRACK FITTINGS TABLE
-- =====================================================
CREATE TABLE track_fittings (
    fitting_id VARCHAR(50) PRIMARY KEY,
    qr_code_data TEXT UNIQUE NOT NULL,
    fitting_type VARCHAR(20) NOT NULL CHECK (fitting_type IN ('elastic_clip', 'liner', 'rail_pad', 'sleeper')),
    vendor_id VARCHAR(20) NOT NULL,
    batch_number VARCHAR(30) NOT NULL,
    manufacturing_date DATE NOT NULL,
    supply_date DATE NOT NULL,
    warranty_period INTEGER DEFAULT 60, -- months
    material_grade VARCHAR(20) NOT NULL,
    specifications JSONB,
    current_location VARCHAR(100),
    installation_date DATE,
    status VARCHAR(20) DEFAULT 'in_stock' CHECK (status IN ('in_stock', 'installed', 'under_inspection', 'rejected', 'retired')),
    gps_coordinates POINT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(50),
    updated_by VARCHAR(50)
);

-- Create indexes for track_fittings
CREATE INDEX idx_track_fittings_vendor ON track_fittings(vendor_id);
CREATE INDEX idx_track_fittings_batch ON track_fittings(batch_number);
CREATE INDEX idx_track_fittings_type ON track_fittings(fitting_type);
CREATE INDEX idx_track_fittings_status ON track_fittings(status);
CREATE INDEX idx_track_fittings_location ON track_fittings(current_location);
CREATE INDEX idx_track_fittings_created_at ON track_fittings(created_at);

-- =====================================================
-- VENDORS TABLE
-- =====================================================
CREATE TABLE vendors (
    vendor_id VARCHAR(20) PRIMARY KEY,
    vendor_name VARCHAR(100) NOT NULL,
    vendor_code VARCHAR(10) UNIQUE NOT NULL,
    contact_details JSONB NOT NULL,
    address TEXT,
    certification_details JSONB,
    performance_rating DECIMAL(3,2) DEFAULT 0.00,
    active_contracts JSONB,
    quality_history JSONB,
    is_active BOOLEAN DEFAULT true,
    registration_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for vendors
CREATE INDEX idx_vendors_name ON vendors(vendor_name);
CREATE INDEX idx_vendors_rating ON vendors(performance_rating);
CREATE INDEX idx_vendors_active ON vendors(is_active);

-- =====================================================
-- INSPECTIONS TABLE
-- =====================================================
CREATE TABLE inspections (
    inspection_id VARCHAR(50) PRIMARY KEY,
    fitting_id VARCHAR(50) NOT NULL REFERENCES track_fittings(fitting_id) ON DELETE CASCADE,
    inspector_id VARCHAR(20) NOT NULL,
    inspector_name VARCHAR(100) NOT NULL,
    inspection_type VARCHAR(20) NOT NULL CHECK (inspection_type IN ('incoming', 'installation', 'periodic', 'breakdown', 'random')),
    inspection_date TIMESTAMP WITH TIME ZONE NOT NULL,
    quality_score DECIMAL(3,2) CHECK (quality_score >= 1.0 AND quality_score <= 5.0),
    defects_found JSONB DEFAULT '[]',
    photos TEXT[] DEFAULT '{}',
    remarks TEXT,
    gps_coordinates POINT,
    weather_conditions VARCHAR(50),
    temperature DECIMAL(5,2),
    humidity DECIMAL(5,2),
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'passed', 'failed', 'conditional', 'review_required')),
    next_inspection_due DATE,
    inspection_duration INTEGER, -- minutes
    tools_used TEXT[],
    compliance_standards TEXT[],
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for inspections
CREATE INDEX idx_inspections_fitting ON inspections(fitting_id);
CREATE INDEX idx_inspections_inspector ON inspections(inspector_id);
CREATE INDEX idx_inspections_date ON inspections(inspection_date);
CREATE INDEX idx_inspections_type ON inspections(inspection_type);
CREATE INDEX idx_inspections_status ON inspections(status);
CREATE INDEX idx_inspections_quality_score ON inspections(quality_score);

-- =====================================================
-- USERS TABLE
-- =====================================================
CREATE TABLE users (
    user_id VARCHAR(50) PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    employee_id VARCHAR(20) UNIQUE,
    mobile_number VARCHAR(15),
    role VARCHAR(20) NOT NULL CHECK (role IN ('inspector', 'supervisor', 'depot_manager', 'vendor', 'admin', 'analyst')),
    permissions JSONB DEFAULT '[]',
    department VARCHAR(50),
    depot_location VARCHAR(100),
    is_active BOOLEAN DEFAULT true,
    last_login TIMESTAMP WITH TIME ZONE,
    failed_login_attempts INTEGER DEFAULT 0,
    account_locked_until TIMESTAMP WITH TIME ZONE,
    password_reset_token VARCHAR(255),
    password_reset_expires TIMESTAMP WITH TIME ZONE,
    two_factor_enabled BOOLEAN DEFAULT false,
    two_factor_secret VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for users
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_department ON users(department);
CREATE INDEX idx_users_depot ON users(depot_location);

-- =====================================================
-- INVENTORY TABLE
-- =====================================================
CREATE TABLE inventory (
    inventory_id VARCHAR(50) PRIMARY KEY,
    fitting_type VARCHAR(20) NOT NULL,
    vendor_id VARCHAR(20) NOT NULL REFERENCES vendors(vendor_id),
    batch_number VARCHAR(30) NOT NULL,
    location VARCHAR(100) NOT NULL,
    section VARCHAR(20),
    quantity_received INTEGER NOT NULL,
    quantity_available INTEGER NOT NULL,
    quantity_installed INTEGER DEFAULT 0,
    quantity_rejected INTEGER DEFAULT 0,
    unit_cost DECIMAL(10,2),
    total_value DECIMAL(12,2),
    received_date DATE NOT NULL,
    expiry_date DATE,
    storage_conditions JSONB,
    minimum_stock_level INTEGER DEFAULT 10,
    maximum_stock_level INTEGER DEFAULT 1000,
    reorder_point INTEGER DEFAULT 20,
    last_stock_check DATE,
    stock_check_by VARCHAR(50),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for inventory
CREATE INDEX idx_inventory_type ON inventory(fitting_type);
CREATE INDEX idx_inventory_vendor ON inventory(vendor_id);
CREATE INDEX idx_inventory_location ON inventory(location);
CREATE INDEX idx_inventory_batch ON inventory(batch_number);
CREATE INDEX idx_inventory_available ON inventory(quantity_available);

-- =====================================================
-- STOCK MOVEMENTS TABLE
-- =====================================================
CREATE TABLE stock_movements (
    movement_id VARCHAR(50) PRIMARY KEY,
    inventory_id VARCHAR(50) NOT NULL REFERENCES inventory(inventory_id),
    fitting_id VARCHAR(50) REFERENCES track_fittings(fitting_id),
    movement_type VARCHAR(20) NOT NULL CHECK (movement_type IN ('receipt', 'installation', 'transfer', 'rejection', 'adjustment', 'return')),
    quantity INTEGER NOT NULL,
    from_location VARCHAR(100),
    to_location VARCHAR(100),
    reference_number VARCHAR(50),
    reason TEXT,
    authorized_by VARCHAR(50) NOT NULL,
    movement_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for stock_movements
CREATE INDEX idx_stock_movements_inventory ON stock_movements(inventory_id);
CREATE INDEX idx_stock_movements_type ON stock_movements(movement_type);
CREATE INDEX idx_stock_movements_date ON stock_movements(movement_date);
CREATE INDEX idx_stock_movements_authorized ON stock_movements(authorized_by);

-- =====================================================
-- QR SCAN LOGS TABLE
-- =====================================================
CREATE TABLE qr_scan_logs (
    scan_id VARCHAR(50) PRIMARY KEY,
    fitting_id VARCHAR(50) REFERENCES track_fittings(fitting_id),
    scanned_by VARCHAR(50) NOT NULL,
    scan_timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    scan_location POINT,
    device_info JSONB,
    qr_data_raw TEXT NOT NULL,
    scan_result VARCHAR(20) CHECK (scan_result IN ('success', 'invalid_qr', 'not_found', 'error')),
    processing_time_ms INTEGER,
    error_message TEXT,
    batch_scan_id VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for qr_scan_logs
CREATE INDEX idx_qr_scan_logs_fitting ON qr_scan_logs(fitting_id);
CREATE INDEX idx_qr_scan_logs_user ON qr_scan_logs(scanned_by);
CREATE INDEX idx_qr_scan_logs_timestamp ON qr_scan_logs(scan_timestamp);
CREATE INDEX idx_qr_scan_logs_result ON qr_scan_logs(scan_result);
CREATE INDEX idx_qr_scan_logs_batch ON qr_scan_logs(batch_scan_id);

-- =====================================================
-- MAINTENANCE SCHEDULES TABLE
-- =====================================================
CREATE TABLE maintenance_schedules (
    schedule_id VARCHAR(50) PRIMARY KEY,
    fitting_id VARCHAR(50) NOT NULL REFERENCES track_fittings(fitting_id),
    maintenance_type VARCHAR(30) NOT NULL CHECK (maintenance_type IN ('routine', 'preventive', 'corrective', 'emergency', 'upgrade')),
    scheduled_date DATE NOT NULL,
    assigned_to VARCHAR(50),
    priority VARCHAR(10) DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
    estimated_duration INTEGER, -- hours
    required_tools TEXT[],
    required_materials JSONB,
    safety_requirements TEXT[],
    status VARCHAR(20) DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'in_progress', 'completed', 'cancelled', 'postponed')),
    completion_date TIMESTAMP WITH TIME ZONE,
    actual_duration INTEGER, -- hours
    work_summary TEXT,
    created_by VARCHAR(50) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for maintenance_schedules
CREATE INDEX idx_maintenance_fitting ON maintenance_schedules(fitting_id);
CREATE INDEX idx_maintenance_date ON maintenance_schedules(scheduled_date);
CREATE INDEX idx_maintenance_assigned ON maintenance_schedules(assigned_to);
CREATE INDEX idx_maintenance_status ON maintenance_schedules(status);
CREATE INDEX idx_maintenance_priority ON maintenance_schedules(priority);

-- =====================================================
-- SYSTEM LOGS TABLE
-- =====================================================
CREATE TABLE system_logs (
    log_id VARCHAR(50) PRIMARY KEY,
    log_level VARCHAR(10) NOT NULL CHECK (log_level IN ('DEBUG', 'INFO', 'WARN', 'ERROR', 'FATAL')),
    module VARCHAR(50) NOT NULL,
    action VARCHAR(100) NOT NULL,
    user_id VARCHAR(50),
    ip_address INET,
    user_agent TEXT,
    request_data JSONB,
    response_data JSONB,
    processing_time_ms INTEGER,
    error_message TEXT,
    stack_trace TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for system_logs
CREATE INDEX idx_system_logs_level ON system_logs(log_level);
CREATE INDEX idx_system_logs_module ON system_logs(module);
CREATE INDEX idx_system_logs_user ON system_logs(user_id);
CREATE INDEX idx_system_logs_timestamp ON system_logs(created_at);

-- =====================================================
-- NOTIFICATIONS TABLE
-- =====================================================
CREATE TABLE notifications (
    notification_id VARCHAR(50) PRIMARY KEY,
    user_id VARCHAR(50) NOT NULL REFERENCES users(user_id),
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(20) NOT NULL CHECK (type IN ('info', 'warning', 'error', 'success', 'maintenance', 'inspection')),
    priority VARCHAR(10) DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
    related_entity_type VARCHAR(50),
    related_entity_id VARCHAR(50),
    is_read BOOLEAN DEFAULT false,
    read_at TIMESTAMP WITH TIME ZONE,
    action_url TEXT,
    expires_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for notifications
CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_type ON notifications(type);
CREATE INDEX idx_notifications_read ON notifications(is_read);
CREATE INDEX idx_notifications_created ON notifications(created_at);

-- =====================================================
-- FUNCTIONS AND TRIGGERS
-- =====================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_track_fittings_updated_at BEFORE UPDATE ON track_fittings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_vendors_updated_at BEFORE UPDATE ON vendors FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_inspections_updated_at BEFORE UPDATE ON inspections FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_inventory_updated_at BEFORE UPDATE ON inventory FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_maintenance_schedules_updated_at BEFORE UPDATE ON maintenance_schedules FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to calculate quality score based on inspection data
CREATE OR REPLACE FUNCTION calculate_quality_score(defects JSONB)
RETURNS DECIMAL(3,2) AS $$
DECLARE
    base_score DECIMAL(3,2) := 5.0;
    defect_count INTEGER;
    critical_defects INTEGER;
BEGIN
    defect_count := jsonb_array_length(defects);
    
    -- Count critical defects
    SELECT COUNT(*) INTO critical_defects
    FROM jsonb_array_elements(defects) AS defect
    WHERE defect->>'severity' = 'critical';
    
    -- Deduct points based on defects
    base_score := base_score - (critical_defects * 2.0) - ((defect_count - critical_defects) * 0.5);
    
    -- Ensure score is between 1.0 and 5.0
    RETURN GREATEST(1.0, LEAST(5.0, base_score));
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- INITIAL DATA INSERTS
-- =====================================================

-- Insert default admin user
INSERT INTO users (
    user_id, username, email, password_hash, full_name, role, permissions,
    department, depot_location, is_active
) VALUES (
    'admin-001',
    'admin',
    'admin@railway.gov.in',
    '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewzCwKyDA2.1LCvS', -- password: admin123
    'System Administrator',
    'admin',
    '["all"]',
    'IT Department',
    'Central Office',
    true
);

-- Insert sample vendors
INSERT INTO vendors (vendor_id, vendor_name, vendor_code, contact_details, address, is_active) VALUES
('VN001', 'ABC Rail Components Ltd', 'ABC', '{"email": "contact@abcrail.com", "phone": "+91-11-12345678"}', 'Delhi, India', true),
('VN002', 'XYZ Track Solutions', 'XYZ', '{"email": "info@xyztrack.com", "phone": "+91-22-87654321"}', 'Mumbai, India', true),
('VN003', 'PQR Railway Fittings', 'PQR', '{"email": "sales@pqrrail.com", "phone": "+91-33-11223344"}', 'Kolkata, India', true);

-- Create views for common queries
CREATE VIEW fitting_summary AS
SELECT 
    f.fitting_id,
    f.fitting_type,
    f.vendor_id,
    v.vendor_name,
    f.batch_number,
    f.current_location,
    f.status,
    i.quality_score,
    i.inspection_date AS last_inspection_date,
    f.installation_date,
    f.warranty_period,
    f.created_at
FROM track_fittings f
LEFT JOIN vendors v ON f.vendor_id = v.vendor_id
LEFT JOIN LATERAL (
    SELECT quality_score, inspection_date
    FROM inspections 
    WHERE fitting_id = f.fitting_id 
    ORDER BY inspection_date DESC 
    LIMIT 1
) i ON true;

CREATE VIEW inventory_summary AS
SELECT 
    i.inventory_id,
    i.fitting_type,
    i.vendor_id,
    v.vendor_name,
    i.location,
    i.quantity_available,
    i.minimum_stock_level,
    i.reorder_point,
    CASE 
        WHEN i.quantity_available <= i.reorder_point THEN 'Low Stock'
        WHEN i.quantity_available <= i.minimum_stock_level THEN 'Critical'
        ELSE 'Normal'
    END AS stock_status,
    i.last_stock_check
FROM inventory i
LEFT JOIN vendors v ON i.vendor_id = v.vendor_id;

-- Grant permissions (adjust as needed for your security requirements)
-- GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO railway_app_user;
-- GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO railway_app_user;

-- Create database indexes for performance
CLUSTER track_fittings USING idx_track_fittings_created_at;
CLUSTER inspections USING idx_inspections_date;

-- Analyze tables for query optimization
ANALYZE;
