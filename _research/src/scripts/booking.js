(function initializeBookingQueue(browser, source, initCommand) {
  const enqueue = (api, args) => api.q.push(args);
  browser.Cal = browser.Cal || function () {
    const calendar = browser.Cal;
    const args = arguments;
    if (!calendar.loaded) {
      calendar.ns = {};
      calendar.q = calendar.q || [];
      browser.document.head.appendChild(browser.document.createElement('script')).src = source;
      calendar.loaded = true;
    }
    if (args[0] === initCommand) {
      const namespaceApi = function () { enqueue(namespaceApi, arguments); };
      const namespace = args[1];
      namespaceApi.q = [];
      if (typeof namespace === 'string') {
        calendar.ns[namespace] = calendar.ns[namespace] || namespaceApi;
        enqueue(calendar.ns[namespace], args);
        enqueue(calendar, ['initNamespace', namespace]);
      } else {
        enqueue(calendar, args);
      }
      return;
    }
    enqueue(calendar, args);
  };
})(window, 'https://app.cal.com/embed/embed.js', 'init');

Cal('init', '30m', { origin: 'https://app.cal.com' });
Cal.config = Cal.config || {};
Cal.config.forwardQueryParams = true;
// Brand the booking modal with the site accents (light: header blue, dark: site accent).
Cal.ns['30m']('ui', {
  hideEventTypeDetails: false,
  layout: 'month_view',
  cssVarsPerTheme: {
    light: { 'cal-brand': '#265e75', 'cal-brand-emphasis': '#174a63', 'cal-brand-text': '#ffffff' },
    dark: { 'cal-brand': '#e9b66e', 'cal-brand-emphasis': '#f0c98f', 'cal-brand-text': '#32302f' },
  },
});
document.querySelector('.contact-postcard__book').addEventListener('click', function (event) {
  const booking = Cal.ns['30m'];
  if (!booking.instance || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  booking('modal', {
    calLink: new URL(this.href).pathname.slice(1),
    config: { layout: 'month_view', useSlotsViewOnSmallScreen: 'true' },
  });
  event.preventDefault();
});
