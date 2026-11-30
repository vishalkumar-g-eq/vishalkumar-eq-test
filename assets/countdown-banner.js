/**
 * Countdown banner: vanilla JS, no dependencies.
 * Behaviour lives in two custom elements. Each instance only touches its own
 * DOM, so multiple sections never conflict, and the theme editor can re-render
 * a section freely: connectedCallback starts the timer on the new markup and
 * disconnectedCallback clears the interval on the old markup.
 */
(function () {
  'use strict';

  if (!window.customElements) return;

  function pad(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function parseTarget(dateStr, timeStr, offset) {
    var d = /^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})$/.exec(String(dateStr || '').trim());
    if (!d) return NaN;
    var t = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(String(timeStr || '00:00').trim());
    if (!t) return NaN;
    var tz = /^[+-]\d{2}:\d{2}$/.test(offset || '') ? offset : 'Z';
    var iso =
      d[1] + '-' + pad(+d[2]) + '-' + pad(+d[3]) +
      'T' + pad(+t[1]) + ':' + t[2] + ':' + pad(+(t[3] || 0)) + tz;
    return Date.parse(iso);
  }

  if (!customElements.get('cdb-countdown')) {
    var CdbCountdown = function () {
      return Reflect.construct(HTMLElement, [], CdbCountdown);
    };
    CdbCountdown.prototype = Object.create(HTMLElement.prototype);
    CdbCountdown.prototype.constructor = CdbCountdown;
    Object.setPrototypeOf(CdbCountdown, HTMLElement);

    CdbCountdown.prototype.connectedCallback = function () {
      var self = this;
      this._target = parseTarget(
        this.getAttribute('data-date'),
        this.getAttribute('data-time'),
        this.getAttribute('data-offset')
      );

      if (isNaN(this._target)) {
        this.hidden = true;
        return;
      }

      this._refs = {
        days: this.querySelector('[data-unit="days"] [data-value]'),
        hours: this.querySelector('[data-unit="hours"] [data-value]'),
        minutes: this.querySelector('[data-unit="minutes"] [data-value]'),
        seconds: this.querySelector('[data-unit="seconds"] [data-value]'),
        timer: this.querySelector('[data-timer]'),
        title: this.querySelector('[data-title]'),
        message: this.querySelector('[data-expired]')
      };
      this._expired = false;
      this._tick = function () { self.tick(); };

      this.tick();
      if (!this._expired) {
        this._interval = window.setInterval(this._tick, 1000);
      }
    };

    CdbCountdown.prototype.disconnectedCallback = function () {
      if (this._interval) {
        window.clearInterval(this._interval);
        this._interval = null;
      }
    };

    CdbCountdown.prototype.set = function (key, value) {
      var el = this._refs[key];
      if (!el) return;
      var text = pad(value);
      if (el.textContent !== text) el.textContent = text;
    };

    CdbCountdown.prototype.tick = function () {
      var diff = this._target - Date.now();

      if (diff <= 0) {
        this.set('days', 0);
        this.set('hours', 0);
        this.set('minutes', 0);
        this.set('seconds', 0);
        this.expire();
        return;
      }

      var total = Math.floor(diff / 1000);
      var days = Math.floor(total / 86400);
      total -= days * 86400;
      var hours = Math.floor(total / 3600);
      total -= hours * 3600;
      var minutes = Math.floor(total / 60);
      var seconds = total - minutes * 60;

      this.set('days', days);
      this.set('hours', hours);
      this.set('minutes', minutes);
      this.set('seconds', seconds);
      this.setAttribute('data-ready', 'true');
    };

    CdbCountdown.prototype.expire = function () {
      this._expired = true;
      if (this._interval) {
        window.clearInterval(this._interval);
        this._interval = null;
      }
      this.setAttribute('data-ready', 'true');
      this.setAttribute('data-state', 'expired');

      if (this.getAttribute('data-show-expired') === 'true' && this._refs.message) {
        if (this._refs.timer) this._refs.timer.hidden = true;
        if (this._refs.title) this._refs.title.hidden = true;
        this._refs.message.hidden = false;
      }
    };

    customElements.define('cdb-countdown', CdbCountdown);
  }

  if (!customElements.get('cdb-banner')) {
    var CdbBanner = function () {
      return Reflect.construct(HTMLElement, [], CdbBanner);
    };
    CdbBanner.prototype = Object.create(HTMLElement.prototype);
    CdbBanner.prototype.constructor = CdbBanner;
    Object.setPrototypeOf(CdbBanner, HTMLElement);

    CdbBanner.prototype.connectedCallback = function () {
      var self = this;
      this._onClick = function (event) {
        var link = event.target && event.target.closest ? event.target.closest('[data-cdb-anchor]') : null;
        if (!link || !self.contains(link)) return;

        var id = link.getAttribute('data-cdb-anchor');
        var target = id ? document.getElementById(id) : null;
        if (!target) return; // let the browser handle the plain hash link

        event.preventDefault();

        var offset = parseInt(self.getAttribute('data-scroll-offset'), 10) || 0;
        var top = target.getBoundingClientRect().top + window.pageYOffset - offset;
        var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        window.scrollTo({ top: Math.max(top, 0), behavior: reduceMotion ? 'auto' : 'smooth' });

        if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      };
      this.addEventListener('click', this._onClick);
    };

    CdbBanner.prototype.disconnectedCallback = function () {
      if (this._onClick) this.removeEventListener('click', this._onClick);
    };

    customElements.define('cdb-banner', CdbBanner);
  }
})();