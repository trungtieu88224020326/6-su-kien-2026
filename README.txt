6 sự kiện định hình thế giới 2026: trang đặc biệt

Đưa lên máy chủ: chép cả thư mục này, trang chính là index.html (không cần bước build).
Thay ảnh: đặt tệp .jpg cùng tên vào img/ (e1-1.jpg là ảnh 1 của sự kiện 1).
Hình nền từng chương: bg-0.jpg (mở đầu) đến bg-6.jpg.
Tàu con thoi 3D: src/ship-model.js (hình dáng, màu), src/ship.js (chuyển động, vệt sáng). src/ship-img.js là ảnh tĩnh dùng ở cuối trang và khi máy không có WebGL.
Video VnExpress: tìm data-video-id="461227" và "461141" trong index.html, thay khối .player bằng mã nhúng.
Bình chọn: mỗi lần chọn phát sự kiện "poll:vote" với detail {poll, option} để nối hệ thống bình chọn.
Dựng lại sau khi sửa src/build.py: python3 src/build.py (tạo cả dist/6-su-kien-2026.html, bản một tệp).
Video đồ họa Venezuela: graphics/maduro.html (tự chạy, có nhạc nền, dài 38 giây).
