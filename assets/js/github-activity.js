(() => {
  const panel = document.querySelector('#github-activity');
  if (!panel) return;

  const summary = panel.querySelector('[data-github-summary]');
  const content = panel.querySelector('[data-github-calendar]');
  const scroller = panel.querySelector('.github-calendar-scroll');
  const calendar = panel.querySelector('.github-calendar');
  const dayLabel = panel.querySelector('[data-github-day]');
  const calendarYear = 2026;
  const dayFormat = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' });
  const monthFormat = new Intl.DateTimeFormat('en', { month: 'short', timeZone: 'UTC' });
  const numberFormat = new Intl.NumberFormat('en');
  const dayInMs = 86400000;
  let displayedData = '';
  let buttons = [];

  const readDays = async (url) => {
    const response = await fetch(url, { signal: AbortSignal.timeout(6500) });
    if (!response.ok) throw new Error('Contribution feed unavailable');
    const payload = await response.json();
    const days = Array.isArray(payload) ? payload : payload.contributions;
    if (!Array.isArray(days) || days[0]?.date !== `${calendarYear}-01-01` || days.length > 366 || !days.every((day, i) =>
      day && /^\d{4}-\d{2}-\d{2}$/.test(day.date) && day.date.startsWith(`${calendarYear}-`) &&
      Number.isFinite(Date.parse(day.date)) &&
      Number.isSafeInteger(day.count) && day.count >= 0 &&
      Number.isInteger(day.level) && day.level >= 0 && day.level <= 4 &&
      (i === 0 || Date.parse(day.date) - Date.parse(days[i - 1].date) === dayInMs)
    )) throw new Error('Invalid contribution calendar');

    return days;
  };

  const placeLabel = (fragment, text, row, column, span = 1) => {
    const label = document.createElement('span');
    label.textContent = text;
    label.setAttribute('aria-hidden', 'true');
    label.style.gridArea = `${row} / ${column} / span 1 / span ${span}`;
    fragment.append(label);
  };

  const render = (days) => {
    const serialized = JSON.stringify(days);
    if (serialized === displayedData) return;
    const focusedDate = calendar.contains(document.activeElement) ? document.activeElement.dataset.date : '';
    const showLatest = !displayedData || scroller.scrollLeft + scroller.clientWidth >= scroller.scrollWidth - 8;
    displayedData = serialized;

    const first = new Date(days[0].date);
    const offset = first.getUTCDay();
    const weeks = Math.ceil((offset + days.length) / 7);
    calendar.style.setProperty('--activity-weeks', weeks);
    const fragment = document.createDocumentFragment();
    placeLabel(fragment, 'Mon', 3, 1);
    placeLabel(fragment, 'Wed', 5, 1);
    placeLabel(fragment, 'Fri', 7, 1);

    buttons = days.map(({ date, count, level }, i) => {
      const day = new Date(date);
      const week = Math.floor((offset + i) / 7);
      const column = week + 2;
      if (day.getUTCDate() === 1 && weeks - week >= 2) {
        placeLabel(fragment, monthFormat.format(day), 1, column, 2);
      }
      const button = document.createElement('button');
      button.className = 'github-day';
      button.type = 'button';
      button.tabIndex = -1;
      button.dataset.date = date;
      button.dataset.level = level;
      button.dataset.index = i;
      button.style.gridArea = `${day.getUTCDay() + 2} / ${column}`;
      button.setAttribute('aria-label', `${dayFormat.format(day)} · ${numberFormat.format(count)} ${count === 1 ? 'contribution' : 'contributions'}`);
      fragment.append(button);
      return button;
    });

    calendar.replaceChildren(fragment);
    const today = new Date().toISOString().slice(0, 10);
    const active = buttons.find(button => button.dataset.date === focusedDate) ??
      buttons.findLast(button => button.dataset.date <= today) ?? buttons[0];
    active.tabIndex = 0;
    dayLabel.textContent = active.getAttribute('aria-label');
    const total = days.reduce((sum, day) => sum + day.count, 0);
    summary.textContent = `${numberFormat.format(total)} ${total === 1 ? 'contribution' : 'contributions'} in ${calendarYear}`;
    content.hidden = false;
    if (showLatest) scroller.scrollLeft = scroller.scrollWidth;
    if (focusedDate) active.focus({ preventScroll: true });
  };

  calendar.addEventListener('pointerover', (event) => {
    const day = event.target.closest('button.github-day');
    if (day) dayLabel.textContent = day.getAttribute('aria-label');
  });

  calendar.addEventListener('focusin', (event) => {
    const day = event.target.closest('button.github-day');
    if (!day) return;
    calendar.querySelector('[tabindex="0"]').tabIndex = -1;
    day.tabIndex = 0;
    dayLabel.textContent = day.getAttribute('aria-label');
  });

  calendar.addEventListener('keydown', (event) => {
    const offsets = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 };
    const offset = offsets[event.key];
    if (!offset || !event.target.matches('button.github-day')) return;
    event.preventDefault();
    buttons[Number(event.target.dataset.index) + offset]?.focus();
  });

  const load = async () => {
    try {
      render(await readDays('./assets/data/github-contributions.json'));
    } catch {
      // The profile link remains available while the public feed loads.
    }
    try {
      render(await readDays(`https://github-contributions-api.jogruber.de/v4/tanujranjith?y=${calendarYear}`));
    } catch {
      // Keep the dated local snapshot and the profile link if the feed is down.
    }
  };

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        load();
      }
    }, { rootMargin: '320px' });
    observer.observe(panel);
  } else {
    load();
  }
})();
