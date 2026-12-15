import { startRouter } from './router.js';
import { mountBooking } from './views/booking.js';
import { mountScreen } from './views/screens.js';
import { notFound } from './views/templates.js';

const app = document.querySelector('#app');

startRouter(async (route, context) => {
  const { signal, retry } = context;
  function show(html, title = route.title) {
    if (signal.aborted) return;
    document.title = `${title} | SpaceBook`;
    app.innerHTML = html;
    if (app.querySelector('h1')) app.focus({ preventScroll: true });
  }

  try {
    if (route.name === 'booking') {
      show('<p class="notice" role="status">Загружаем оформление…</p>');
      await mountBooking(app, route, { ...context, show });
    } else {
      await mountScreen(app, route, { signal, show });
    }
  } catch (error) {
    if (signal.aborted) return;
    if (error.status === 404) {
      show(notFound, 'Страница не найдена');
      return;
    }
    show('<section class="panel"><h1>Не удалось загрузить страницу</h1><p role="alert"></p><button type="button">Повторить попытку</button></section>', 'Ошибка загрузки');
    app.querySelector('[role="alert"]').textContent = error.status
      ? error.message
      : 'Проверьте подключение и повторите попытку.';
    app.querySelector('button').addEventListener('click', retry);
  }
});
