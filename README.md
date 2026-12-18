# Đưa Sếp Đi Họp

Game web 3D tiếng Việt, TypeScript thuần và Three.js. Cần trình duyệt hỗ trợ WebGL 2. Font được đóng gói cục bộ, nhạc và hiệu ứng dùng Web Audio.

## Chạy trên máy

Dùng Node.js 22+ và npm. Chạy `npm ci` khi cài mới rồi `npm run dev -- --port 5188`. Mở [localhost:5188](http://localhost:5188).

## Chạy bằng Docker (Khuyên dùng)

Yêu cầu máy đã cài [Docker Desktop](https://www.docker.com/products/docker-desktop/) hoặc Docker Engine kèm `docker compose`.

### Cách 1: Dùng Docker Compose (nhanh nhất)

1. Clone mã nguồn về máy:
   ```bash
   git clone https://github.com/satoaivn/BossTobMeet.git
   cd BossTobMeet
   ```
2. Build và khởi chạy container chạy nền:
   ```bash
   docker compose up -d --build
   ```
3. Mở trình duyệt truy cập: **http://localhost:8080**

**Tùy chọn bổ sung:**
- Đổi cổng truy cập (ví dụ sang cổng `3000`):
  - Linux / macOS:
    ```bash
    PORT=3000 docker compose up -d --build
    ```
  - Windows PowerShell:
    ```powershell
    $env:PORT=3000; docker compose up -d --build
    ```
- Xem log container:
  ```bash
  docker compose logs -f
  ```
- Cập nhật mã nguồn mới nhất và build lại:
  ```bash
  git pull
  docker compose up -d --build
  ```
- Dừng và gỡ container:
  ```bash
  docker compose down
  ```

### Cách 2: Dùng lệnh Docker CLI trực tiếp

```bash
git clone https://github.com/satoaivn/BossTobMeet.git
cd BossTobMeet
docker build -t bossrunmeet .
docker run -d --name bossrunmeet -p 8080:80 --restart unless-stopped bossrunmeet
```

Sau khi chạy xong, mở trình duyệt tại **http://localhost:8080**. Để dừng và xóa container:

```bash
docker rm -f bossrunmeet
```

### Cách 3: Chạy chế độ Dev (hot-reload) bằng Docker không cần cài Node

- Linux / macOS / PowerShell:
  ```bash
  docker run --rm -it -p 5173:5173 -v "${PWD}:/app" -w /app node:22-alpine sh -c "npm ci && npm run dev -- --host 0.0.0.0 --port 5173"
  ```
- Windows CMD:
  ```cmd
  docker run --rm -it -p 5173:5173 -v "%cd%:/app" -w /app node:22-alpine sh -c "npm ci && npm run dev -- --host 0.0.0.0 --port 5173"
  ```
  → Truy cập **http://localhost:5173**

## Điều khiển & Luật chơi

Kéo ngang để lái và kéo xuống để phanh. Bàn phím hỗ trợ A/D hoặc ←/→, S hoặc ↓ để phanh, P hoặc Esc để tạm dừng. Giảm tốc khi ghế chao. Chỉ khi ghế **Sếp** phía sau bị va chạm mới trừ tim. Sau khi thua, chọn thang máy gần nhất để hồi đủ 5 tim với mức phạt 2 giây.

## Kiểm tra và đóng gói

- `npm test` chạy các kiểm thử Vitest, gồm một lượt tự lái đi qua cả bốn tầng.
- `npm run test:browser` cần Chrome và máy chủ Vite đang chạy ở cổng 5188. Đặt GAME_URL nếu dùng địa chỉ khác. Playwright chỉ chèn dữ liệu thử vào phiên trình duyệt kiểm thử để đến nhanh các tình huống va chạm, qua cổng và về đích.
- `npm run build` kiểm tra TypeScript và tạo thư mục dist. Đưa nội dung dist lên máy chủ web tĩnh hoặc chạy `npm run preview` để xem thử qua HTTP.

## Kéo Sếp qua hành lang

- Dây dù chùng khi phanh. Lái sớm và giữ hướng đến khi cả ghế sau đã qua chướng ngại. Khi tăng tốc trở lại, dây căng sẽ kéo ghế Sếp về phía bạn.
- Giảm tốc trước khi lên dốc và giữ thẳng lúc bay. Khi Sếp té, cả người lẫn ghế có thể đổ về trước, ra sau hoặc sang bên.
- Mỗi tầng có hai điểm nhân viên ném đồ qua lối đi. Khi thấy mũi tên cam, canh lúc đồ vật nằm trong tay người nhận để đi qua. Trúng đồ bay mất một tim.
