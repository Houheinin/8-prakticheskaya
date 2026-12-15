function isCalendarDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T12:00:00');
  const [year, month, day] = value.split('-').map(Number);
  return date.getFullYear() === year && date.getMonth() + 1 === month && date.getDate() === day;
}

export function validateStep(step, draft, room, { today, tariffs }) {
  const errors = {};
  if (step === 1 && (!room || draft.spaceId !== room.id)) {
    errors.spaceId = 'Выберите помещение.';
  }
  if (step === 2) {
    const { date, startHour, hours, people } = draft;
    const { openHour, closeHour, minHours, maxHours } = tariffs;
    if (!isCalendarDate(date)) {
      errors.date = 'Укажите действительную дату.';
    } else if (date < today) {
      errors.date = 'Выберите сегодняшнюю или более позднюю дату.';
    }

    if (!Number.isInteger(startHour) || startHour < openHour || startHour >= closeHour) {
      errors.startHour = `Укажите целый час от ${openHour} до ${closeHour - 1}.`;
    }
    if (!Number.isInteger(hours) || hours < minHours || hours > maxHours) {
      errors.hours = `Укажите длительность от ${minHours} до ${maxHours} целых часов.`;
    } else if (!errors.startHour && startHour + hours > closeHour) {
      errors.hours = `Бронирование должно закончиться не позже ${closeHour}:00.`;
    }
    if (!Number.isInteger(people) || people < 1 || people > room.capacity) {
      errors.people = `Укажите целое число участников от 1 до ${room.capacity}.`;
    }
  }
  if (step === 3) {
    const ids = draft.serviceIds;
    if (!Array.isArray(ids) || new Set(ids).size !== ids.length ||
        ids.some(id => !room.services.includes(id))) {
      errors.serviceIds = 'Выберите только доступные услуги без повторов.';
    }
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function firstInvalidStep(draft, room, rules) {
  return [1, 2, 3].find(step => !validateStep(step, draft, room, rules).valid);
}

export function findFreeStart(bookings, hours, { openHour, closeHour }) {
  for (let start = openHour; start + hours <= closeHour; start += 1) {
    const overlaps = bookings.some(booking =>
      start < booking.startHour + booking.hours && booking.startHour < start + hours);
    if (!overlaps) return start;
  }
  return null;
}
