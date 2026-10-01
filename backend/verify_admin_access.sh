#!/bin/bash
# Install jq if not present (assuming it is, otherwise use grep/sed)
# Login
RESPONSE=$(curl -s -X POST http://localhost:8080/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@wholedropp.com", "password":"Admin@123"}')

# Extract token (assuming simple json structure {"data": {"token": "..."}})
TOKEN=$(echo $RESPONSE | grep -oP '"token":"\K[^"]+')

if [ -z "$TOKEN" ]; then
  echo "Login failed. Response: $RESPONSE"
  exit 1
fi

echo "Login successful. Token acquired."

# Access Product 62 (owned by vendor 4)
STATUS=$(curl -s -o /dev/null -w "%{http_code}" -H "Authorization: Bearer $TOKEN" http://localhost:8080/api/v1/seller/products/62)

if [ "$STATUS" == "200" ]; then
  echo "SUCCESS: Admin can access product 62. Status: $STATUS"
else
  echo "FAILURE: Admin cannot access product 62. Status: $STATUS"
fi
