import { calculatePrice } from '../domain/pricing.js';
import { findFreeStart, firstInvalidStep, validateStep } from '../domain/validation.js';
import { api } from '../services/api.js';
import { createDraftStore } from '../state/draft.js';
import { formatDate, interval, makeElement, rubles } from './screens.js';
import * as templates from './templates.js';

const store = createDraftStore();
let pending = false;
let refreshControls;
let feedback;

const bookingPath = (id, step) => `/booking/${id}/${step}`;

function priceRows(breakdown) {
  const rows = makeElement('dl', '', 'price-breakdown');
  for (const [label, amount] of [
    ['Аренда', breakdown.rent], ['Услуги', breakdown.extras], ['Скидка', breakdown.discount],
  ]) {
    rows.append(makeElement('dt', label), makeElement('dd', rubles(amount)));
  }
  return rows;
}

function bindControls(content, step, room, rooms, rules, availableServices, changeRoom) {
  const draft = store.draft;
  const heading = content.querySelector('h2');
  heading.tabIndex = -1;

  if (step === 1) {
    const select = content.querySelector('select');
    for (const option of rooms) {
      select.add(new Option(option.name, option.id, false, option.id === draft.spaceId));
    }
    select.addEventListener('change', () => changeRoom(Number(select.value)));
    content.append(makeElement('p', `Вместимость: до ${room.capacity} чел.`, 'muted'));
  } else if (step === 2) {
    for (const field of content.querySelectorAll('input')) field.value = draft[field.name] ?? '';
    const { tariffs, today } = rules;
    const date = content.querySelector('[name="date"]');
    const start = content.querySelector('[name="startHour"]');
    const hours = content.querySelector('[name="hours"]');
    date.min = today;
    start.min = tariffs.openHour;
    start.max = tariffs.closeHour - 1;
    hours.min = tariffs.minHours;
    hours.max = tariffs.maxHours;
    content.querySelector('[name="people"]').max = room.capacity;
  } else if (step === 3) {
    const options = content.querySelector('#service-options');
    if (availableServices.length === 0) {
      options.append(makeElement('p', 'Для этого помещения дополнительные услуги недоступны.'));
    }
    for (const service of availableServices) {
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.name = 'serviceIds';
      checkbox.value = service.id;
      checkbox.checked = draft.serviceIds.includes(service.id);
      const label = makeElement('label', `${service.name} · +${rubles(service.price)}`, 'check');
      label.prepend(checkbox);
      options.append(label);
    }
    if (!validateStep(3, draft, room, rules).valid) {
      const repair = makeElement('button', 'Снять недоступные и повторяющиеся услуги', 'secondary');
      repair.type = 'button';
      repair.addEventListener('click', () => {
        store.update({ serviceIds: draft.serviceIds.filter((id, index, ids) =>
          room.services.includes(id) && ids.indexOf(id) === index) });
        repair.remove();
        content.dispatchEvent(new Event('input', { bubbles: true }));
      });
      options.append(repair);
    }
  } else {
    const selected = availableServices.filter(service => draft.serviceIds.includes(service.id));
    const breakdown = calculatePrice(room, draft, availableServices, rules.tariffs);
    content.querySelector('#review').append(
      makeElement('p', room.name, 'review-name'),
      makeElement('p', `${formatDate(draft.date)} · ${interval(draft.startHour, draft.hours)}`),
      makeElement('p', `Участников: ${draft.people}`),
      makeElement('p', selected.length
        ? `Услуги: ${selected.map(service => `${service.name} (${rubles(service.price)})`).join(', ')}`
        : 'Без дополнительных услуг'),
      priceRows(breakdown),
      makeElement('p', `К оплате по расчёту: ${rubles(breakdown.total)}`, 'review-name'),
    );
  }
  heading.focus();
}

function showFieldErrors(content, issue, errors, focus = false) {
  content.querySelectorAll('.field-error').forEach(element => element.remove());
  content.querySelectorAll('[aria-invalid]').forEach(element => {
    element.removeAttribute('aria-invalid');
    element.removeAttribute('aria-describedby');
  });
  let firstField;
  for (const [name, message] of Object.entries(errors)) {
    const field = content.querySelector(name === 'serviceIds' ? 'fieldset' : `[name="${name}"]`);
    if (!field) continue;
    const description = makeElement('span', message, 'field-error');
    description.id = `error-${name}`;
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-describedby', description.id);
    field.after(description);
    firstField ??= field.matches('fieldset') ? field.querySelector('input, button') : field;
  }
  if (focus) (firstField ?? issue).focus();
}

export async function mountBooking(app, { id, step }, { signal, navigate, show }) {
  const [rooms, services, tariffs, meta] = await Promise.all([
    api.spaces(), api.services(), api.tariffs(), api.meta(),
  ]);
  if (signal.aborted) return;
  const room = rooms.find(option => option.id === id);
  if (!room) {
    show(templates.notFound, 'Помещение не найдено');
    return;
  }

  const rules = { today: meta.today, tariffs };
  const path = bookingPath(id, step);
  const notice = feedback?.path === path ? feedback : null;
  feedback = null;
  const previousRoom = store.draft.spaceId;
  if (previousRoom !== id) {
    store.update({
      spaceId: id,
      serviceIds: [...new Set(store.draft.serviceIds.filter(service => room.services.includes(service)))],
    });
  }
  const required = previousRoom === null && step > 1 ? 1 : firstInvalidStep(store.draft, room, rules);
  if (required && required < step) {
    feedback = { path: bookingPath(id, required), message: 'Заполните обязательные данные этого шага.' };
    return navigate(feedback.path, { replace: true });
  }

  show(templates.booking, `Шаг ${step} из 4 · Оформление бронирования`);
  app.querySelector(`.steps [data-step="${step}"]`).setAttribute('aria-current', 'step');
  const form = app.querySelector('#booking-form');
  const content = app.querySelector('#step-content');
  const issue = app.querySelector('#form-error');
  const availability = app.querySelector('#availability');
  const next = app.querySelector('#next-step');
  const previous = app.querySelector('#prev-step');
  const cancel = app.querySelector('#cancel-draft');
  const availableServices = services.filter(service => room.services.includes(service.id));
  content.innerHTML = templates[`step${step}`];

  function setIssue(message, errors = {}, { focus = false, history = false } = {}) {
    issue.textContent = message;
    if (history) {
      const link = makeElement('a', 'Проверить мои бронирования');
      link.href = '/my-bookings';
      link.setAttribute('data-route', '');
      issue.append(' ', link);
    }
    showFieldErrors(content, issue, errors, focus);
  }

  function drawSummary() {
    const draft = store.draft;
    const summary = app.querySelector('#summary');
    const total = app.querySelector('#total');
    const storage = app.querySelector('#storage-warning');
    storage.hidden = store.storageAvailable;
    summary.replaceChildren(
      makeElement('p', room.name, 'review-name'),
      makeElement('p', `${rubles(room.hourlyRate)}/ч`, 'muted'),
    );
    total.textContent = 'Итого: — ₽';
    const incomplete = firstInvalidStep(draft, room, rules);
    if (incomplete) return;
    const breakdown = calculatePrice(room, draft, availableServices, tariffs);
    summary.append(priceRows(breakdown));
    total.textContent = `Итого: ${rubles(breakdown.total)}`;
  }

  function updateButtons() {
    if (signal.aborted) return;
    form.setAttribute('aria-busy', String(pending));
    for (const control of form.querySelectorAll('button, input, select')) control.disabled = pending;
    next.textContent = pending && step === 4 ? 'Отправляем…' : step === 4 ? 'Подтвердить' : 'Продолжить';
  }

  async function checkAvailability(date, hours) {
    availability.textContent = 'Проверяем занятые интервалы…';
    try {
      const blocked = await api.bookings({ spaceId: id, date });
      if (signal.aborted || store.draft.date !== date || store.draft.hours !== hours) return;
      const suggestion = findFreeStart(blocked, hours, tariffs);
      const times = [...blocked].sort((a, b) => a.startHour - b.startHour)
        .map(item => interval(item.startHour, item.hours));
      availability.replaceChildren(makeElement('p',
        times.length ? `Занято: ${times.join(', ')}.` : 'Занятых интервалов нет.'));
      if (suggestion === null) {
        availability.append(makeElement('p', 'Выберите другую дату или меньшую длительность.'));
        return;
      }
      const suggest = makeElement('button', `Выбрать ${interval(suggestion, hours)}`, 'secondary');
      suggest.type = 'button';
      suggest.addEventListener('click', () => {
        const start = content.querySelector('[name="startHour"]');
        start.value = suggestion;
        start.dispatchEvent(new Event('input', { bubbles: true }));
        start.focus();
      });
      availability.append(suggest);
    } catch {
      if (!signal.aborted && store.draft.date === date && store.draft.hours === hours) {
        availability.textContent = 'Не удалось получить интервалы. Выберите другое время или дату.';
      }
    }
  }

  bindControls(content, step, room, rooms, rules, availableServices, nextRoom => {
    navigate(bookingPath(nextRoom, 1), { replace: true });
  });

  refreshControls = updateButtons;
  updateButtons();
  drawSummary();
  if (notice) setIssue(notice.message, notice.errors, { focus: true });
  if (notice?.conflict && step === 2) checkAvailability(store.draft.date, store.draft.hours);

  form.addEventListener('input', event => {
    const field = event.target;
    if (step === 2 && field.name) {
      if (field.name === 'date' || field.name === 'hours') availability.replaceChildren();
      store.update({ [field.name]: field.type === 'number'
        ? (Number.isFinite(field.valueAsNumber) ? field.valueAsNumber : null)
        : field.value });
    } else if (step === 3) {
      store.update({
        serviceIds: Array.from(content.querySelectorAll('input:checked'), input => input.value),
      });
      content.querySelector('#service-options button')?.remove();
    }
    setIssue('');
    drawSummary();
  });

  previous.addEventListener('click', () => {
    navigate(step === 1 ? `/spaces/${id}` : bookingPath(id, step - 1));
  });
  cancel.addEventListener('click', () => {
    if (window.confirm('Удалить черновик бронирования?')) {
      store.reset();
      navigate(`/spaces/${id}`, { replace: true });
    }
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (pending) return;
    const draft = store.draft;

    if (step < 4) {
      const check = validateStep(step, draft, room, rules);
      if (!check.valid) {
        setIssue('Исправьте выделенные поля.', check.errors, { focus: true });
        return;
      }
      navigate(bookingPath(id, step + 1));
      return;
    }

    function returnTo(target, message, errors, conflict = false) {
      feedback = { path: bookingPath(id, target), message, errors, conflict };
      return navigate(feedback.path, { replace: true });
    }

    const invalid = firstInvalidStep(draft, room, rules);
    if (invalid) {
      return returnTo(invalid, 'Исправьте выделенные поля.', validateStep(invalid, draft, room, rules).errors);
    }
    pending = true;
    updateButtons();
    setIssue('');
    try {
      const booking = await api.createBooking(draft);
      if (store.draft === draft) store.reset();
      if (!signal.aborted) navigate(`/confirmation/${booking.id}`, { replace: true });
    } catch (error) {
      if (signal.aborted) return;
      if (error.status === 409) {
        returnTo(2, error.message, { startHour: 'Выберите свободное время.' }, true);
      } else if (error.status === 422) {
        let currentRules = rules;
        try {
          currentRules = { ...rules, today: (await api.meta()).today };
        } catch {
          // The POST message can still guide the user if the follow-up GET fails.
        }
        if (signal.aborted) return;
        const invalidStep = firstInvalidStep(draft, room, currentRules);
        const field = /помещени/i.test(error.message) ? 'spaceId'
          : /услуг/i.test(error.message) ? 'serviceIds'
          : /вместимост/i.test(error.message) ? 'people'
          : /дат/i.test(error.message) ? 'date' : 'startHour';
        const stepForField = field === 'spaceId' ? 1 : field === 'serviceIds' ? 3 : 2;
        returnTo(invalidStep ?? stepForField, error.message,
          invalidStep ? validateStep(invalidStep, draft, room, currentRules).errors : { [field]: error.message });
      } else {
        setIssue('Ответ от сервера не получен или сервер вернул ошибку. Черновик сохранён. Перед повтором проверьте историю.',
          {}, { focus: true, history: true });
      }
    } finally {
      pending = false;
      refreshControls?.();
    }
  });
}
