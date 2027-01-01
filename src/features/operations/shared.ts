import { formatPriceVnd } from '../menu/domain/normalize';
import { stores } from '@/lib/stores';
import type { Command, Data } from './model';
export const money = (n: number) => formatPriceVnd(n, 'vi');
export const storeName = (id: string) => stores.find((s) => s.id === id)?.name;
export const date = (iso: string) =>
  new Date(iso).toLocaleString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
export type Controls = {
  data: Data;
  busy: boolean;
  save: (cmd: Command, to?: string) => Promise<void>;
};
export async function request<T = unknown>(cmd: Command | File): Promise<T> {
  const file = cmd instanceof File;
  const res = await fetch('/api/operations', {
    method: 'POST',
    headers: { 'Content-Type': file ? cmd.type : 'application/json' },
    body: file ? cmd : JSON.stringify(cmd),
  });
  if (res.status === 401 && !file && cmd.action !== 'login')
    location.replace('/admin/login');
  if (!res.ok)
    throw new Error(
      (
        {
          401: 'Tên đăng nhập hoặc mật khẩu chưa đúng.',
          403: 'Không có quyền thao tác.',
          409: 'Dữ liệu đã thay đổi hoặc trùng thứ tự. Kiểm tra và tải lại trước khi lưu.',
          413: 'Dữ liệu quá lớn. Ảnh tối đa 5 MB.',
          422: 'Kiểm tra thông tin, thời gian và giới hạn tùy chọn.',
          429: 'Thử lại sau một phút.',
        } as Record<number, string>
      )[res.status] ?? 'Không thể kết nối. Vui lòng thử lại.',
    );
  return res.json();
}
