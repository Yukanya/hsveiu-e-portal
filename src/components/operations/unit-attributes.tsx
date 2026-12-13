import { dayLabel, type Unit } from '@/lib/operations/model';
import {
  branchNumber,
  categoryNames,
  inferBranchCohort,
  inferBranchFaculty,
  unitTypes,
} from '@/lib/operations/unit-directory';
import { DetailAttributes } from './ui';

export function UnitAttributes({ unit, coreCount }: { unit: Unit; coreCount: number }) {
  return (
    <DetailAttributes>
      <div>
        <dt>Loại cơ sở Hội</dt>
        <dd>{unitTypes[unit.unitSubType ?? (unit.kind === 'branch' ? 'branch' : 'clb')]}</dd>
      </div>
      {unit.kind === 'branch' ? (
        <>
          <div>
            <dt>Khóa</dt>
            <dd>{inferBranchCohort(unit) || 'Chưa cập nhật'}</dd>
          </div>
          <div>
            <dt>Khoa</dt>
            <dd>{inferBranchFaculty(unit) || 'Chưa cập nhật'}</dd>
          </div>
          <div>
            <dt>STT Chi hội</dt>
            <dd>{branchNumber(unit) ?? 'Chưa cập nhật'}</dd>
          </div>
          <div>
            <dt>Tổng số hội viên quản lý</dt>
            <dd>{unit.memberTotal ?? 'Chưa cập nhật'}</dd>
          </div>
          <div>
            <dt>Số hội viên nòng cốt</dt>
            <dd>{coreCount}</dd>
          </div>
        </>
      ) : (
        <>
          <div>
            <dt>Loại hình hoạt động</dt>
            <dd>{unit.clubCategory ? categoryNames[unit.clubCategory] : 'Chưa cập nhật'}</dd>
          </div>
          <div>
            <dt>{unit.unitSubType === 'doi' ? 'Số đội viên' : 'Số thành viên'}</dt>
            <dd>{unit.memberTotal ?? 'Chưa cập nhật'}</dd>
          </div>
          <div>
            <dt>Ngày thành lập</dt>
            <dd>{unit.foundedOn ? dayLabel(unit.foundedOn) : 'Chưa cập nhật'}</dd>
          </div>
        </>
      )}
    </DetailAttributes>
  );
}
