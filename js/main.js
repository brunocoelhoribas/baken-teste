// ============================================================
// BAKEN CONSTRUTORA — Main JavaScript
// ============================================================

(function () {
  'use strict';

  /* ── LOCAL CLEAN-URL COMPATIBILITY ─────────────────────── */
  const isLocalPreview = ['localhost', '127.0.0.1'].includes(window.location.hostname);
  const localPortalFallbacks = {
    '/portal-cliente': '/cliente.php',
    '/portal-cliente/cadastro': '/cadastro.php',
    '/portal-cliente/entrar': '/login.php',
    '/portal-cliente/recuperar-senha': '/recuperar-senha.php',
    '/portal-cliente/redefinir-senha': '/redefinir-senha.php',
    // Compatibilidade para links de recuperação emitidos antes do ajuste.
    '/redefinir-senha': '/redefinir-senha.php',
    '/sair': '/logout.php',
    '/admin': '/admin/index.php',
    '/admin/entrar': '/admin/login.php',
  };

  // O servidor embutido do PHP, quando iniciado sem router.php, devolve a
  // página inicial para caminhos amigáveis. Direcionamos para os arquivos PHP
  // físicos apenas na prévia local; a tela do Portal restaura a URL amigável.
  if (isLocalPreview && localPortalFallbacks[window.location.pathname]) {
    window.location.replace(localPortalFallbacks[window.location.pathname] + window.location.search + window.location.hash);
    return;
  }

  // As páginas institucionais são arquivos HTML estáticos. O Portal é uma rota
  // PHP e deve manter a URL amigável também durante a execução local.
  const localPages = [
    '/sobre',
    '/servicos',
    '/obras',
    '/contato',
    '/trabalhe-conosco',
    '/politica-privacidade',
    '/obrigado-whatsapp',
    '/obrigado-formulario',
  ];

  if (isLocalPreview && localPages.includes(window.location.pathname) && document.querySelector('.hero-scroll-container')) {
    window.location.replace(window.location.pathname + '.html' + window.location.search + window.location.hash);
    return;
  }

  // Após carregar o arquivo estático local, restabelece a URL pública sem
  // extensão. Em hospedagens com Apache/Vercel essa etapa não é necessária.
  if (isLocalPreview && window.location.pathname.endsWith('.html')) {
    const cleanPath = window.location.pathname.slice(0, -5);
    if (localPages.includes(cleanPath)) {
      window.history.replaceState({}, '', cleanPath + window.location.search + window.location.hash);
    }
  }

  /* ── FLOATING WHATSAPP CONTACT ─────────────────────────── */
  function createWhatsappFloat() {
    const cleanPath = window.location.pathname.replace(/\.html$/, '');
    if (cleanPath === '/obrigado-whatsapp' || cleanPath === '/obrigado-formulario') return;
    if (document.querySelector('.whatsapp-float')) return;

    const link = document.createElement('a');
    link.className = 'whatsapp-float';
    link.href = '/obrigado-whatsapp?origem=flutuante';
    link.setAttribute('aria-label', 'Fale com a Baken pelo WhatsApp');
    link.innerHTML = '<svg class="whatsapp-float__icon" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M12.031 0C5.399 0 .017 5.382.017 12.014c0 2.121.554 4.189 1.607 6.013L0 24l6.165-1.618a11.966 11.966 0 0 0 5.866 1.528h.005c6.632 0 12.014-5.383 12.014-12.015C24.05 5.382 18.663 0 12.031 0zm0 21.99a9.98 9.98 0 0 1-5.09-1.393l-.365-.217-3.784.992 1.01-3.69-.238-.379a9.96 9.96 0 0 1-1.53-5.29c0-5.518 4.49-10.008 10.012-10.008 2.673 0 5.186 1.042 7.077 2.933a9.964 9.964 0 0 1 2.932 7.075c0 5.52-4.49 10.01-10.014 10.01zm5.485-7.487c-.301-.15-1.78-.878-2.056-.978-.276-.1-.477-.15-.678.15-.2.3-.778.978-.953 1.178-.175.2-.351.226-.652.075-.3-.15-1.267-.467-2.414-1.49-1.147-1.023-1.922-2.287-2.148-2.673-.226-.386-.024-.595.126-.745.136-.135.301-.351.452-.526.15-.176.2-.301.301-.502.1-.2.05-.376-.025-.526-.075-.15-.678-1.635-.928-2.237-.244-.588-.492-.508-.678-.518-.175-.01-.376-.01-.577-.01s-.527.075-.803.376c-.276.3-1.054 1.029-1.054 2.511 0 1.482 1.079 2.912 1.23 3.113.15.201 2.122 3.24 5.14 4.544 3.018 1.304 3.018.869 3.569.819.55-.05 1.78-.727 2.03-1.43.251-.703.251-1.305.176-1.43-.075-.126-.276-.201-.577-.351z"/></svg><span class="whatsapp-float__label">Fale com a Baken!</span>';
    document.body.appendChild(link);
  }

  function scheduleWhatsappFloat() {
    window.setTimeout(createWhatsappFloat, 3000);
  }

  if (document.readyState === 'complete') {
    scheduleWhatsappFloat();
  } else {
    window.addEventListener('load', scheduleWhatsappFloat, { once: true });
  }

  /* ── 1. HEADER SCROLL BEHAVIOR ─────────────────────────── */
  const header = document.getElementById('site-header');

  function handleScroll() {
    if (!header) return;
    if (window.scrollY > 60) {
      header.classList.remove('transparent');
      header.classList.add('scrolled');
    } else {
      header.classList.add('transparent');
      header.classList.remove('scrolled');
    }
  }

  window.addEventListener('scroll', handleScroll, { passive: true });
  handleScroll(); // run once on load

  /* ── 2. MOBILE MENU ────────────────────────────────────── */
  const navToggle = document.getElementById('nav-toggle');
  const mobileNav = document.getElementById('mobile-nav');

  if (navToggle && mobileNav) {
    navToggle.addEventListener('click', function () {
      const isOpen = mobileNav.classList.toggle('open');
      navToggle.classList.toggle('open', isOpen);
      navToggle.setAttribute('aria-expanded', isOpen.toString());
    });

    // Close on link click
    mobileNav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        mobileNav.classList.remove('open');
        navToggle.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });

    // Close on outside click
    document.addEventListener('click', function (e) {
      if (!navToggle.contains(e.target) && !mobileNav.contains(e.target)) {
        mobileNav.classList.remove('open');
        navToggle.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && mobileNav.classList.contains('open')) {
        mobileNav.classList.remove('open');
        navToggle.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
        navToggle.focus();
      }
    });
  }

  /* ── 3. HERO VIDEO SCROLL CONTROL ───────────────────────── */
  const scrollContainer = document.querySelector('.hero-scroll-container');
  const video = document.getElementById('hero-vid');
  const heroContent = document.querySelector('.hero-video__content');
  const scrollIndicator = document.querySelector('.hero-video__scroll');

  let videoDuration = 0;
  let targetTime = 0;
  let currentTime = 0;
  const lerpFactor = 0.08; // Suavização (lerp) do tempo do vídeo ao rolar

  if (video) {
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    const isConstrainedNetwork = Boolean(
      conn && (conn.saveData || ['slow-2g', '2g'].includes(conn.effectiveType))
    );

    if (!isConstrainedNetwork) {
      // O servidor local de prévia não oferece range requests para o MP4.
      // Carregar um Blob local preserva o seek do vídeo durante o scroll.
      if (isLocalPreview) {
        const localVideoSource = video.querySelector('source[src]');
        if (localVideoSource) {
          fetch(localVideoSource.src)
            .then(function (response) {
              if (!response.ok) throw new Error('Não foi possível carregar o vídeo local.');
              return response.blob();
            })
            .then(function (blob) {
              video.src = URL.createObjectURL(blob);
              video.load();
            })
            .catch(function () {
              // Mantém o carregamento padrão quando a prévia não estiver disponível.
            });
        }
      } else {
        const enableAutoPreload = function () {
          video.preload = 'auto';
        };
        if (document.readyState === 'complete') {
          enableAutoPreload();
        } else {
          window.addEventListener('load', enableAutoPreload, { once: true });
        }
      }
    }

    // Garante que o vídeo não comece tocando sozinho
    video.removeAttribute('autoplay');
    video.removeAttribute('loop');
    video.pause();

    video.addEventListener('loadedmetadata', function () {
      videoDuration = video.duration;
      handleVideoScroll();
    });

    video.addEventListener('loadeddata', function () {
      video.currentTime = 0.001; // Força a renderização do primeiro frame
    }, { once: true });

    if (video.readyState >= 1) {
      videoDuration = video.duration;
      video.currentTime = 0.001;
    }
  }

  function handleVideoScroll() {
    if (!scrollContainer || !video || !videoDuration) return;

    const rect = scrollContainer.getBoundingClientRect();
    const containerHeight = rect.height;
    const viewportHeight = window.innerHeight;

    // Distância percorrida desde o topo do contêiner
    const scrolled = -rect.top;
    const maxScroll = containerHeight - viewportHeight;

    let progress = scrolled / maxScroll;
    progress = Math.max(0, Math.min(1, progress));

    // Mapeia o progresso (0 a 1) para o tempo do vídeo (0 a duration)
    targetTime = progress * videoDuration;

    // Atualiza o frame imediatamente a cada rolagem. Isso mantém o vídeo
    // sincronizado mesmo quando o navegador reduz a cadência do requestAnimationFrame.
    if (video.readyState >= 1 && Math.abs(video.currentTime - targetTime) > 0.005) {
      currentTime = targetTime;
      video.currentTime = targetTime;
    }

    const block1 = document.querySelector('.hero-video__block--1');
    const block2 = document.querySelector('.hero-video__block--2');
    const overlay = document.querySelector('.hero-video__overlay');

    // Controle da Animação do Bloco 1 (some nos primeiros 30%)
    if (block1) {
      const fadeEnd1 = 0.30;
      if (progress <= fadeEnd1) {
        const p1 = progress / fadeEnd1;
        const opacity = 1 - p1;
        block1.style.opacity = opacity.toFixed(3);
        block1.style.transform = `translateY(${-p1 * 50}px)`;
        block1.style.pointerEvents = opacity > 0.15 ? 'auto' : 'none';
      } else {
        block1.style.opacity = '0';
        block1.style.transform = 'translateY(-50px)';
        block1.style.pointerEvents = 'none';
      }
    }

    // Controle da Animação do Bloco 2 (surge a partir de 30% e permanece visível)
    if (block2) {
      const startFade2 = 0.30;
      const endFade2 = 0.50;

      if (progress < startFade2) {
        // Antes de surgir
        block2.style.opacity = '0';
        block2.style.transform = 'translateY(50px)';
        block2.style.pointerEvents = 'none';
      } else if (progress >= startFade2 && progress <= endFade2) {
        // Surgindo (fade-in + slide-up)
        const p2 = (progress - startFade2) / (endFade2 - startFade2);
        block2.style.opacity = p2.toFixed(3);
        block2.style.transform = `translateY(${50 * (1 - p2)}px)`;
        block2.style.pointerEvents = p2 > 0.15 ? 'auto' : 'none';
      } else {
        // Permanece estável até o final (vai subir junto com o scroll da página)
        block2.style.opacity = '1';
        block2.style.transform = 'translateY(0)';
        block2.style.pointerEvents = 'auto';
      }
    }

    // Controle da Opacidade do Overlay Branco (escala até 100% de branco no final do vídeo)
    if (overlay) {
      const startFade = 0.30;
      const midFade = 0.50;
      const rampFade = 0.85;
      
      let opacity = 0;

      if (progress < startFade) {
        opacity = 0;
      } else if (progress >= startFade && progress <= midFade) {
        // Rampa inicial suave de leitura
        const p = (progress - startFade) / (midFade - startFade);
        opacity = p * 0.28;
      } else if (progress > midFade && progress <= rampFade) {
        // Mantém suave para leitura confortável do texto
        const p = (progress - midFade) / (rampFade - midFade);
        opacity = 0.28 + p * 0.12; // De 28% a 40%
      } else {
        // Transição final escalando até 95% de branco
        const p = (progress - rampFade) / (1.0 - rampFade);
        opacity = 0.40 + p * 0.55;
      }

      overlay.style.opacity = Math.max(0, Math.min(1, opacity)).toFixed(3);
    }

    // Efeito de fade-out rápido do scroll indicator ("Explorar") nos primeiros 10%
    if (scrollIndicator) {
      const indicatorFadeEnd = 0.10;
      if (progress <= indicatorFadeEnd) {
        const opacity = 1 - (progress / indicatorFadeEnd);
        scrollIndicator.style.opacity = opacity.toFixed(3);
      } else {
        scrollIndicator.style.opacity = '0';
      }
    }
  }

  // Loop requestAnimationFrame para seeking interpolado e fluido
  function smoothSeekLoop() {
    if (video && videoDuration) {
      // Interpolação linear suave (lerp)
      currentTime += (targetTime - currentTime) * lerpFactor;
      currentTime = Math.max(0, Math.min(videoDuration, currentTime));

      // seek apenas se a diferença for relevante para otimizar desempenho
      if (Math.abs(targetTime - currentTime) > 0.005) {
        video.currentTime = currentTime;
      }
    }
    requestAnimationFrame(smoothSeekLoop);
  }

  if (scrollContainer && video) {
    window.addEventListener('scroll', handleVideoScroll, { passive: true });
    window.addEventListener('resize', handleVideoScroll, { passive: true });
    requestAnimationFrame(smoothSeekLoop);
    handleVideoScroll();
  }

  /* ── 3.1 OBRAS HORIZONTAL SCROLL SLIDER ─────────────────── */
  const obrasContainer = document.querySelector('.obras-scroll-container');
  const obrasSticky = document.querySelector('.obras-sticky');
  const obrasTrack = document.querySelector('.obras-track');
  const slides = document.querySelectorAll('.obra-slide');
  const dotIndicators = document.querySelectorAll('.obras-nav__dot');
  const navNumStart = document.getElementById('obras-nav-num-start');
  const obrasHeader = document.querySelector('.obras-sticky__header');

  let targetX = 0;
  let currentX = 0;
  const obrasLerpFactor = 0.08; // Interpolação suave para a track horizontal
  let isDesktop = window.innerWidth >= 992;

  function handleResize() {
    isDesktop = window.innerWidth >= 992;
    if (!isDesktop && obrasTrack) {
      // Limpa transformações e garante visibilidade no mobile
      obrasTrack.style.transform = 'none';
      slides.forEach(function (slide) {
        slide.classList.add('active');
      });
    }
  }

  function handleObrasScroll() {
    if (!obrasContainer || !obrasTrack || !isDesktop) return;

    const rect = obrasContainer.getBoundingClientRect();
    const containerHeight = rect.height;
    const viewportHeight = window.innerHeight;

    // Distância de scroll percorrida dentro do contêiner
    const scrolled = -rect.top;
    const maxScroll = containerHeight - viewportHeight;

    let progress = scrolled / maxScroll;
    progress = Math.max(0, Math.min(1, progress));

    // Translação máxima de 300vw para 4 slides (0vw a -300vw)
    const maxTranslation = 300;
    targetX = -progress * maxTranslation;

    // Determina o índice do slide ativo
    const numSlides = 4;
    const activeIndex = Math.min(
      numSlides - 1,
      Math.floor(progress * numSlides)
    );

    // Ativa/Desativa classes nos slides para animar os cards
    slides.forEach(function (slide, idx) {
      if (idx === activeIndex) {
        slide.classList.add('active');
      } else {
        slide.classList.remove('active');
      }
    });

    // Atualiza os dots de navegação
    if (dotIndicators.length > 0) {
      dotIndicators.forEach(function (dot, idx) {
        if (idx === activeIndex) {
          dot.classList.add('active');
        } else {
          dot.classList.remove('active');
        }
      });
    }

    if (navNumStart) {
      navNumStart.textContent = '0' + (activeIndex + 1);
    }

    // Fade-out sutil do header fixo "Nossas Obras" após o primeiro slide
    if (obrasHeader) {
      if (progress > 0.22) {
        obrasHeader.style.opacity = '0';
        obrasHeader.style.pointerEvents = 'none';
      } else {
        const headerOpacity = 1 - (progress / 0.22);
        obrasHeader.style.opacity = headerOpacity.toFixed(3);
        obrasHeader.style.pointerEvents = 'auto';
      }
    }
  }

  // Loop requestAnimationFrame para translação horizontal suave
  function smoothObrasLoop() {
    if (obrasTrack && isDesktop && obrasContainer) {
      currentX += (targetX - currentX) * obrasLerpFactor;

      // seek apenas se a diferença for relevante para otimizar desempenho
      if (Math.abs(targetX - currentX) > 0.01) {
        obrasTrack.style.transform = `translateX(${currentX.toFixed(2)}vw)`;
      }
    }
    requestAnimationFrame(smoothObrasLoop);
  }

  if (obrasContainer && obrasTrack) {
    window.addEventListener('scroll', handleObrasScroll, { passive: true });
    window.addEventListener('resize', function () {
      handleResize();
      handleObrasScroll();
    }, { passive: true });

    // Habilita navegação clicável nos dots
    if (dotIndicators.length > 0) {
      dotIndicators.forEach(function (dot) {
        dot.addEventListener('click', function () {
          const slideIdx = parseInt(this.getAttribute('data-slide'), 10);
          if (!isNaN(slideIdx) && obrasContainer) {
            const containerHeight = obrasContainer.getBoundingClientRect().height;
            const viewportHeight = window.innerHeight;
            const maxScroll = containerHeight - viewportHeight;
            
            // Mapeamento proporcional de scroll vertical
            const targetProgress = slideIdx / 3;
            const targetScrollTop = window.scrollY + obrasContainer.getBoundingClientRect().top + (targetProgress * maxScroll);
            
            window.scrollTo({
              top: targetScrollTop,
              behavior: 'smooth'
            });
          }
        });
      });
    }

    requestAnimationFrame(smoothObrasLoop);
    handleResize();
    handleObrasScroll();
  }

  /* ── 4. HERO SCROLL CTA ────────────────────────────────── */
  const heroScroll = document.getElementById('hero-scroll');

  if (heroScroll) {
    heroScroll.addEventListener('click', function () {
      const target = document.getElementById('sobre') || document.getElementById('sobre-section');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  }

  /* ── 5. FADE-IN ON SCROLL (Intersection Observer) ──────── */
  const fadeEls = document.querySelectorAll('.fade-up');

  if (fadeEls.length > 0) {
    const fadeObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            fadeObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    fadeEls.forEach(function (el) {
      fadeObserver.observe(el);
    });
  }

  /* ── 6. COUNT-UP ANIMATION (STATS) ─────────────────────── */
  const statNums = document.querySelectorAll('.stat__num[data-target]');

  if (statNums.length > 0) {
    const countObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            animateCount(entry.target);
            countObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.5 }
    );

    statNums.forEach(function (el) {
      countObserver.observe(el);
    });
  }

  function animateCount(el) {
    const target = parseInt(el.getAttribute('data-target'), 10);
    const duration = 1800;
    const start = performance.now();
    const suffix = target >= 1000 ? '' : (target === 15 ? '' : '');

    function easeOut(t) {
      return 1 - Math.pow(1 - t, 3);
    }

    function tick(now) {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const value = Math.round(easeOut(progress) * target);

      // Format with locale-style separator
      el.textContent = (target >= 10000
        ? value.toLocaleString('pt-BR')
        : value) + (progress < 1 ? '' : (target >= 1000 ? '' : '+'));

      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        // Final value with prefix
        if (target === 1000000) {
          el.textContent = '+1M';
        } else {
          el.textContent = '+' + target.toLocaleString('pt-BR');
        }
      }
    }

    requestAnimationFrame(tick);
  }

  /* ── 7. ACTIVE NAV LINK ─────────────────────────────────── */
  (function setActiveNav() {
    const path = window.location.pathname;
    const navLinks = document.querySelectorAll('.nav-link');

    navLinks.forEach(function (link) {
      link.classList.remove('active');
      const href = link.getAttribute('href');
      if (
        (path === '/' && (href === '/' || href === '/index')) ||
        (path !== '/' && href !== '/' && path.includes(href.split('#')[0]))
      ) {
        link.classList.add('active');
      }
    });
  })();

  /* ── 8. SMOOTH ANCHOR LINKS ─────────────────────────────── */
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener('click', function (e) {
      const id = this.getAttribute('href').slice(1);
      const target = document.getElementById(id);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  /* ── 9. FORM SUBMISSION (CONTATO) ──────────────────── */
  const contatoForm = document.getElementById('contato-form');
  const formAlert = document.getElementById('form-alert');
  const formSuccess = document.getElementById('form-success');
  const submitBtn = document.getElementById('form-submit-btn');

  if (contatoForm) {
    contatoForm.addEventListener('submit', function (e) {
      e.preventDefault();

      if (formAlert) {
        formAlert.style.display = 'none';
        formAlert.className = 'form-alert';
        formAlert.textContent = '';
      }

      const nome = document.getElementById('nome') ? document.getElementById('nome').value.trim() : '';
      const email = document.getElementById('email') ? document.getElementById('email').value.trim() : '';
      const telefone = document.getElementById('telefone') ? document.getElementById('telefone').value.trim() : '';
      const servico = document.getElementById('servico') ? document.getElementById('servico').value : '';

      if (!nome || !email || !telefone || !servico) {
        showFormError('Por favor, preencha todos os campos obrigatórios (*).');
        return;
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        showFormError('Por favor, insira um endereço de e-mail válido.');
        return;
      }

      const formData = new FormData(contatoForm);
      setSubmittingState(true);

      const siteKey = '6LfYzFwtAAAAAL992gvIk1OasKih9LqYolz7-Opn';

      function submitFormWithData(dataToSend) {
        fetch('/send-mail.php', {
          method: 'POST',
          body: dataToSend
        })
        .then(function (response) {
          return response.json().then(function (data) {
            return { status: response.status, ok: response.ok, data: data };
          });
        })
        .then(function (res) {
          if (res.ok && res.data && res.data.success) {
            const servicoSelect = document.getElementById('servico');
            const selectedOption = servicoSelect && servicoSelect.selectedIndex >= 0
              ? servicoSelect.options[servicoSelect.selectedIndex]
              : null;
            const servicoLabel = selectedOption && selectedOption.value
              ? selectedOption.textContent.trim()
              : '';

            try {
              window.sessionStorage.setItem(
                'baken_form_submitted',
                JSON.stringify({ servico: servicoLabel })
              );
            } catch (err) {
              // Segue com o redirecionamento mesmo sem sessionStorage disponível.
            }

            if (submitBtn) {
              submitBtn.textContent = 'Redirecionando...';
            }
            window.location.assign('/obrigado-formulario');
            return;
          }

          setSubmittingState(false);
          const errMsg = (res.data && res.data.message) ? res.data.message : 'Ocorreu um erro ao enviar a mensagem. Tente novamente.';
          showFormError(errMsg);
        })
        .catch(function () {
          setSubmittingState(false);
          showFormError('Falha ao conectar ao servidor de e-mail. Por favor, tente novamente ou entre em contato via WhatsApp.');
        });
      }

      if (typeof grecaptcha !== 'undefined' && siteKey && siteKey !== 'SUA_SITE_KEY_AQUI') {
        grecaptcha.ready(function () {
          grecaptcha.execute(siteKey, { action: 'submit_contato' }).then(function (token) {
            formData.append('g-recaptcha-response', token);
            submitFormWithData(formData);
          }).catch(function () {
            submitFormWithData(formData);
          });
        });
      } else {
        submitFormWithData(formData);
      }
    });
  }

  function showFormError(msg) {
    if (!formAlert) return;
    formAlert.textContent = msg;
    formAlert.className = 'form-alert form-alert--error';
    formAlert.style.display = 'block';
    formAlert.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function setSubmittingState(isSubmitting) {
    if (!submitBtn) return;
    if (isSubmitting) {
      submitBtn.disabled = true;
      submitBtn.dataset.originalText = submitBtn.textContent;
      submitBtn.textContent = 'Enviando...';
      submitBtn.style.opacity = '0.7';
      submitBtn.style.cursor = 'not-allowed';
    } else {
      submitBtn.disabled = false;
      submitBtn.textContent = submitBtn.dataset.originalText || 'Enviar mensagem';
      submitBtn.style.opacity = '1';
      submitBtn.style.cursor = 'pointer';
    }
  }

})();
