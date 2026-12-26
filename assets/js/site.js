/* СлужуВтылу — один файл скриптов. Строгий режим, без глобальных утечек. */
(function () {
  'use strict';

  /* Мобильное меню */
  var burger = document.getElementById('burger');
  var nav = document.getElementById('nav');
  if (burger && nav) {
    burger.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  /* Фильтр вакансий по направлению */
  var list = document.getElementById('vac-list');
  var buttons = document.querySelectorAll('.chip-btn[data-filter]');
  if (list && buttons.length) {
    Array.prototype.forEach.call(buttons, function (btn) {
      btn.addEventListener('click', function () {
        var want = btn.getAttribute('data-filter') || '';
        Array.prototype.forEach.call(buttons, function (b) { b.classList.remove('is-on'); });
        btn.classList.add('is-on');
        Array.prototype.forEach.call(list.querySelectorAll('.vac'), function (card) {
          var city = card.getAttribute('data-city') || '';
          card.style.display = (!want || city === want) ? '' : 'none';
        });
      });
    });
  }

  /* «Узнать условия» — предзаполняем специальность в форме */
  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-spec]') : null;
    if (!el) return;
    var form = document.getElementById('lead-form');
    if (!form) return;
    var select = form.querySelector('select[name="specialty"]');
    if (select) {
      var want = el.getAttribute('data-spec');
      Array.prototype.forEach.call(select.options, function (o) {
        if (o.value === want) select.value = want;
      });
    }
  });

  /* Маска телефона +7 (___) ___-__-__ */
  var phone = document.querySelector('input[name="phone"]');
  if (phone) {
    phone.addEventListener('input', function () {
      var digits = phone.value.replace(/\D/g, '');
      if (digits.charAt(0) === '8') digits = '7' + digits.slice(1);
      if (digits.charAt(0) !== '7') digits = '7' + digits;
      digits = digits.slice(0, 11);
      var out = '+7';
      if (digits.length > 1) out += ' (' + digits.slice(1, 4);
      if (digits.length >= 5) out += ') ' + digits.slice(4, 7);
      if (digits.length >= 8) out += '-' + digits.slice(7, 9);
      if (digits.length >= 10) out += '-' + digits.slice(9, 11);
      phone.value = out;
    });
  }

  /* Отправка заявки: источник и страница уходят вместе с данными */
  var form = document.getElementById('lead-form');
  var note = document.getElementById('form-note');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = new FormData(form);
      var name = String(data.get('name') || '').trim();
      var tel = String(data.get('phone') || '').replace(/\D/g, '');
      if (name.length < 2) { if (note) { note.className = 'form-note err'; note.textContent = 'Укажите имя.'; } return; }
      if (tel.length < 11) { if (note) { note.className = 'form-note err'; note.textContent = 'Укажите телефон полностью.'; } return; }
      if (!data.get('consent')) { if (note) { note.className = 'form-note err'; note.textContent = 'Нужно согласие на обработку данных.'; } return; }
      if (String(data.get('company') || '').trim()) { return; }
      /* ЗАЯВКА ИДЁТ В BRO-CRM (Z2) — тем же путём, что с vosstanovim-dnr.ru:
         https://bro-crm.ru/api/public/lead, поля те же, источник свой. */
      var payload = {
        full_name: name,
        phone: String(data.get('phone') || ''),
        email: String(data.get('email') || '') || null,
        birth_date: null,
        position: String(data.get('specialty') || '') || String(data.get('city') || '') || null,
        experience: null,
        comment: ['Источник: sluguvtilu.ru', 'Страница: ' + location.pathname, location.search ? 'Метки: ' + location.search.replace(/^\?/, '') : ''].filter(Boolean).join(' | '),
        max_status: null,
        source: 'sluguvtilu.ru'
      };
      if (note) { note.className = 'form-note'; note.textContent = 'Отправляем…'; }
      fetch('https://bro-crm.ru/api/public/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).then(function (r) {
        if (!r.ok) throw new Error('код ' + r.status);
        return r.json().catch(function () { return null; });
      }).then(function (res) {
        if (note) { note.className = 'form-note ok'; note.textContent = 'Заявка принята. Менеджер перезвонит в течение часа в рабочее время.'; }
        form.reset();
      }).catch(function (err) {
        if (note) { note.className = 'form-note err'; note.textContent = 'Не удалось отправить: ' + err.message + '. Позвоните по телефону в шапке.'; }
      });
    });
  }
})();
