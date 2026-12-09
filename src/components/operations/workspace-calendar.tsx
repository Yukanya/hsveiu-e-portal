'use client';

import { FieldErrors } from '@/lib/operations/field-errors';

import { useState, type FormEvent } from 'react';
import { CalendarPlus, ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import { dayLabel, localDay } from '@/lib/operations/model';
import type { Account, OperationsState } from '@/lib/operations/model';
import { handlesTicket } from '@/lib/operations/workflows';
import { OfficeForm, Empty, Field, Modal, styles, textField, useChange } from './ui';

export type CalendarCategory = 'event' | 'meeting' | 'deadline' | 'personal';

export interface CalendarItem {
  id: string;
  title: string;
  date: string;
  endDate?: string;
  allDay?: boolean;
  category: CalendarCategory;
  location: string;
  notes?: string;
  deletable?: boolean;
}

export const CALENDAR_CATEGORY_LABELS: Record<CalendarCategory, string> = {
  event: 'Sự kiện',
  meeting: 'Hội họp',
  deadline: 'Hạn xử lý',
  personal: 'Lịch cá nhân',
};

const WEEKDAY_NAMES = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
const TIME_SLOTS = ['07:30', '09:30', '13:30', '15:30', '18:00'];

function addDays(isoDate: string, delta: number) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return dt.toISOString().slice(0, 10);
}

function mondayOfWeek(isoDate: string) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const day = dt.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  return addDays(isoDate, diff);
}

function monthTitle(isoDate: string) {
  const [y, m] = isoDate.split('-').map(Number);
  return `Tháng ${m}, ${y}`;
}

export function buildCalendarItems(account: Account, state: OperationsState): CalendarItem[] {
  const appointments: CalendarItem[] = state.appointments
    .filter((item) => item.owner === account.id || item.scope === 'all')
    .map((item) => ({
      id: `apt-${item.id}`,
      title: item.title,
      date: item.date,
      endDate: item.endDate,
      allDay: item.allDay,
      category: item.category || 'meeting',
      location: item.location || '',
      notes: item.notes,
      deletable: item.owner === account.id,
    }));

  const publicEvents: CalendarItem[] = state.content
    .filter((item) => item.kind === 'event' && item.status === 'published')
    .map((item) => ({
      id: `evt-${item.id}`,
      title: item.title,
      date: item.date,
      endDate: item.end,
      allDay: true,
      category: 'event',
      location: item.location || 'EIU',
      notes: item.description,
    }));

  const taskDeadlines: CalendarItem[] = state.tasks
    .flatMap((task) => task.due && task.owner === account.id && !task.done ? [{
      id: `task-${task.id}`,
      title: task.title,
      date: task.due,
      allDay: true,
      category: 'deadline',
      location: 'Việc của tôi',
      notes: task.description,
    }] : []);

  const ticketDeadlines: CalendarItem[] = state.tickets
    .filter(
      (ticket) =>
        handlesTicket(account, ticket) &&
        ticket.dueDate &&
        !['done', 'rejected'].includes(ticket.status) &&
        !ticket.confirmedAt
    )
    .map((ticket) => ({
      id: `tkt-${ticket.id}`,
      title: ticket.title,
      date: ticket.dueDate!,
      allDay: true,
      category: 'deadline',
      location: 'Yêu cầu được gửi đến',
      notes: ticket.description,
    }));

  return [...appointments, ...publicEvents, ...taskDeadlines, ...ticketDeadlines].sort((a, b) =>
    a.date.localeCompare(b.date)
  );
}

export function remainingWeekCount(account: Account, state: OperationsState) {
  const today = localDay();
  const weekEnd = addDays(mondayOfWeek(today), 6);
  return buildCalendarItems(account, state).filter((item) => {
    const day = item.date.slice(0, 10);
    return day >= today && day <= weekEnd;
  }).length;
}

export function WorkCalendar({ account, state }: { account: Account; state: OperationsState }) {
  const today = localDay();
  const compact = typeof window !== 'undefined' && window.matchMedia('(max-width: 720px)').matches;
  const viewKey = `hsv-eiu:calendar-view:${account.id}:${compact ? 'compact' : 'wide'}`;
  const [view, setView] = useState<'month' | 'week' | 'agenda'>(() => {
    try {
      const savedView = window.localStorage.getItem(viewKey);
      if (savedView === 'month' || savedView === 'week' || savedView === 'agenda') return savedView;
    } catch {
      // The calendar is usable when browser storage is unavailable.
    }
    return compact ? 'agenda' : 'month';
  });

  function chooseView(mode: typeof view) {
    setView(mode);
    try {
      window.localStorage.setItem(viewKey, mode);
    } catch {
      // The selected view is still applied for the current page.
    }
  }

  const [anchorDate, setAnchorDate] = useState(today);
  const [catFilter, setCatFilter] = useState<'all' | CalendarCategory>('all');
  const [draftSlot, setDraftSlot] = useState<{ date: string; time?: string } | null>(null);
  const [allDayDraft, setAllDayDraft] = useState(false);
  const [selectedItem, setSelectedItem] = useState<CalendarItem | null>(null);
  const { edit, feedback } = useChange();

  const items = buildCalendarItems(account, state).filter(
    (item) => catFilter === 'all' || item.category === catFilter
  );

  function openCreate(date: string, time?: string) {
    setAllDayDraft(!time);
    setDraftSlot({ date, time });
  }

  function shiftPeriod(direction: -1 | 1) {
    if (view === 'month') {
      const [y, m] = anchorDate.split('-').map(Number);
      const next = new Date(Date.UTC(y, m - 1 + direction, 1));
      setAnchorDate(next.toISOString().slice(0, 10));
    } else {
      setAnchorDate(addDays(anchorDate, direction * 7));
    }
  }

  function saveEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const title = textField(data, 'title');
    const category = (data.get('category') as CalendarCategory) || 'personal';
    const startRaw = textField(data, 'date');
    const endRaw = textField(data, 'endDate');
    const location = textField(data, 'location');
    const notes = textField(data, 'notes');
    const scope = account.id === 'ct' && data.get('scope') === 'all' ? 'all' : 'own';

    void edit((current) => {
      if (!title) throw new Error('Nhập tên sự kiện.');
      if (!startRaw) throw new Error('Chọn thời gian bắt đầu.');
      if (endRaw && endRaw <= startRaw) throw new FieldErrors({ endDate: 'Thời gian kết thúc phải sau thời gian bắt đầu.' });
      return {
        ...current,
        appointments: [
          ...current.appointments,
          {
            id: crypto.randomUUID(),
            owner: account.id,
            title,
            category,
            allDay: allDayDraft,
            date: startRaw,
            endDate: endRaw || undefined,
            location,
            notes: notes || undefined,
            scope,
          },
        ],
      };
    }, 'Đã thêm vào lịch công tác.', form).then((saved) => {
      if (saved) setDraftSlot(null);
    });
  }

  // Month grid cells (6 rows x 7 cols = 42 days starting from Monday)
  const [yr, mo] = anchorDate.split('-').map(Number);
  const firstOfMonth = `${yr}-${String(mo).padStart(2, '0')}-01`;
  const gridStart = mondayOfWeek(firstOfMonth);
  const monthDays = Array.from({ length: 42 }, (_, idx) => addDays(gridStart, idx));

  // Week grid days (7 days from Monday)
  const weekStart = mondayOfWeek(anchorDate);
  const weekDays = Array.from({ length: 7 }, (_, idx) => addDays(weekStart, idx));
  const weekEnd = weekDays[6];

  const agendaItems = items.filter((item) => {
    const d = item.date.slice(0, 10);
    return d >= weekStart && d <= addDays(weekStart, 29);
  });

  return (
    <div className={styles.stack}>
      <div className={styles.panel}>
        <div className={styles.calToolbar}>
          <div className={styles.calNavGroup}>
            <button type="button" className={styles.secondary} onClick={() => setAnchorDate(today)}>
              Hôm nay
            </button>
            <button
              type="button"
              className={styles.secondary}
              aria-label="Khoảng trước"
              onClick={() => shiftPeriod(-1)}
            >
              <ChevronLeft size={17} aria-hidden="true" />
            </button>
            <button
              type="button"
              className={styles.secondary}
              aria-label="Khoảng sau"
              onClick={() => shiftPeriod(1)}
            >
              <ChevronRight size={17} aria-hidden="true" />
            </button>
            <span className={styles.calTitle}>
              {view === 'month'
                ? monthTitle(anchorDate)
                : `${dayLabel(weekStart)} – ${dayLabel(view === 'week' ? weekEnd : addDays(weekStart, 29))}`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className={styles.calViewSwitch} role="group" aria-label="Chế độ hiển thị lịch">
              {(
                [
                  ['month', 'Tháng'],
                  ['week', 'Tuần'],
                  ['agenda', 'Lịch trình'],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={view === mode}
                  onClick={() => chooseView(mode)}
                >
                  {label}
                </button>
              ))}
            </div>
            <button type="button" className={styles.primary} onClick={() => openCreate(today, '09:00')}>
              <CalendarPlus size={16} aria-hidden="true" />
              Thêm lịch
            </button>
          </div>
        </div>

        <div className={styles.calLegend} role="group" aria-label="Lọc theo loại sự kiện">
          <button
            type="button"
            className={styles.filterPill}
            aria-pressed={catFilter === 'all'}
            onClick={() => setCatFilter('all')}
          >
            Tất cả
          </button>
          {(Object.entries(CALENDAR_CATEGORY_LABELS) as Array<[CalendarCategory, string]>).map(
            ([cat, label]) => (
              <button
                key={cat}
                type="button"
                className={styles.filterPill}
                aria-pressed={catFilter === cat}
                onClick={() => setCatFilter(cat)}
              >
                <span className={styles.calDot} data-cat={cat} aria-hidden="true" />
                {label}
              </button>
            )
          )}
        </div>

        {feedback && <div className={styles.padded}>{feedback}</div>}

        {view === 'month' && (
          <div className={styles.calMonthScroll}>
            <div className={styles.calMonthGrid}>
              {WEEKDAY_NAMES.map((day) => (
                <div key={day} className={styles.calWeekdayHead}>
                  {day}
                </div>
              ))}
              {monthDays.map((dayIso) => {
                const inMonth = Number(dayIso.slice(5, 7)) === mo;
                const isToday = dayIso === today;
                const dayNumber = Number(dayIso.slice(8, 10));
                const dayEvents = items.filter((item) => item.date.slice(0, 10) === dayIso);
                return (
                  <div
                    key={dayIso}
                    className={`${styles.calDayCell} ${!inMonth ? styles.calDayMuted : ''} ${
                      isToday ? styles.calDayToday : ''
                    }`}
                  >
                    <button
                      type="button"
                      className={styles.calAddSlot}
                      aria-label={`${dayNumber} · Thêm lịch ngày ${dayLabel(dayIso)}`}
                      aria-current={isToday ? 'date' : undefined}
                      onClick={() => openCreate(dayIso)}
                    >
                      <span className={styles.calDayNum}>{dayNumber}</span>
                      <CalendarPlus size={15} aria-hidden="true" />
                    </button>
                    {dayEvents.slice(0, 3).map((ev) => (
                      <button
                        key={ev.id}
                        type="button"
                        data-cat={ev.category}
                        className={styles.calEventChip}
                        title={ev.title}
                        onClick={() => setSelectedItem(ev)}
                      >
                        {!ev.allDay && ev.date.includes('T') ? `${ev.date.slice(11, 16)} ` : ''}
                        {ev.title}
                      </button>
                    ))}
                    {dayEvents.length > 3 && (
                      <span className="text-[11px] font-semibold text-[var(--eiu-navy-primary)]">
                        +{dayEvents.length - 3} mục khác
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {view === 'week' && (
          <div className={styles.calMonthScroll}>
            <div className={styles.calWeekGrid}>
              {weekDays.map((dayIso, idx) => {
                const isToday = dayIso === today;
                const dayEvents = items.filter((item) => item.date.slice(0, 10) === dayIso);
                const allDayEvents = dayEvents.filter((item) => item.allDay || !item.date.includes('T'));
                return (
                  <div key={dayIso} className={styles.calWeekCol}>
                    <div className={styles.calWeekHead} data-today={isToday ? 'true' : undefined}>
                      {WEEKDAY_NAMES[idx]} · <span className={styles.serifNum}>{dayLabel(dayIso).slice(0, 5)}</span>
                    </div>
                    <div className={styles.calWeekSlot}>
                      <button
                        type="button"
                        className={`${styles.calAddSlot} ${styles.calWeekHourLabel}`}
                        aria-label={`Cả ngày · Thêm lịch ngày ${dayLabel(dayIso)}`}
                        onClick={() => openCreate(dayIso)}
                      >
                        Cả ngày <CalendarPlus size={15} aria-hidden="true" />
                      </button>
                      {allDayEvents.map((ev) => (
                        <button
                          key={ev.id}
                          type="button"
                          data-cat={ev.category}
                          className={styles.calEventChip}
                          onClick={() => setSelectedItem(ev)}
                        >
                          {ev.title}
                        </button>
                      ))}
                    </div>
                    {TIME_SLOTS.map((slot) => {
                      const hourPrefix = slot.slice(0, 2);
                      const slotEvents = dayEvents.filter(
                        (ev) => !ev.allDay && ev.date.includes('T') && ev.date.slice(11, 13) === hourPrefix
                      );
                      return (
                        <div key={slot} className={styles.calWeekSlot}>
                          <button
                            type="button"
                            className={`${styles.calAddSlot} ${styles.calWeekHourLabel}`}
                            aria-label={`${slot} · Thêm lịch ngày ${dayLabel(dayIso)}`}
                            onClick={() => openCreate(dayIso, slot)}
                          >
                            {slot} <CalendarPlus size={15} aria-hidden="true" />
                          </button>
                          {slotEvents.map((ev) => (
                            <button
                              key={ev.id}
                              type="button"
                              data-cat={ev.category}
                              className={styles.calEventChip}
                              onClick={() => setSelectedItem(ev)}
                            >
                              {ev.date.slice(11, 16)} {ev.title}
                            </button>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {view === 'agenda' && (
          <div>
            {agendaItems.length ? (
              Array.from(new Set(agendaItems.map((item) => item.date.slice(0, 10)))).map((dayIso) => (
                <div key={dayIso}>
                  <div className={styles.dayGroupHead} data-today={dayIso === today ? 'true' : undefined}>
                    <span className={styles.serifNum}>{dayLabel(dayIso)}</span>
                    {dayIso === today && <span>Hôm nay</span>}
                  </div>
                  <ul className={styles.list}>
                    {agendaItems
                      .filter((item) => item.date.slice(0, 10) === dayIso)
                      .map((item) => (
                        <li key={item.id}>
                          <button
                            type="button"
                            className={styles.rowLink}
                            onClick={() => setSelectedItem(item)}
                          >
                            <span className="flex items-center gap-3 min-w-0">
                              <span className={styles.calDot} data-cat={item.category} aria-hidden="true" />
                              <span className="min-w-0">
                                <strong>{item.title}</strong>
                                <small>
                                  {[
                                    item.allDay
                                      ? 'Cả ngày'
                                      : item.date.includes('T')
                                        ? item.date.slice(11, 16)
                                        : '',
                                    item.location,
                                  ]
                                    .filter(Boolean)
                                    .join(' · ')}
                                </small>
                              </span>
                            </span>
                            <span className={styles.tagChip} data-tone={item.category === 'personal' ? 'event' : item.category}>
                              {CALENDAR_CATEGORY_LABELS[item.category]}
                            </span>
                          </button>
                        </li>
                      ))}
                  </ul>
                </div>
              ))
            ) : (
              <Empty>Chưa có lịch công tác trong 30 ngày tới.</Empty>
            )}
          </div>
        )}
      </div>

      <Modal
        open={Boolean(draftSlot)}
        title="Thêm lịch"
        onClose={() => setDraftSlot(null)}
      >
        {draftSlot && (
          <OfficeForm className={styles.form} onSubmit={saveEvent} key={`${draftSlot.date}-${draftSlot.time || 'all'}`}>
            <Field label="Tên sự kiện">
              <input name="title" placeholder="Ví dụ: Họp chuẩn bị chương trình" required />
            </Field>
            <Field label="Loại sự kiện">
              <select name="category" defaultValue="personal">
                <option value="personal">Lịch cá nhân</option>
                <option value="meeting">Hội họp</option>
                <option value="deadline">Hạn xử lý</option>
                <option value="event">Sự kiện</option>
              </select>
            </Field>
            <label className={styles.checks}>
              <input
                type="checkbox"
                checked={allDayDraft}
                onChange={(event) => setAllDayDraft(event.target.checked)}
              />
              <span>Cả ngày</span>
            </label>
            <div className={styles.formGrid}>
              <Field label="Thời gian từ">
                <input
                  name="date"
                  type={allDayDraft ? 'date' : 'datetime-local'}
                  defaultValue={
                    allDayDraft
                      ? draftSlot.date
                      : `${draftSlot.date}T${draftSlot.time || '09:00'}`
                  }
                  required
                />
              </Field>
              <Field label="Thời gian đến">
                <input
                  name="endDate"
                  type={allDayDraft ? 'date' : 'datetime-local'}
                  defaultValue={
                    allDayDraft || Number(draftSlot.time?.slice(0, 2)) === 23
                      ? ''
                      : `${draftSlot.date}T${draftSlot.time
                        ? `${String(Number(draftSlot.time.slice(0, 2)) + 1).padStart(2, '0')}:${draftSlot.time.slice(3, 5)}`
                        : '10:30'}`
                  }
                />
              </Field>
            </div>
            <Field label="Địa điểm">
              <input name="location" placeholder="Ví dụ: Văn phòng Hội, 206.B06" />
            </Field>
            <Field label="Ghi chú">
              <textarea name="notes" placeholder="Nội dung chuẩn bị, thành phần tham dự…" />
            </Field>
            {account.id === 'ct' && (
              <Field label="Hiển thị">
                <select name="scope" defaultValue="own">
                  <option value="own">Tài khoản của tôi</option>
                  <option value="all">Tất cả tài khoản E-Office</option>
                </select>
              </Field>
            )}
            <div className={styles.dialogActions}>
              <button className={styles.primary}>Lưu sự kiện</button>
              <button type="button" className={styles.secondary} data-tone="danger" data-dismiss-dialog>
                Hủy
              </button>
            </div>
          </OfficeForm>
        )}
      </Modal>

      <Modal
        open={Boolean(selectedItem)}
        title="Chi tiết lịch công tác"
        onClose={() => setSelectedItem(null)}
      >
        {selectedItem && (
          <div className={`${styles.stack} ${styles.detail}`}>
            <div className={styles.detailHead}>
              <h3>{selectedItem.title}</h3>
              <span className={styles.tagChip}>
                {CALENDAR_CATEGORY_LABELS[selectedItem.category]}
              </span>
            </div>
            <p className={styles.serifNum}>
              Thời gian: {dayLabel(selectedItem.date)}
              {!selectedItem.allDay && selectedItem.date.includes('T')
                ? ` lúc ${selectedItem.date.slice(11, 16)}`
                : ' (Cả ngày)'}
              {selectedItem.endDate ? ` – ${dayLabel(selectedItem.endDate)}` : ''}
            </p>
            {selectedItem.location && <p>Địa điểm: {selectedItem.location}</p>}
            {selectedItem.notes && <p>{selectedItem.notes}</p>}
            {selectedItem.deletable && (
              <div className={styles.dialogActions}>
                <button
                  type="button"
                  className={styles.secondary}
                  data-tone="danger"
                  onClick={() => {
                    const targetId = selectedItem.id.replace(/^apt-/, '');
                    void edit(
                      (current) => ({
                        ...current,
                        appointments: current.appointments.filter((row) => row.id !== targetId),
                      }),
                      'Đã xóa lịch.'
                    ).then((ok) => {
                      if (ok) setSelectedItem(null);
                    });
                  }}
                >
                  <Trash2 size={15} aria-hidden="true" />
                  Xóa khỏi lịch
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
