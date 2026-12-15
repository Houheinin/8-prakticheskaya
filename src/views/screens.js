import { api } from '../services/api.js';
import * as templates from './templates.js';

const number = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });
const calendarDate = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long' });

export const rubles = value => `${number.format(value)} ₽`;
export const hour = value => `${String(value).padStart(2, '0')}:00`;
export const interval = (start, length) => `${hour(start)}–${hour(start + length)}`;
export const formatDate = value => calendarDate.format(new Date(value + 'T12:00:00'));

export function makeElement(tag, text, className = '') {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}

const roomTypes = {
  desk: 'Рабочее место',
  meeting: 'Переговорная',
  office: 'Кабинет',
  hall: 'Зал',
};

function roomCard(room) {
  const card = templates.card();
  card.querySelector('.thumb').textContent = roomTypes[room.type] ?? 'Помещение';
  card.querySelector('h2').textContent = room.name;
  card.querySelector('.muted').textContent = `До ${room.capacity} чел.`;
  card.querySelector('.price').textContent = `${rubles(room.hourlyRate)}/ч`;
  const link = card.querySelector('a');
  link.href = `/spaces/${room.id}`;
  return card;
}

export async function mountScreen(app, { name, id }, { signal, show }) {
  if (name === 'home' || name === 'notFound') {
    show(templates[name]);
    return;
  }

  if (name === 'catalog') {
    show(templates.catalog);
    app.querySelector('#catalog-status').textContent = 'Загружаем каталог…';
    const rooms = await api.spaces();
    if (signal.aborted) return;
    app.querySelector('#catalog-count').textContent = rooms.length ? `Найдено помещений: ${rooms.length}` : '';
    app.querySelector('#catalog-status').textContent = rooms.length ? '' : 'В каталоге пока нет помещений.';
    app.querySelector('#space-list').append(...rooms.map(roomCard));
    return;
  }

  show('<p class="notice" role="status">Загружаем данные…</p>');
  if (name === 'detail') {
    const [room, services] = await Promise.all([api.space(id), api.services()]);
    if (signal.aborted) return;
    show(templates.detail, room.name);
    app.querySelector('.thumb').textContent = roomTypes[room.type] ?? 'Помещение';
    app.querySelector('#space-name').textContent = room.name;
    app.querySelector('#space-description').textContent = room.description;
    app.querySelector('#space-capacity').textContent = `До ${room.capacity} участников`;
    const extras = services.filter(service => room.services.includes(service.id));
    app.querySelector('#space-services').textContent = extras.length
      ? `Доступные услуги: ${extras.map(service => service.name).join(', ')}.`
      : 'Дополнительные услуги отсутствуют.';
    app.querySelector('#space-rate').textContent = `${rubles(room.hourlyRate)}/ч`;
    app.querySelector('#start-booking').href = `/booking/${room.id}/1`;
    return;
  }

  if (name === 'confirmation') {
    const booking = await api.booking(id);
    if (signal.aborted) return;
    const room = await api.space(booking.spaceId);
    if (signal.aborted) return;
    show(templates.confirmation);
    app.querySelector('#booking-result').append(
      makeElement('p', `Бронь № ${booking.id} · ${rubles(booking.total)}`, 'price'),
      makeElement('p', `${room.name} · ${formatDate(booking.date)} · ${interval(booking.startHour, booking.hours)}`),
    );
    return;
  }

  const [bookings, rooms] = await Promise.all([api.bookings(), api.spaces()]);
  if (signal.aborted) return;
  show(templates.history);
  const list = app.querySelector('#bookings-list');
  const mine = bookings.filter(booking => booking.seed === false).reverse();
  if (mine.length === 0) list.append(makeElement('p', 'У вас пока нет бронирований.', 'notice'));
  for (const booking of mine) {
    const room = rooms.find(item => item.id === booking.spaceId);
    const card = makeElement('article', '', 'panel');
    const link = makeElement('a', `${room?.name ?? 'Помещение'} · № ${booking.id}`);
    link.href = `/confirmation/${booking.id}`;
    link.setAttribute('data-route', '');
    const heading = makeElement('h2', '');
    heading.append(link);
    card.append(heading, makeElement('p',
      `${formatDate(booking.date)} · ${interval(booking.startHour, booking.hours)} · ${rubles(booking.total)}`));
    list.append(card);
  }
}
