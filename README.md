# Books Mock App

Ứng dụng mock server cho dữ liệu sách (Books), phục vụ phát triển và kiểm thử giao diện hoặc tích hợp API ở môi trường local.

## Yêu cầu môi trường

- [Node.js](https://nodejs.org/) (khuyến nghị phiên bản LTS)
- [npm](https://www.npmjs.com/)
- [Git](https://git-scm.com/)

## Cài đặt và chạy dự án

1. Clone repository về máy:
   git clone [https://github.com/phuongthao2145/Books-mock-app.git](https://github.com/phuongthao2145/Books-mock-app.git)
   cd Books-mock-app
   
2. Cài đặt các thư viện phụ thuộc:
npm install

4. Khởi động server (mặc định chạy trên cổng 8080):
node server.js

Cấu trúc dữ liệu sách
Mỗi bản ghi sách có cấu trúc như sau:

JSON
{
  "id": 1,
  "isbn": "978-604-0-12345-1",
  "title": "Lập trình Java căn bản",
  "author": "Nguyễn Văn An",
  "publishedYear": 2024,
  "availableCopies": 5
}
Quy tắc kiểm tra dữ liệu (validateBookPayload):

isbn: chuỗi (string) không rỗng, không trùng isbn với sách khác (trả về 409 Conflict nếu trùng).

title: chuỗi (string) không rỗng.

author: chuỗi (string) không rỗng.

publishedYear: số nguyên (integer) trong khoảng 1900 đến 2100.

availableCopies: số nguyên (integer) lớn hơn hoặc bằng 0.

Danh sách API Endpoints
Base URL mặc định: http://localhost:8080/api/v1/books

GET /api/v1/books — Lấy danh sách sách, hỗ trợ tìm kiếm theo keyword (khớp trong title hoặc author, không phân biệt hoa thường) và phân trang qua page (mặc định 0, >= 0) và size (mặc định 10, > 0). Trả về { items, page, size, totalItems }.

GET /api/v1/books/{id} — Lấy chi tiết một cuốn sách theo id nguyên dương.

POST /api/v1/books — Tạo mới một cuốn sách (201 Created kèm header Location: /api/v1/books/{id}).

PUT /api/v1/books/{id} — Cập nhật thông tin sách theo id (kiểm tra đầy đủ các trường bắt buộc).

PATCH /api/v1/books/{id} — Cập nhật từng phần thông tin sách theo id (chỉ kiểm tra các trường có mặt trong body).

DELETE /api/v1/books/{id} — Xóa sách theo id (204 No Content khi thành công).

Ví dụ gọi API nhanh với curl
# Lấy danh sách sách có từ khóa "Java"
curl "http://localhost:8080/api/v1/books?keyword=Java&page=0&size=10"

# Thêm sách mới
curl -X POST http://localhost:8080/api/v1/books \
  -H "Content-Type: application/json" \
  -d '{
    "isbn": "978-604-0-55555-3",
    "title": "Node.js nâng cao",
    "author": "Lê Thị Bình",
    "publishedYear": 2026,
    "availableCopies": 10
  }'
