@echo off
REM Test KingCommerce API Endpoints

echo.
echo ========================================
echo KINGCOMMERCE API TEST SCRIPT
echo ========================================
echo.

REM 1. Login to get token
echo [1] Testing LOGIN endpoint...
for /f "delims=" %%A in ('curl -s -X POST http://localhost:5171/api/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\"email\":\"customer@kingcommerce.com\",\"password\":\"Customer123!\"}" ^
  ^| find "accessToken"') do (
  set "TOKEN_LINE=%%A"
)

REM Extract token manually
curl -s -X POST http://localhost:5171/api/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\"email\":\"customer@kingcommerce.com\",\"password\":\"Customer123!\"}" > login_response.json

echo Login response saved to login_response.json
echo.

REM 2. Get Cart
echo [2] Testing GET CART endpoint...
curl -s -X GET http://localhost:5171/api/cart ^
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJodHRwOi8vc2NoZW1hcy54bWxzb2FwLm9yZy93cy8yMDA1LzA1L2lkZW50aXR5L2NsYWltcy9uYW1laWRlbnRpZmllciI6IjA4ZGVhYmU3LThhYzctNDdhMi04OTNlLWFjMTdhOTRkZTdkNCIsImh0dHA6Ly9zY2hlbWFzLnhtbHNvYXAub3JnL3dzLzIwMDUvMDUvaWRlbnRpdHkvY2xhaW1zL25hbWUiOiJDdXN0b21lciBVc2VyIiwiaHR0cDovL3NjaGVtYXMueG1sc29hcC5vcmcvd3MvMjAwNS8wNS9pZGVudGl0eS9jbGFpbXMvZW1haWxhZGRyZXNzIjoiY3VzdG9tZXJAa2luZ2NvbW1lcmNlLmNvbSIsInJvbGUiOiJDdXN0b21lciIsInBlcm1pc3Npb24iOlsicHJvZHVjdC52aWV3Iiwib3JkZXIudmlldyIsIm9yZGVyLmNyZWF0ZSJdLCJleHAiOjE3NzgxMzEyMTIsImlzcyI6IktpbmdDb21tZXJjZSIsImF1ZCI6IktpbmdDb21tZXJjZUFQSSJ9.A0wm21WrnaLB6wc_j41yAcWWOb2qCzS6wGjWZBAoacQ" | find "items"
echo.

REM 3. Test Address endpoint
echo [3] Testing ADDRESS endpoints...
echo Creating address...
curl -s -X POST http://localhost:5171/api/address ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJodHRwOi8vc2NoZW1hcy54bWxzb2FwLm9yZy93cy8yMDA1LzA1L2lkZW50aXR5L2NsYWltcy9uYW1laWRlbnRpZmllciI6IjA4ZGVhYmU3LThhYzctNDdhMi04OTNlLWFjMTdhOTRkZTdkNCIsImh0dHA6Ly9zY2hlbWFzLnhtbHNvYXAub3JnL3dzLzIwMDUvMDUvaWRlbnRpdHkvY2xhaW1zL25hbWUiOiJDdXN0b21lciBVc2VyIiwiaHR0cDovL3NjaGVtYXMueG1sc29hcC5vcmcvd3MvMjAwNS8wNS9pZGVudGl0eS9jbGFpbXMvZW1haWxhZGRyZXNzIjoiY3VzdG9tZXJAa2luZ2NvbW1lcmNlLmNvbSIsInJvbGUiOiJDdXN0b21lciIsInBlcm1pc3Npb24iOlsicHJvZHVjdC52aWV3Iiwib3JkZXIudmlldyIsIm9yZGVyLmNyZWF0ZSJdLCJleHAiOjE3NzgxMzEyMTIsImlzcyI6IktpbmdDb21tZXJjZSIsImF1ZCI6IktpbmdDb21tZXJjZUFQSSJ9.A0wm21WrnaLB6wc_j41yAcWWOb2qCzS6wGjWZBAoacQ" ^
  -d "{\"fullName\":\"Nguyen Van A\",\"phoneNumber\":\"0901234567\",\"province\":\"HoChiMinh\",\"district\":\"District 1\",\"ward\":\"Ben Nghe\",\"addressLine\":\"123 Nguyen Hue Blvd\",\"isDefault\":true}" | find "fullName"
echo.

REM 4. Test Wishlist
echo [4] Testing WISHLIST endpoints...
echo Getting wishlists...
curl -s -X GET http://localhost:5171/api/wishlist ^
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJodHRwOi8vc2NoZW1hcy54bWxzb2FwLm9yZy93cy8yMDA1LzA1L2lkZW50aXR5L2NsYWltcy9uYW1laWRlbnRpZmllciI6IjA4ZGVhYmU3LThhYzctNDdhMi04OTNlLWFjMTdhOTRkZTdkNCIsImh0dHA6Ly9zY2hlbWFzLnhtbHNvYXAub3JnL3dzLzIwMDUvMDUvaWRlbnRpdHkvY2xhaW1zL25hbWUiOiJDdXN0b21lciBVc2VyIiwiaHR0cDovL3NjaGVtYXMueG1sc29hcC5vcmcvd3MvMjAwNS8wNS9pZGVudGl0eS9jbGFpbXMvZW1haWxhZGRyZXNzIjoiY3VzdG9tZXJAa2luZ2NvbW1lcmNlLmNvbSIsInJvbGUiOiJDdXN0b21lciIsInBlcm1pc3Npb24iOlsicHJvZHVjdC52aWV3Iiwib3JkZXIudmlldyIsIm9yZGVyLmNyZWF0ZSJdLCJleHAiOjE3NzgxMzEyMTIsImlzcyI6IktpbmdDb21tZXJjZSIsImF1ZCI6IktpbmdDb21tZXJjZUFQSSJ9.A0wm21WrnaLB6wc_j41yAcWWOb2qCzS6wGjWZBAoacQ" | find "productId"
echo.

REM 5. Test Voucher
echo [5] Testing VOUCHER endpoints...
echo Getting active vouchers...
curl -s -X GET http://localhost:5171/api/voucher ^
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJodHRwOi8vc2NoZW1hcy54bWxzb2FwLm9yZy93cy8yMDA1LzA1L2lkZW50aXR5L2NsYWltcy9uYW1laWRlbnRpZmllciI6IjA4ZGVhYmU3LThhYzctNDdhMi04OTNlLWFjMTdhOTRkZTdkNCIsImh0dHA6Ly9zY2hlbWFzLnhtbHNvYXAub3JnL3dzLzIwMDUvMDUvaWRlbnRpdHkvY2xhaW1zL25hbWUiOiJDdXN0b21lciBVc2VyIiwiaHR0cDovL3NjaGVtYXMueG1sc29hcC5vcmcvd3MvMjAwNS8wNS9pZGVudGl0eS9jbGFpbXMvZW1haWxhZGRyZXNzIjoiY3VzdG9tZXJAa2luZ2NvbW1lcmNlLmNvbSIsInJvbGUiOiJDdXN0b21lciIsInBlcm1pc3Npb24iOlsicHJvZHVjdC52aWV3Iiwib3JkZXIudmlldyIsIm9yZGVyLmNyZWF0ZSJdLCJleHAiOjE3NzgxMzEyMTIsImlzcyI6IktpbmdDb21tZXJjZSIsImF1ZCI6IktpbmdDb21tZXJjZUFQSSJ9.A0wm21WrnaLB6wc_j41yAcWWOb2qCzS6wGjWZBAoacQ"
echo.

REM 6. Test Orders
echo [6] Testing ORDER endpoints...
echo Getting user orders...
curl -s -X GET http://localhost:5171/api/order ^
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJodHRwOi8vc2NoZW1hcy54bWxzb2FwLm9yZy93cy8yMDA1LzA1L2lkZW50aXR5L2NsYWltcy9uYW1laWRlbnRpZmllciI6IjA4ZGVhYmU3LThhYzctNDdhMi04OTNlLWFjMTdhOTRkZTdkNCIsImh0dHA6Ly9zY2hlbWFzLnhtbHNvYXAub3JnL3dzLzIwMDUvMDUvaWRlbnRpdHkvY2xhaW1zL25hbWUiOiJDdXN0b21lciBVc2VyIiwiaHR0cDovL3NjaGVtYXMueG1sc29hcC5vcmcvd3MvMjAwNS8wNS9pZGVudGl0eS9jbGFpbXMvZW1haWxhZGRyZXNzIjoiY3VzdG9tZXJAa2luZ2NvbW1lcmNlLmNvbSIsInJvbGUiOiJDdXN0b21lciIsInBlcm1pc3Npb24iOlsicHJvZHVjdC52aWV3Iiwib3JkZXIudmlldyIsIm9yZGVyLmNyZWF0ZSJdLCJleHAiOjE3NzgxMzEyMTIsImlzcyI6IktpbmdDb21tZXJjZSIsImF1ZCI6IktpbmdDb21tZXJjZUFQSSJ9.A0wm21WrnaLB6wc_j41yAcWWOb2qCzS6wGjWZBAoacQ"
echo.

echo ========================================
echo ALL TESTS COMPLETED
echo ========================================
