# Đưa Sếp Đi Họp

Game web 3D tiếng Việt, TypeScript thuần và Three.js. Cần trình duyệt hỗ trợ WebGL 2. Font được đóng gói cục bộ, nhạc và hiệu ứng dùng Web Audio.

## Chạy trên máy

Dùng Node.js 24 và npm. Chạy `npm ci` khi cài mới rồi `npm run dev -- --port 5188`. Mở [localhost:5188](http://localhost:5188).

Kéo ngang để lái và kéo xuống để phanh. Bàn phím hỗ trợ A/D hoặc ←/→, S hoặc ↓ để phanh, P hoặc Esc để tạm dừng. Giảm tốc khi ghế chao. Sau khi thua, chọn thang máy gần nhất để hồi đủ 5 tim với mức phạt 2 giây.

## Kiểm tra và đóng gói

- `npm test` chạy các kiểm thử Vitest, gồm một lượt tự lái đi qua cả bốn tầng.
- `npm run test:browser` cần Chrome và máy chủ Vite đang chạy ở cổng 5188. Đặt GAME_URL nếu dùng địa chỉ khác. Playwright chỉ chèn dữ liệu thử vào phiên trình duyệt kiểm thử để đến nhanh các tình huống va chạm, qua cổng và về đích.
- `npm run build` kiểm tra TypeScript và tạo thư mục dist. Đưa nội dung dist lên máy chủ web tĩnh hoặc chạy `npm run preview` để xem thử qua HTTP.

## Kéo Sếp qua hành lang

- Dây dù chùng khi phanh. Lái sớm và giữ hướng đến khi cả ghế sau đã qua chướng ngại. Khi tăng tốc trở lại, dây căng sẽ kéo ghế Sếp về phía bạn.
- Giảm tốc trước khi lên dốc và giữ thẳng lúc bay. Khi Sếp té, cả người lẫn ghế có thể đổ về trước, ra sau hoặc sang bên.
- Mỗi tầng có hai điểm nhân viên ném đồ qua lối đi. Khi thấy mũi tên cam, canh lúc đồ vật nằm trong tay người nhận để đi qua. Trúng đồ bay mất một tim.
