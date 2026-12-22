6 sự kiện định hình thế giới 2026: trang đặc biệt

Đưa lên máy chủ: chép index.html và cả thư mục assets, giữ nguyên vị trí của chúng (không cần bước build).
Thay ảnh: đặt tệp .jpg cùng tên vào assets/img/ (e1-1.jpg là ảnh 1 của sự kiện 1).
Hình nền từng chương: bg-0.jpg (mở đầu) đến bg-6.jpg.
Tàu con thoi 3D: assets/src/ship-model.js (hình dáng, màu), assets/src/ship.js (chuyển động, vệt sáng). assets/src/ship-img.js là ảnh tĩnh dùng ở cuối trang và khi máy không có WebGL.
Video VnExpress: đổi ID ở lệnh video(...) trong assets/src/build.py, hoặc sửa "461227" và "461141" trong index.html (mỗi ID có 3 chỗ).
Dựng lại sau khi sửa assets/src/build.py: python3 assets/src/build.py (tạo cả assets/dist/6-su-kien-2026.html, bản một tệp).
Video đồ họa Venezuela: assets/graphics/maduro.html (tự chạy, có nhạc nền, dài 38 giây).
Địa chỉ từng phần: /#venezuela, /#iran, /#nepal, /#bau-cu-my, /#cau-crimea, /#thuong-dinh (tự đổi khi cuộn; sửa tên ở biến marks và chapter() trong assets/src/build.py).
Header VnExpress: assets/src/header.html (menu, ô tìm kiếm, logo). Logo: assets/img/logo-vnexpress.svg.
Bình luận: dán mã vào giữa hai dòng COMMENTS BOX trong assets/src/header.html (hoặc index.html), khung trượt có id="box_comment".
