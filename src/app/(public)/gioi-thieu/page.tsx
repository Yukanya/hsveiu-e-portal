import { Suspense } from 'react';
import { schoolDirectory } from '@/data/school-staff';
import { Introduction } from './introduction';

export default function GioiThieuPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-[1140px] mx-auto px-4 py-16 text-center text-sm text-slate-500">
          Đang tải chuyên trang Giới thiệu Hội Sinh viên EIU...
        </div>
      }
    >
      <Introduction members={schoolDirectory} />
    </Suspense>
  );
}
