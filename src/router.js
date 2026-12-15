const routes = [
  [/^\/$/, 'home', 'Главная'],
  [/^\/spaces$/, 'catalog', 'Каталог помещений'],
  [/^\/spaces\/(\d+)$/, 'detail', 'Помещение'],
  [/^\/booking\/(\d+)\/([1-4])$/, 'booking', 'Оформление бронирования'],
  [/^\/confirmation\/(\d+)$/, 'confirmation', 'Подтверждение'],
  [/^\/my-bookings$/, 'history', 'Мои бронирования'],
];

export function matchRoute(path) {
  for (const [pattern, name, title] of routes) {
    const match = pattern.exec(path);
    if (match) return { name, title, id: Number(match[1]), step: Number(match[2]) };
  }
  return { name: 'notFound', title: 'Страница не найдена' };
}

export function startRouter(render) {
  let controller;
  const navLinks = document.querySelectorAll('header a[data-route]');

  function display() {
    controller?.abort();
    controller = new AbortController();
    const path = location.pathname;
    for (const link of navLinks) {
      if (link.pathname === path) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    return render(matchRoute(path), { signal: controller.signal, navigate, retry: display });
  }

  function navigate(url, { replace = false } = {}) {
    const current = location.pathname + location.search + location.hash;
    if (url !== current) {
      if (replace) history.replaceState(null, '', url);
      else history.pushState(null, '', url);
      window.scrollTo(0, 0);
    }
    return display();
  }

  document.addEventListener('click', event => {
    const link = event.target.closest('a[data-route]');
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
        link.target || link.hasAttribute('download') ||
        !link.hasAttribute('href') || link.origin !== location.origin) return;
    event.preventDefault();
    navigate(link.pathname + link.search + link.hash);
  });
  window.addEventListener('popstate', display);
  display();
}
