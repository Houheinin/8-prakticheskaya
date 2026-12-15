export const home = `<section class="panel"><h1>Найдите место для продуктивной работы</h1><p>Выберите помещение, время и услуги. Оформите бронирование онлайн.</p><a class="button" data-route href="/spaces">Открыть каталог</a></section>`;
export const catalog = `<h1>Каталог помещений</h1><p class="muted" id="catalog-count"></p><div id="catalog-status" role="status"></div><section class="grid" id="space-list" aria-label="Помещения"></section>`;
export const detail = `
  <h1 id="space-name">Помещение</h1>
  <a class="back-link" data-route href="/spaces">← В каталог</a>
  <div class="layout">
    <section class="panel stack">
      <div class="thumb">Помещение</div>
      <p id="space-description"></p>
      <p id="space-capacity"></p>
      <p id="space-services"></p>
    </section>
    <aside class="panel">
      <p class="price" id="space-rate"></p>
      <p class="muted">Оплата в учебном кейсе не производится.</p>
      <a class="button" id="start-booking" data-route>Забронировать</a>
    </aside>
  </div>`;
export const booking = `
  <a data-route href="/spaces">← Каталог</a>
  <h1>Оформление бронирования</h1>
  <ol class="steps" aria-label="Этапы">
    <li data-step="1">1. Помещение</li><li data-step="2">2. Дата и время</li>
    <li data-step="3">3. Услуги</li><li data-step="4">4. Проверка</li>
  </ol>
  <p id="storage-warning" class="notice" role="status" hidden>Хранилище браузера недоступно. После обновления введённые данные могут пропасть.</p>
  <div class="layout">
    <section class="panel">
      <form id="booking-form" class="stack" novalidate>
        <div id="step-content"></div>
        <div id="form-error" class="error" role="alert" tabindex="-1"></div>
        <div id="availability" class="availability" aria-live="polite"></div>
        <div class="actions">
          <button type="button" class="secondary" id="prev-step">Назад</button>
          <button type="submit" id="next-step">Продолжить</button>
        </div>
        <button type="button" class="secondary" id="cancel-draft">Отменить оформление</button>
      </form>
    </section>
    <aside class="panel" aria-label="Расчёт стоимости">
      <h2>Ваше бронирование</h2>
      <div aria-live="polite" aria-atomic="true">
        <div id="summary"></div>
        <p class="price" id="total">Итого: — ₽</p>
      </div>
    </aside>
  </div>`;
export const step1 = `<h2>Помещение</h2><label>Выбранное помещение<select id="space-select" name="spaceId" required></select></label>`;
export const step2 = `
  <h2>Дата и время</h2>
  <div class="time-fields">
    <div><label for="booking-date">Дата</label><input id="booking-date" name="date" type="date" required></div>
    <div><label for="booking-start">Начало (час)</label><input id="booking-start" name="startHour" type="number" step="1" required></div>
    <div><label for="booking-hours">Продолжительность (ч)</label><input id="booking-hours" name="hours" type="number" step="1" required></div>
    <div><label for="booking-people">Количество участников</label><input id="booking-people" name="people" type="number" min="1" step="1" required></div>
  </div>`;
export const step3 = `<h2>Дополнительные услуги</h2><fieldset><legend>Выберите услуги</legend><div id="service-options" class="stack"></div></fieldset>`;
export const step4 = `<h2>Проверьте данные</h2><div id="review" class="stack"></div>`;
export const confirmation = `<h1>Бронирование оформлено</h1><section class="panel"><div id="booking-result"></div><div class="actions"><a class="button" data-route href="/my-bookings">Мои бронирования</a><a class="button secondary" data-route href="/spaces">В каталог</a></div></section>`;
export const history = `<h1>Мои бронирования</h1><div id="bookings-list" class="grid"></div>`;
export const notFound = `<section class="panel"><h1>404 — Страница не найдена</h1><a class="button" data-route href="/">На главную</a></section>`;
export const card = ()=>{const el=document.createElement('article');el.className='space-card stack';el.innerHTML='<div class="thumb">Помещение</div><h2></h2><p class="muted"></p><p class="price"></p><a class="button" data-route>Подробнее</a>';return el};
