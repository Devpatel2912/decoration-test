# 📋 Updated API Endpoints - Total Stock Implementation

## 🏪 Inventory Stock Management

### 1. Create Stock
**Endpoint:** `POST /api/inventory/stock/create`

**Description:** Add stock for an inventory item with total stock tracking

**Request Body:**
```json
{
  "item_id": 1,
  "quantity_available": 10,
  "total_stock": 15
}
```

**Example Request:**
```bash
curl -X POST http://localhost:5000/api/inventory/stock/create \
  -H "Content-Type: application/json" \
  -d '{
    "item_id": 1,
    "quantity_available": 10,
    "total_stock": 15
  }'
```

**Response:**
```json
{
  "success": true,
  "message": "Stock created successfully",
  "data": {
    "id": 1,
    "item_id": 1,
    "quantity_available": 10,
    "total_stock": 15,
    "created_at": "2024-01-15T10:30:00.000Z"
  }
}
```

**Note:** If `total_stock` is not provided, it will be set equal to `quantity_available`

---

### 2. Get Stock by Item ID
**Endpoint:** `POST /api/inventory/stock/getByItemId`

**Description:** Get stock information for a specific item

**Request Body:**
```json
{
  "item_id": 1
}
```

**Example Request:**
```bash
curl -X POST http://localhost:5000/api/inventory/stock/getByItemId \
  -H "Content-Type: application/json" \
  -d '{"item_id": 1}'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "item_id": 1,
    "quantity_available": 8,
    "total_stock": 15,
    "quantity_used": 7,
    "created_at": "2024-01-15T10:30:00.000Z",
    "updated_at": "2024-01-15T11:45:00.000Z"
  }
}
```

---

### 3. Update Stock
**Endpoint:** `POST /api/inventory/stock/update`

**Description:** Update stock quantity for an item

**Request Body:**
```json
{
  "item_id": 1,
  "quantity_available": 12,
  "total_stock": 20
}
```

**Example Request:**
```bash
curl -X POST http://localhost:5000/api/inventory/stock/update \
  -H "Content-Type: application/json" \
  -d '{
    "item_id": 1,
    "quantity_available": 12,
    "total_stock": 20
  }'
```

**Response:**
```json
{
  "success": true,
  "message": "Stock updated successfully",
  "data": {
    "id": 1,
    "item_id": 1,
    "quantity_available": 12,
    "total_stock": 20,
    "updated_at": "2024-01-15T12:00:00.000Z"
  }
}
```

**Note:** `total_stock` is optional. If not provided, only `quantity_available` will be updated.

---

### 4. Update Total Stock Only
**Endpoint:** `POST /api/inventory/stock/updateTotalStock`

**Description:** Update only the total stock for an item (useful for adjusting total stock without affecting available quantity)

**Request Body:**
```json
{
  "item_id": 1,
  "total_stock": 25
}
```

**Example Request:**
```bash
curl -X POST http://localhost:5000/api/inventory/stock/updateTotalStock \
  -H "Content-Type: application/json" \
  -d '{
    "item_id": 1,
    "total_stock": 25
  }'
```

**Response:**
```json
{
  "success": true,
  "message": "Total stock updated successfully",
  "data": {
    "id": 1,
    "item_id": 1,
    "quantity_available": 12,
    "total_stock": 25,
    "updated_at": "2024-01-15T12:15:00.000Z"
  }
}
```

---

### 5. Get All Stock
**Endpoint:** `POST /api/inventory/stock/getAll`

**Description:** Get stock information for all items

**Request Body:**
```json
{}
```

**Example Request:**
```bash
curl -X POST http://localhost:5000/api/inventory/stock/getAll \
  -H "Content-Type: application/json" \
  -d '{}'
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "item_id": 1,
      "quantity_available": 12,
      "total_stock": 25,
      "quantity_used": 13,
      "item_name": "Wooden Chair",
      "category_name": "Furniture",
      "created_at": "2024-01-15T10:30:00.000Z",
      "updated_at": "2024-01-15T12:15:00.000Z"
    },
    {
      "id": 2,
      "item_id": 2,
      "quantity_available": 5,
      "total_stock": 8,
      "quantity_used": 3,
      "item_name": "Red Fabric",
      "category_name": "Fabric",
      "created_at": "2024-01-15T10:35:00.000Z",
      "updated_at": "2024-01-15T11:20:00.000Z"
    }
  ],
  "count": 2
}
```

---

### 6. Get Stock Summary
**Endpoint:** `GET /api/inventory/stock/summary`

**Description:** Get comprehensive stock information including stock percentages

**Example Request:**
```bash
curl -X GET http://localhost:5000/api/inventory/stock/summary
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "item_id": 1,
      "item_name": "Wooden Chair",
      "category_name": "Furniture",
      "quantity_available": 12,
      "total_stock": 25,
      "quantity_used": 13,
      "stock_percentage": 48.00
    },
    {
      "item_id": 2,
      "item_name": "Red Fabric",
      "category_name": "Fabric",
      "quantity_available": 5,
      "total_stock": 8,
      "quantity_used": 3,
      "stock_percentage": 62.50
    }
  ]
}
```

---

### 7. Get Low Stock Items
**Endpoint:** `GET /api/inventory/stock/lowStock?threshold=20`

**Description:** Get items with stock below a specified percentage threshold

**Query Parameters:**
- `threshold` (optional): Percentage threshold (0-100), default is 20

**Example Request:**
```bash
curl -X GET "http://localhost:5000/api/inventory/stock/lowStock?threshold=30"
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "item_id": 1,
      "item_name": "Wooden Chair",
      "category_name": "Furniture",
      "quantity_available": 12,
      "total_stock": 25,
      "quantity_used": 13,
      "stock_percentage": 48.00
    }
  ],
  "threshold": 30
}
```

---

## 📦 Inventory Item Creation with Stock

### 8. Create Inventory Item with Stock
**Endpoint:** `POST /api/inventory/items/create`

**Description:** Create a new inventory item with initial stock

**Request Body (Form Data):**
```
name: "New Wooden Table"
category_id: 1
unit: "piece"
storage_location: "Warehouse A"
notes: "Beautiful wooden table for events"
quantity_available: 5
total_stock: 8
item_image: [file] (optional)
```

**Example Request (Form Data):**
```bash
curl -X POST http://localhost:5000/api/inventory/items/create \
  -F "name=New Wooden Table" \
  -F "category_id=1" \
  -F "unit=piece" \
  -F "storage_location=Warehouse A" \
  -F "notes=Beautiful wooden table for events" \
  -F "quantity_available=5" \
  -F "total_stock=8" \
  -F "item_image=@table.jpg"
```

**Example Request (JSON - without image):**
```bash
curl -X POST http://localhost:5000/api/inventory/items/create \
  -H "Content-Type: application/json" \
  -d '{
    "name": "New Wooden Table",
    "category_id": 1,
    "unit": "piece",
    "storage_location": "Warehouse A",
    "notes": "Beautiful wooden table for events",
    "quantity_available": 5,
    "total_stock": 8
  }'
```

**Response:**
```json
{
  "success": true,
  "message": "Inventory item created successfully",
  "data": {
    "id": 3,
    "name": "New Wooden Table",
    "category_id": 1,
    "unit": "piece",
    "storage_location": "Warehouse A",
    "notes": "Beautiful wooden table for events",
    "item_image": "/uploads/inventory/items/3/table.jpg",
    "created_at": "2024-01-15T13:00:00.000Z"
  },
  "stock": {
    "id": 3,
    "item_id": 3,
    "quantity_available": 5,
    "total_stock": 8,
    "quantity_used": 3,
    "created_at": "2024-01-15T13:00:00.000Z"
  }
}
```

**Notes:**
- `quantity_available` and `total_stock` are optional
- If `total_stock` is not provided, it will be set equal to `quantity_available`
- If neither is provided, both will be set to 0
- The response includes both the created item data and the initial stock information

---

## 🔄 Smart Stock Update Logic

### Stock Update Behavior in Item Updates

When updating inventory items (furniture, fabric, etc.), the `quantity_available` field in the request represents the **new total stock value**:

#### **Scenario 1: Current Available > New Total Stock (Reduce Both)**
```
Before: total_stock = 10, quantity_available = 7
Update: quantity_available = 5 (new total stock)
After:  total_stock = 5, quantity_available = 2 (7 - 5 reduction)
```
- Both `total_stock` and `quantity_available` are reduced
- Available quantity is reduced by the same amount as total stock reduction

#### **Scenario 2: New Total Stock > Current Total (Add Stock)**
```
Before: total_stock = 5, quantity_available = 2
Update: quantity_available = 15 (new total stock)
After:  total_stock = 15, quantity_available = 12 (2 + 10 increase)
```
- `total_stock` is updated to the new value (15)
- `quantity_available` is increased by the difference (2 + 10 = 12)

#### **Scenario 3: New Total Stock = Current Total (No Change)**
```
Before: total_stock = 15, quantity_available = 12
Update: quantity_available = 15 (new total stock)
After:  total_stock = 15, quantity_available = 12 (no change)
```
- No changes are made when new total stock equals current total stock

#### **Example API Call:**
```bash
# Update furniture item with new total stock
curl -X POST http://localhost:5000/api/inventory/furniture/update \
  -H "Content-Type: application/json" \
  -d '{
    "id": 1,
    "name": "Updated Wooden Chair",
    "material": "Oak Wood",
    "dimensions": "24x24x36 inches",
    "quantity_available": 15
  }'
```

**Response (Success):**
```json
{
  "success": true,
  "message": "Furniture item updated successfully",
  "data": {
    "id": 1,
    "name": "Updated Wooden Chair",
    "material": "Oak Wood",
    "dimensions": "24x24x36 inches"
  },
  "stock": {
    "item_id": 1,
    "quantity_available": 12,
    "total_stock": 15,
    "quantity_used": 3
  }
}
```

### **Key Points:**
- `quantity_available` in the request body represents the **new total stock value**
- **All operations are performed** - no blocking based on available quantity
- **Smart calculation logic**:
  - If current available > new total stock → Reduce both by the difference
  - If new total stock > current total → Add stock (increase both)
  - If new total stock = current total → No change
- Available quantity is automatically calculated based on the difference
- This ensures flexible stock management while maintaining data integrity

---

## 🔄 Material Issuances with Stock Tracking

### 9. Create Material Issuance (OUT)
**Endpoint:** `POST /api/inventory/issuances/create`

**Description:** Issue materials for an event (automatically updates stock)

**Request Body:**
```json
{
  "item_id": 1,
  "transaction_type": "OUT",
  "quantity": 3,
  "event_id": 1,
  "notes": "For wedding decoration"
}
```

**Example Request:**
```bash
curl -X POST http://localhost:5000/api/inventory/issuances/create \
  -H "Content-Type: application/json" \
  -d '{
    "item_id": 1,
    "transaction_type": "OUT",
    "quantity": 3,
    "event_id": 1,
    "notes": "For wedding decoration"
  }'
```

**Response:**
```json
{
  "success": true,
  "message": "New issuance created. Quantity issued: 3",
  "data": {
    "id": 1,
    "item_id": 1,
    "transaction_type": "OUT",
    "quantity_issued": 3,
    "event_id": 1,
    "notes": "For wedding decoration",
    "issued_at": "2024-01-15T14:00:00.000Z"
  },
  "updated_stock": {
    "item_id": 1,
    "quantity_available": 9,
    "total_stock": 25,
    "quantity_used": 16
  }
}
```

### 10. Create Material Issuance (IN - Return)
**Endpoint:** `POST /api/inventory/issuances/create`

**Description:** Return materials to inventory

**Request Body:**
```json
{
  "item_id": 1,
  "transaction_type": "IN",
  "quantity": 2,
  "event_id": 1,
  "notes": "Returned after event completion"
}
```

**Example Request:**
```bash
curl -X POST http://localhost:5000/api/inventory/issuances/create \
  -H "Content-Type: application/json" \
  -d '{
    "item_id": 1,
    "transaction_type": "IN",
    "quantity": 2,
    "event_id": 1,
    "notes": "Returned after event completion"
  }'
```

**Response:**
```json
{
  "success": true,
  "message": "New issuance created. Quantity issued: 2",
  "data": {
    "id": 2,
    "item_id": 1,
    "transaction_type": "IN",
    "quantity_issued": 2,
    "event_id": 1,
    "notes": "Returned after event completion",
    "issued_at": "2024-01-15T16:00:00.000Z"
  },
  "updated_stock": {
    "item_id": 1,
    "quantity_available": 11,
    "total_stock": 25,
    "quantity_used": 14
  }
}
```

---

## 📊 Dashboard API

### 11. Get Dashboard Statistics
**Endpoint:** `GET /api/dashboard/stats`

**Description:** Get comprehensive dashboard statistics including stock information

**Example Request:**
```bash
curl -X GET http://localhost:5000/api/dashboard/stats
```

**Response:**
```json
{
  "totals": {
    "templates": 3,
    "years": 3,
    "events": 2,
    "materials": 5
  },
  "cost_by_year": [
    {
      "year_id": 1,
      "year": "2024",
      "total_cost": 15000,
      "event_count": 2
    }
  ],
  "recent_events": [
    {
      "id": 1,
      "name": "Wedding Event",
      "date": "2024-01-20",
      "location": "Grand Hall",
      "year": "2024",
      "template_name": "Wedding Template",
      "total_cost": 8000
    }
  ],
  "top_categories": [
    {
      "id": 1,
      "category_name": "Furniture",
      "item_count": 3,
      "available_stock": 25,
      "total_stock": 40,
      "used_stock": 15
    },
    {
      "id": 2,
      "category_name": "Fabric",
      "item_count": 2,
      "available_stock": 8,
      "total_stock": 12,
      "used_stock": 4
    }
  ]
}
```

---

## 🔧 Error Responses

### Common Error Responses:

**400 Bad Request:**
```json
{
  "error": "Item ID and quantity are required"
}
```

**404 Not Found:**
```json
{
  "error": "Stock not found for this item"
}
```

**500 Internal Server Error:**
```json
{
  "error": "Internal server error"
}
```

---

## 📝 Key Features

1. **Total Stock Tracking:** Every stock operation now tracks both available and total quantities
2. **Automatic Calculations:** Used quantity is automatically calculated as `total_stock - quantity_available`
3. **Stock Percentages:** Get stock levels as percentages for better inventory management
4. **Low Stock Alerts:** Identify items with low stock based on percentage thresholds
5. **Comprehensive Reporting:** Dashboard provides complete stock overview
6. **Backward Compatibility:** All existing API calls continue to work without changes

---

## 🚀 Usage Examples

### Adding New Stock:
```bash
# Add 10 items with total stock of 15
curl -X POST http://localhost:5000/api/inventory/stock/create \
  -H "Content-Type: application/json" \
  -d '{"item_id": 1, "quantity_available": 10, "total_stock": 15}'
```

### Issuing Items:
```bash
# Issue 3 items (reduces available stock, total stock remains same)
curl -X POST http://localhost:5000/api/inventory/issuances/create \
  -H "Content-Type: application/json" \
  -d '{"item_id": 1, "transaction_type": "OUT", "quantity": 3, "event_id": 1}'
```

### Checking Stock Levels:
```bash
# Get comprehensive stock summary
curl -X GET http://localhost:5000/api/inventory/stock/summary
```

### Low Stock Alerts:
```bash
# Get items with less than 30% stock remaining
curl -X GET "http://localhost:5000/api/inventory/stock/lowStock?threshold=30"
```
