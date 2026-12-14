(function (root) {
  'use strict';

  var MAX_PDF_BYTES = 2 * 1024 * 1024;
  var RECAPTCHA_SITE_KEY = '6LfYzFwtAAAAAL992gvIk1OasKih9LqYolz7-Opn';

  var VALID_BR_DDDS = new Set([
    11, 12, 13, 14, 15, 16, 17, 18, 19,
    21, 22, 24, 27, 28,
    31, 32, 33, 34, 35, 37, 38,
    41, 42, 43, 44, 45, 46, 47, 48, 49,
    51, 53, 54, 55,
    61, 62, 63, 64, 65, 66, 67, 68, 69,
    71, 73, 74, 75, 77, 79,
    81, 82, 83, 84, 85, 86, 87, 88, 89,
    91, 92, 93, 94, 95, 96, 97, 98, 99
  ]);

  function normalizeCandidateName(raw) {
    return String(raw || '').trim().replace(/\s+/g, ' ');
  }

  function validateCandidateName(raw) {
    var value = normalizeCandidateName(raw);
    if (!value) {
      return { valid: false, value: '', error: 'Informe seu nome completo.' };
    }
    if (value.length < 3 || value.length > 120) {
      return { valid: false, value: value, error: 'O nome deve ter entre 3 e 120 caracteres.' };
    }
    if (!/^\p{L}+(?: \p{L}+)*$/u.test(value)) {
      return {
        valid: false,
        value: value,
        error: 'Use apenas letras e espaços no nome, sem números ou caracteres especiais.'
      };
    }
    if (value.split(' ').length < 2) {
      return { valid: false, value: value, error: 'Informe nome e sobrenome.' };
    }
    return { valid: true, value: value, error: null };
  }

  function validateCandidateEmail(raw) {
    var value = String(raw || '').trim();
    if (!value) {
      return { valid: false, value: '', error: 'Informe seu e-mail.' };
    }
    if (value.length > 254 || /[\r\n]/.test(value)) {
      return { valid: false, value: value, error: 'Informe um endereço de e-mail válido.' };
    }
    var parts = value.split('@');
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
      return { valid: false, value: value, error: 'Informe um endereço de e-mail válido.' };
    }
    var localPart = parts[0];
    var domain = parts[1];
    if (
      /\s/.test(localPart) ||
      localPart.startsWith('.') ||
      localPart.endsWith('.') ||
      localPart.includes('..') ||
      !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(domain) ||
      domain.includes('..') ||
      domain.startsWith('.') ||
      domain.startsWith('-')
    ) {
      return { valid: false, value: value, error: 'Informe um endereço de e-mail válido.' };
    }
    return { valid: true, value: value, error: null };
  }

  function extractBrMobileDigits(raw) {
    var digits = String(raw || '').replace(/\D+/g, '');
    if (digits.length === 13 && digits.startsWith('55')) {
      digits = digits.slice(2);
    }
    return digits.slice(0, 11);
  }

  function formatBrazilianMobile(raw) {
    var digits = extractBrMobileDigits(raw);
    if (!digits) {
      return '';
    }
    if (digits.length <= 2) {
      return '(' + digits;
    }
    if (digits.length <= 7) {
      return '(' + digits.slice(0, 2) + ') ' + digits.slice(2);
    }
    return '(' + digits.slice(0, 2) + ') ' + digits.slice(2, 7) + '-' + digits.slice(7, 11);
  }

  function validateBrazilianMobile(raw) {
    var rawDigits = String(raw || '').replace(/\D+/g, '');
    if (rawDigits.length === 13 && rawDigits.startsWith('55')) {
      rawDigits = rawDigits.slice(2);
    }
    if (!rawDigits) {
      return {
        valid: false,
        digits: '',
        formatted: '',
        error: 'Informe seu número de celular com DDD.'
      };
    }
    if (rawDigits.length !== 11) {
      return {
        valid: false,
        digits: rawDigits,
        formatted: formatBrazilianMobile(rawDigits),
        error: 'Informe um celular brasileiro válido com DDD e 11 dígitos.'
      };
    }

    var ddd = parseInt(rawDigits.slice(0, 2), 10);
    if (!VALID_BR_DDDS.has(ddd)) {
      return {
        valid: false,
        digits: rawDigits,
        formatted: formatBrazilianMobile(rawDigits),
        error: 'O DDD informado não é um código brasileiro válido.'
      };
    }

    var subscriber = rawDigits.slice(2);
    if (subscriber[0] !== '9' || subscriber[1] === '0') {
      return {
        valid: false,
        digits: rawDigits,
        formatted: formatBrazilianMobile(rawDigits),
        error: 'Informe um número de celular válido iniciado com 9.'
      };
    }

    if (/^(\d)\1{8}$/.test(subscriber)) {
      return {
        valid: false,
        digits: rawDigits,
        formatted: formatBrazilianMobile(rawDigits),
        error: 'Informe um número de celular válido.'
      };
    }

    return {
      valid: true,
      digits: rawDigits,
      formatted: formatBrazilianMobile(rawDigits),
      error: null
    };
  }

  function validatePdfFileMeta(file) {
    if (!file) {
      return { valid: false, error: 'Anexe seu currículo em formato PDF.' };
    }
    var name = String(file.name || '').trim();
    if (!/\.pdf$/i.test(name)) {
      return { valid: false, error: 'O currículo deve estar exclusivamente no formato PDF (.pdf).' };
    }
    var size = typeof file.size === 'number' ? file.size : 0;
    if (size <= 0) {
      return { valid: false, error: 'O arquivo PDF selecionado está vazio.' };
    }
    if (size > MAX_PDF_BYTES) {
      return { valid: false, error: 'O currículo em PDF deve ter no máximo 2 MB.' };
    }
    var mime = String(file.type || '').trim().toLowerCase();
    if (mime && mime !== 'application/pdf' && mime !== 'application/x-pdf') {
      return { valid: false, error: 'O tipo do arquivo não corresponde a um PDF válido.' };
    }
    return { valid: true, error: null };
  }

  function hasPdfMagicHeader(buffer) {
    if (!buffer) {
      return false;
    }
    var bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    if (bytes.length < 5) {
      return false;
    }
    return (
      bytes[0] === 0x25 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x44 &&
      bytes[3] === 0x46 &&
      bytes[4] === 0x2d
    );
  }

  function formatFileSize(bytes) {
    var value = Number(bytes) || 0;
    if (value < 1024) {
      return value + ' B';
    }
    if (value < 1024 * 1024) {
      return (value / 1024).toFixed(1).replace('.', ',') + ' KB';
    }
    return (value / (1024 * 1024)).toFixed(2).replace('.', ',') + ' MB';
  }

  function escapeHtml(value) {
    return String(value || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function buildVacancyCardMarkup(vacancy) {
    var columns =
      Array.isArray(vacancy.detailColumns) && vacancy.detailColumns.length > 0
        ? vacancy.detailColumns
        : [
            { heading: 'Principais atribuições', items: vacancy.responsibilities || [] },
            { heading: 'Requisitos e qualificações', items: vacancy.requirements || [] }
          ];

    var columnsMarkup = columns
      .map(function (col) {
        var listItems = (col.items || [])
          .map(function (item) {
            return '<li>' + escapeHtml(item) + '</li>';
          })
          .join('');
        return (
          '<div class="vacancy-details__col">' +
          '  <h4>' +
          escapeHtml(col.heading) +
          '</h4>' +
          '  <ul>' +
          listItems +
          '</ul>' +
          '</div>'
        );
      })
      .join('');

    var detailsLabel = vacancy.detailsLabel || 'Ver atribuições e requisitos';
    var detailsOpenAttr = vacancy.detailsOpen ? ' open' : '';

    return (
      '<article class="vacancy-item" data-vacancy-id="' +
      escapeHtml(vacancy.id) +
      '" data-vacancy-area="' +
      escapeHtml(vacancy.area) +
      '">' +
      '  <div class="vacancy-item__main">' +
      '    <div class="vacancy-item__header">' +
      '      <p class="vacancy-item__area">' +
      escapeHtml(vacancy.area) +
      '</p>' +
      '      <h3 class="vacancy-item__title">' +
      escapeHtml(vacancy.title) +
      '</h3>' +
      '      <p class="vacancy-item__meta">' +
      escapeHtml(vacancy.location) +
      ' &middot; ' +
      escapeHtml(vacancy.regime) +
      ' &middot; ' +
      escapeHtml(vacancy.compensation) +
      '</p>' +
      '    </div>' +
      '    <p class="vacancy-item__summary">' +
      escapeHtml(vacancy.summary) +
      '</p>' +
      '    <details class="vacancy-details"' +
      detailsOpenAttr +
      '>' +
      '      <summary class="vacancy-details__trigger">' +
      '        <span>' +
      escapeHtml(detailsLabel) +
      '</span>' +
      '        <svg class="vacancy-details__icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '          <polyline points="6 9 12 15 18 9" />' +
      '        </svg>' +
      '      </summary>' +
      '      <div class="vacancy-details__body">' +
      columnsMarkup +
      '      </div>' +
      '    </details>' +
      '  </div>' +
      '  <div class="vacancy-item__aside">' +
      '    <button type="button" class="btn btn--primary vacancy-apply-btn" data-apply-vacancy="' +
      escapeHtml(vacancy.id) +
      '">Candidatar-se</button>' +
      '  </div>' +
      '</article>'
    );
  }

  function initCareersPage() {
    if (typeof document === 'undefined') {
      return;
    }

    var form = document.getElementById('candidatura-form');
    if (!form) {
      return;
    }

    var dataSource = root.BAKEN_CAREERS_DATA || {
      VACANCIES: [],
      DEFAULT_TALENT_POOL_OPTION: {
        id: 'banco-de-talentos',
        title: 'Banco de talentos (candidatura espontânea)'
      }
    };
    var vacancies = Array.isArray(dataSource.VACANCIES) ? dataSource.VACANCIES : [];
    var talentPool = dataSource.DEFAULT_TALENT_POOL_OPTION || {
      id: 'banco-de-talentos',
      title: 'Banco de talentos (candidatura espontânea)'
    };

    var vacanciesList = document.getElementById('vacancies-list');
    var vacanciesCount = document.getElementById('vacancies-count');
    var vacanciesEmpty = document.querySelector('[data-careers-state="empty"]');
    var areaFilters = document.getElementById('vacancies-filters');
    var vagaSelect = document.getElementById('vaga');

    var nomeInput = document.getElementById('nome');
    var emailInput = document.getElementById('email');
    var telefoneInput = document.getElementById('telefone');
    var curriculoInput = document.getElementById('curriculo');
    var dropzone = document.getElementById('curriculo-dropzone');
    var filePreview = document.getElementById('curriculo-preview');
    var filePreviewName = document.getElementById('curriculo-preview-name');
    var filePreviewSize = document.getElementById('curriculo-preview-size');
    var fileRemoveBtn = document.getElementById('curriculo-remove-btn');
    var formAlert = document.getElementById('candidatura-alert');
    var submitBtn = document.getElementById('candidatura-submit-btn');
    var successPanel = document.getElementById('candidatura-success');
    var successText = document.getElementById('candidatura-success-text');
    var resetSuccessBtn = document.getElementById('candidatura-new-btn');
    var candidaturaSection = document.getElementById('candidatura');

    var activeArea = 'all';
    var hasAttemptedSubmit = false;
    var selectedPdfValid = false;
    var selectedPdfError = null;
    var fileValidationToken = 0;

    function populateVacancySelect() {
      if (!vagaSelect) {
        return;
      }
      vagaSelect.innerHTML = '';
      vacancies.forEach(function (vacancy) {
        var option = document.createElement('option');
        option.value = vacancy.id;
        option.textContent = vacancy.title + ' (' + vacancy.location + ')';
        vagaSelect.appendChild(option);
      });
      var talentOption = document.createElement('option');
      talentOption.value = talentPool.id;
      talentOption.textContent = talentPool.title;
      vagaSelect.appendChild(talentOption);

      if (vacancies.length > 0) {
        vagaSelect.value = vacancies[0].id;
      } else {
        vagaSelect.value = talentPool.id;
      }
    }

    function renderAreaFilters() {
      if (!areaFilters) {
        return;
      }
      var areas = [];
      vacancies.forEach(function (vacancy) {
        if (areas.indexOf(vacancy.area) === -1) {
          areas.push(vacancy.area);
        }
      });

      if (areas.length <= 1) {
        areaFilters.hidden = true;
        return;
      }

      areaFilters.hidden = false;
      areaFilters.innerHTML = '';

      var allBtn = document.createElement('button');
      allBtn.type = 'button';
      allBtn.className = 'vacancies-filter' + (activeArea === 'all' ? ' is-active' : '');
      allBtn.setAttribute('data-area-filter', 'all');
      allBtn.setAttribute('aria-pressed', activeArea === 'all' ? 'true' : 'false');
      allBtn.textContent = 'Todas (' + vacancies.length + ')';
      areaFilters.appendChild(allBtn);

      areas.forEach(function (area) {
        var count = vacancies.filter(function (v) {
          return v.area === area;
        }).length;
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'vacancies-filter' + (activeArea === area ? ' is-active' : '');
        btn.setAttribute('data-area-filter', area);
        btn.setAttribute('aria-pressed', activeArea === area ? 'true' : 'false');
        btn.textContent = area + ' (' + count + ')';
        areaFilters.appendChild(btn);
      });
    }

    function renderVacancies() {
      if (!vacanciesList) {
        return;
      }
      var filtered =
        activeArea === 'all'
          ? vacancies
          : vacancies.filter(function (vacancy) {
              return vacancy.area === activeArea;
            });

      if (vacanciesCount) {
        var label = filtered.length === 1 ? '1 vaga disponível' : filtered.length + ' vagas disponíveis';
        vacanciesCount.textContent = label;
      }

      if (filtered.length === 0) {
        vacanciesList.hidden = true;
        vacanciesList.innerHTML = '';
        if (vacanciesEmpty) {
          vacanciesEmpty.hidden = false;
        }
        return;
      }

      if (vacanciesEmpty) {
        vacanciesEmpty.hidden = true;
      }
      vacanciesList.hidden = false;
      vacanciesList.innerHTML = filtered.map(buildVacancyCardMarkup).join('');
    }

    function selectVacancyAndFocusForm(vacancyId) {
      if (vagaSelect) {
        var hasOption = Array.prototype.some.call(vagaSelect.options, function (opt) {
          return opt.value === vacancyId;
        });
        vagaSelect.value = hasOption ? vacancyId : talentPool.id;
      }
      if (successPanel && !successPanel.hidden) {
        successPanel.hidden = true;
        form.hidden = false;
      }
      if (candidaturaSection) {
        candidaturaSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      if (nomeInput) {
        window.setTimeout(function () {
          nomeInput.focus({ preventScroll: true });
        }, 250);
      }
    }

    function setFieldError(fieldId, message) {
      var field = document.getElementById(fieldId);
      var errorEl = document.getElementById(fieldId + '-error');
      var target = fieldId === 'curriculo' && dropzone ? dropzone : field;

      if (message) {
        if (field) {
          field.setAttribute('aria-invalid', 'true');
        }
        if (target) {
          target.classList.add('is-invalid');
        }
        if (errorEl) {
          errorEl.textContent = message;
          errorEl.hidden = false;
        }
      } else {
        if (field) {
          field.removeAttribute('aria-invalid');
        }
        if (target) {
          target.classList.remove('is-invalid');
        }
        if (errorEl) {
          errorEl.textContent = '';
          errorEl.hidden = true;
        }
      }
    }

    function showFormAlert(message) {
      if (!formAlert) {
        return;
      }
      if (!message) {
        formAlert.hidden = true;
        formAlert.textContent = '';
        return;
      }
      formAlert.textContent = message;
      formAlert.hidden = false;
    }

    function validateNomeField() {
      var res = validateCandidateName(nomeInput ? nomeInput.value : '');
      setFieldError('nome', res.valid ? null : res.error);
      return res;
    }

    function validateEmailField() {
      var res = validateCandidateEmail(emailInput ? emailInput.value : '');
      setFieldError('email', res.valid ? null : res.error);
      return res;
    }

    function validateTelefoneField() {
      var res = validateBrazilianMobile(telefoneInput ? telefoneInput.value : '');
      setFieldError('telefone', res.valid ? null : res.error);
      return res;
    }

    function clearSelectedFile() {
      fileValidationToken += 1;
      selectedPdfValid = false;
      selectedPdfError = null;
      if (curriculoInput) {
        curriculoInput.value = '';
      }
      if (filePreview) {
        filePreview.hidden = true;
      }
      if (filePreviewName) {
        filePreviewName.textContent = '';
      }
      if (filePreviewSize) {
        filePreviewSize.textContent = '';
      }
      if (dropzone) {
        dropzone.classList.remove('has-file');
      }
    }

    function inspectSelectedPdf(file) {
      var token = ++fileValidationToken;
      if (!file) {
        selectedPdfValid = false;
        selectedPdfError = 'Anexe seu currículo em formato PDF.';
        if (hasAttemptedSubmit) {
          setFieldError('curriculo', selectedPdfError);
        }
        return Promise.resolve({ valid: false, error: selectedPdfError });
      }

      var meta = validatePdfFileMeta(file);
      if (!meta.valid) {
        selectedPdfValid = false;
        selectedPdfError = meta.error;
        if (filePreview) {
          filePreview.hidden = true;
        }
        if (dropzone) {
          dropzone.classList.remove('has-file');
        }
        setFieldError('curriculo', meta.error);
        return Promise.resolve({ valid: false, error: meta.error });
      }

      if (typeof file.slice !== 'function') {
        selectedPdfValid = true;
        selectedPdfError = null;
        setFieldError('curriculo', null);
        if (filePreview && filePreviewName && filePreviewSize) {
          filePreviewName.textContent = file.name;
          filePreviewSize.textContent = formatFileSize(file.size);
          filePreview.hidden = false;
        }
        if (dropzone) {
          dropzone.classList.add('has-file');
        }
        return Promise.resolve({ valid: true, error: null });
      }

      return file
        .slice(0, 5)
        .arrayBuffer()
        .then(function (buffer) {
          if (token !== fileValidationToken) {
            return { valid: selectedPdfValid, error: selectedPdfError };
          }
          if (!hasPdfMagicHeader(buffer)) {
            selectedPdfValid = false;
            selectedPdfError = 'O arquivo selecionado não é um documento PDF válido.';
            if (filePreview) {
              filePreview.hidden = true;
            }
            if (dropzone) {
              dropzone.classList.remove('has-file');
            }
            setFieldError('curriculo', selectedPdfError);
            return { valid: false, error: selectedPdfError };
          }

          selectedPdfValid = true;
          selectedPdfError = null;
          setFieldError('curriculo', null);
          if (filePreview && filePreviewName && filePreviewSize) {
            filePreviewName.textContent = file.name;
            filePreviewSize.textContent = formatFileSize(file.size);
            filePreview.hidden = false;
          }
          if (dropzone) {
            dropzone.classList.add('has-file');
          }
          return { valid: true, error: null };
        })
        .catch(function () {
          selectedPdfValid = false;
          selectedPdfError = 'Não foi possível ler o arquivo selecionado.';
          setFieldError('curriculo', selectedPdfError);
          return { valid: false, error: selectedPdfError };
        });
    }

    function setSubmitting(isSubmitting) {
      if (!submitBtn) {
        return;
      }
      submitBtn.disabled = isSubmitting;
      submitBtn.textContent = isSubmitting ? 'Enviando candidatura...' : 'Enviar candidatura';
    }

    if (areaFilters) {
      areaFilters.addEventListener('click', function (event) {
        var btn = event.target.closest('[data-area-filter]');
        if (!btn) {
          return;
        }
        activeArea = btn.getAttribute('data-area-filter') || 'all';
        renderAreaFilters();
        renderVacancies();
      });
    }

    if (vacanciesList) {
      vacanciesList.addEventListener('click', function (event) {
        var btn = event.target.closest('[data-apply-vacancy]');
        if (!btn) {
          return;
        }
        selectVacancyAndFocusForm(btn.getAttribute('data-apply-vacancy'));
      });
    }

    document.querySelectorAll('[data-select-talent-pool]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectVacancyAndFocusForm(talentPool.id);
      });
    });

    if (nomeInput) {
      nomeInput.addEventListener('blur', function () {
        if (nomeInput.value.trim() !== '' || hasAttemptedSubmit) {
          validateNomeField();
        }
      });
      nomeInput.addEventListener('input', function () {
        if (nomeInput.getAttribute('aria-invalid') === 'true') {
          validateNomeField();
        }
      });
    }

    if (emailInput) {
      emailInput.addEventListener('blur', function () {
        if (emailInput.value.trim() !== '' || hasAttemptedSubmit) {
          validateEmailField();
        }
      });
      emailInput.addEventListener('input', function () {
        if (emailInput.getAttribute('aria-invalid') === 'true') {
          validateEmailField();
        }
      });
    }

    if (telefoneInput) {
      telefoneInput.addEventListener('input', function () {
        var prevVal = telefoneInput.value;
        var prevCursor = telefoneInput.selectionStart || 0;
        var digitsBeforeCursor = prevVal.slice(0, prevCursor).replace(/\D+/g, '').length;
        var formatted = formatBrazilianMobile(prevVal);
        telefoneInput.value = formatted;

        if (typeof telefoneInput.setSelectionRange === 'function') {
          var newPos = 0;
          var countedDigits = 0;
          while (newPos < formatted.length && countedDigits < digitsBeforeCursor) {
            if (/\d/.test(formatted[newPos])) {
              countedDigits += 1;
            }
            newPos += 1;
          }
          telefoneInput.setSelectionRange(newPos, newPos);
        }

        if (telefoneInput.getAttribute('aria-invalid') === 'true') {
          validateTelefoneField();
        }
      });

      telefoneInput.addEventListener('blur', function () {
        if (telefoneInput.value.trim() !== '' || hasAttemptedSubmit) {
          validateTelefoneField();
        }
      });
    }

    if (curriculoInput) {
      curriculoInput.addEventListener('change', function () {
        var file = curriculoInput.files && curriculoInput.files[0];
        inspectSelectedPdf(file);
      });
    }

    if (fileRemoveBtn) {
      fileRemoveBtn.addEventListener('click', function () {
        clearSelectedFile();
        setFieldError('curriculo', null);
        if (curriculoInput) {
          curriculoInput.focus();
        }
      });
    }

    if (dropzone && curriculoInput) {
      ['dragenter', 'dragover'].forEach(function (evtName) {
        dropzone.addEventListener(evtName, function (event) {
          event.preventDefault();
          dropzone.classList.add('is-dragover');
        });
      });

      ['dragleave', 'drop'].forEach(function (evtName) {
        dropzone.addEventListener(evtName, function (event) {
          event.preventDefault();
          dropzone.classList.remove('is-dragover');
        });
      });

      dropzone.addEventListener('drop', function (event) {
        var files = event.dataTransfer && event.dataTransfer.files;
        if (!files || !files.length) {
          return;
        }
        try {
          var dt = new DataTransfer();
          dt.items.add(files[0]);
          curriculoInput.files = dt.files;
        } catch (err) {
          // Fallback para navegadores sem construtor DataTransfer editável.
        }
        inspectSelectedPdf(files[0]);
      });
    }

    if (resetSuccessBtn) {
      resetSuccessBtn.addEventListener('click', function () {
        form.reset();
        clearSelectedFile();
        populateVacancySelect();
        hasAttemptedSubmit = false;
        showFormAlert(null);
        ['nome', 'email', 'telefone', 'curriculo'].forEach(function (fieldId) {
          setFieldError(fieldId, null);
        });
        if (successPanel) {
          successPanel.hidden = true;
        }
        form.hidden = false;
        if (nomeInput) {
          nomeInput.focus();
        }
      });
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      hasAttemptedSubmit = true;
      showFormAlert(null);

      var nomeRes = validateNomeField();
      var emailRes = validateEmailField();
      var telRes = validateTelefoneField();
      var file = curriculoInput && curriculoInput.files ? curriculoInput.files[0] : null;

      inspectSelectedPdf(file).then(function (pdfRes) {
        if (!nomeRes.valid || !emailRes.valid || !telRes.valid || !pdfRes.valid) {
          showFormAlert('Revise os campos destacados antes de enviar sua candidatura.');
          var firstInvalid = form.querySelector('[aria-invalid="true"]');
          if (firstInvalid && typeof firstInvalid.focus === 'function') {
            firstInvalid.focus();
          }
          return;
        }

        var formData = new FormData(form);
        formData.set('nome', nomeRes.value);
        formData.set('email', emailRes.value);
        formData.set('telefone', telRes.formatted);

        setSubmitting(true);

        function sendPayload(payload) {
          fetch('/send-candidatura.php', {
            method: 'POST',
            body: payload
          })
            .then(function (response) {
              return response.json().then(function (data) {
                return { ok: response.ok, status: response.status, data: data };
              });
            })
            .then(function (res) {
              setSubmitting(false);
              if (res.ok && res.data && res.data.success) {
                form.hidden = true;
                if (successText && res.data.message) {
                  successText.textContent = res.data.message;
                }
                if (successPanel) {
                  successPanel.hidden = false;
                  successPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                }
                return;
              }

              var fieldErrors = res.data && res.data.fieldErrors ? res.data.fieldErrors : null;
              if (fieldErrors) {
                Object.keys(fieldErrors).forEach(function (key) {
                  setFieldError(key, fieldErrors[key]);
                });
              }
              showFormAlert(
                (res.data && res.data.message) ||
                  'Não foi possível enviar sua candidatura. Tente novamente.'
              );
            })
            .catch(function () {
              setSubmitting(false);
              showFormAlert(
                'Falha ao conectar ao servidor. Tente novamente em instantes.'
              );
            });
        }

        if (typeof root.grecaptcha !== 'undefined' && RECAPTCHA_SITE_KEY) {
          root.grecaptcha.ready(function () {
            root.grecaptcha
              .execute(RECAPTCHA_SITE_KEY, { action: 'submit_candidatura' })
              .then(function (token) {
                formData.set('g-recaptcha-response', token);
                sendPayload(formData);
              })
              .catch(function () {
                sendPayload(formData);
              });
          });
        } else {
          sendPayload(formData);
        }
      });
    });

    populateVacancySelect();
    renderAreaFilters();
    renderVacancies();
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initCareersPage);
    } else {
      initCareersPage();
    }
  }

  var api = {
    MAX_PDF_BYTES: MAX_PDF_BYTES,
    VALID_BR_DDDS: VALID_BR_DDDS,
    normalizeCandidateName: normalizeCandidateName,
    validateCandidateName: validateCandidateName,
    validateCandidateEmail: validateCandidateEmail,
    extractBrMobileDigits: extractBrMobileDigits,
    formatBrazilianMobile: formatBrazilianMobile,
    validateBrazilianMobile: validateBrazilianMobile,
    validatePdfFileMeta: validatePdfFileMeta,
    hasPdfMagicHeader: hasPdfMagicHeader,
    formatFileSize: formatFileSize,
    buildVacancyCardMarkup: buildVacancyCardMarkup
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.BAKEN_CAREERS = api;
})(typeof window !== 'undefined' ? window : globalThis);
