const menuButton = document.querySelector('.menu-toggle');
const sidebar = document.querySelector('#primary-nav');
const overlay = document.querySelector('[data-nav-overlay]');
const main = document.querySelector('main');

const desktopQuery = window.matchMedia('(min-width: 768px)');

if (menuButton && sidebar && overlay && main) {
  let overlayTransitionHandler;

  function setMenuState(isOpen) {
    menuButton.setAttribute('aria-expanded', String(isOpen));

    menuButton.setAttribute(
      'aria-label',
      isOpen ? 'Закрыть меню' : 'Открыть меню'
    );

    document.body.classList.toggle('nav-open', isOpen);

    sidebar.inert = !isOpen && !desktopQuery.matches;
    main.inert = isOpen;

    document.body.style.overflow = isOpen ? 'hidden' : '';
  }

  function openMenu() {
    if (desktopQuery.matches) return;

    if (overlayTransitionHandler) {
      overlay.removeEventListener(
        'transitionend',
        overlayTransitionHandler
      );

      overlayTransitionHandler = null;
    }

    overlay.hidden = false;

    requestAnimationFrame(() => {
      setMenuState(true);
    });
  }

  function closeMenu(restoreFocus = false) {
    setMenuState(false);

    if (desktopQuery.matches) {
      overlay.hidden = true;
    } else {
      overlayTransitionHandler = (event) => {
        if (
          event.target !== overlay ||
          event.propertyName !== 'opacity'
        ) {
          return;
        }

        overlay.hidden = true;

        overlay.removeEventListener(
          'transitionend',
          overlayTransitionHandler
        );

        overlayTransitionHandler = null;
      };

      overlay.addEventListener(
        'transitionend',
        overlayTransitionHandler
      );
    }

    if (restoreFocus && !desktopQuery.matches) {
      menuButton.focus();
    }
  }

  menuButton.addEventListener('click', () => {
    const isOpen =
      menuButton.getAttribute('aria-expanded') === 'true';

    if (isOpen) {
      closeMenu(true);
    } else {
      openMenu();
    }
  });

  overlay.addEventListener('click', () => {
    closeMenu(true);
  });

  sidebar.addEventListener('click', (event) => {
    if (event.target.closest('a')) {
      closeMenu();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (
      event.key === 'Escape' &&
      menuButton.getAttribute('aria-expanded') === 'true'
    ) {
      event.preventDefault();
      closeMenu(true);
    }
  });

  function handleBreakpointChange() {
    if (desktopQuery.matches) {
      setMenuState(false);

      overlay.hidden = true;

      sidebar.inert = false;
      main.inert = false;
    } else {
      sidebar.inert = true;
      main.inert = false;
    }
  }

  desktopQuery.addEventListener(
    'change',
    handleBreakpointChange
  );

  handleBreakpointChange();
}
