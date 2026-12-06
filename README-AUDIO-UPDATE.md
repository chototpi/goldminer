# Gold Miner – tích hợp âm thanh từ phiên bản cũ

## Các thay đổi
- `lib/gm/sound.ts`: thay bộ âm thanh tối giản bằng bộ tổng hợp Web Audio theo phong cách phiên bản cũ; không cần MP3/WAV.
- `components/gm/game-screen.tsx`: đọc và phát `soundEvents` do engine phát ra, tránh bỏ sót các sự kiện; mở khóa AudioContext sau thao tác đầu tiên của người chơi.
- Khôi phục tiếng dây kéo vật khi đang thu hồi (`startGameReel` / `stopGameReel`).
- Khôi phục tiếng tick trong 10 giây cuối.
- Trạng thái bật/tắt âm thanh được lưu ở `localStorage` với khóa `gm.sound.enabled`.

## Những sự kiện được kết nối
- Hook, gold, diamond, rock, boar, bag, bonus, power, carrot, bomb, barrel, victory, game over.
- Âm thanh kéo vật chạy trong lúc móc đang ở pha kéo; tự dừng khi ngừng kéo, tạm dừng hoặc rời màn chơi.

## Cập nhật
Thay thế mã nguồn frontend hiện tại bằng nội dung ZIP này, sau đó chạy:
```bash
npm install
npm run build
```
Nếu build thành công, commit/push lên GitHub để Vercel deploy.

## Lưu ý
- Không thay đổi API/backend, cơ chế tính điểm, Booster, thanh toán Pi hoặc giới hạn quảng cáo.
- Âm thanh được tổng hợp bằng Web Audio API nên không có thư mục asset âm thanh.
- Trình duyệt thường yêu cầu thao tác người dùng trước khi phát âm thanh; game đã đăng ký mở khóa sau pointer/keyboard đầu tiên.
- Chưa thể xác nhận build production hoặc thử âm thanh thực tế trên Pi Browser trong môi trường này.
