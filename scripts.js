// =============================================================
// DAVID SKILES — PORTFOLIO INTERACTIVE LAYER
// =============================================================
// This file handles all the dynamic behavior on the portfolio:
//   1. Particle canvas animation (the floating nodes in the hero)
//   2. Typing effect for the hero subtitle
//   3. Scroll-triggered stat counter animation
//   4. Intersection Observer for fade-in elements
//   5. Smart navbar (hide on scroll-down, show on scroll-up)
//   6. Mobile hamburger menu toggle
//   7. Footer year auto-fill
//
// Variable naming philosophy: use names a human would actually
// say out loud. "particleDots" not "pArr". "lastKnownScrollY"
// not "lsy". You should be able to read this like a story.
// =============================================================


// -- Wait for the DOM to be fully parsed before we wire anything up --
document.addEventListener('DOMContentLoaded', () => {

  // =============================================================
  // 1. PARTICLE CANVAS — Floating connected dots in the hero
  // =============================================================
  // This creates that subtle "neural network" background effect.
  // Each particle drifts slowly, and when two particles are close
  // enough, we draw a semi-transparent line between them. It gives
  // an "AI / data" vibe without being distracting.

  const heroCanvas = document.getElementById('particle-canvas');
  const drawingContext = heroCanvas.getContext('2d');

  // We'll store all our particle objects in this array
  let particleDots = [];

  // How many particles to spawn — scales with screen width so
  // it doesn't choke on mobile or look sparse on ultrawide monitors
  const howManyParticles = Math.floor(window.innerWidth / 15);

  // Maximum distance (in pixels) between two particles before
  // we draw a connecting line. Too high = spaghetti. Too low = lonely dots.
  const connectionDistance = 120;

  // This flag tracks whether the animation loop should keep running.
  // We set it to false if, say, the user navigates away or we want
  // to clean up.
  let animationIsRunning = true;

  /**
   * resizeCanvasToFillHero()
   *
   * Keeps the canvas dimensions in sync with the hero section.
   * We multiply by devicePixelRatio for crisp rendering on Retina
   * and HiDPI displays, then scale the drawing context back down
   * so our coordinate system stays in CSS pixels.
   */
  function resizeCanvasToFillHero() {
    const heroSection = heroCanvas.parentElement;
    const pixelDensity = window.devicePixelRatio || 1;

    heroCanvas.width = heroSection.offsetWidth * pixelDensity;
    heroCanvas.height = heroSection.offsetHeight * pixelDensity;
    heroCanvas.style.width = heroSection.offsetWidth + 'px';
    heroCanvas.style.height = heroSection.offsetHeight + 'px';

    drawingContext.scale(pixelDensity, pixelDensity);
  }

  /**
   * createSingleParticle()
   *
   * Returns one particle object with random position, velocity,
   * size, and opacity. Think of each particle as a tiny data point
   * floating through the hero background.
   */
  function createSingleParticle() {
    const heroSection = heroCanvas.parentElement;
    return {
      xPosition:     Math.random() * heroSection.offsetWidth,
      yPosition:     Math.random() * heroSection.offsetHeight,
      xVelocity:     (Math.random() - 0.5) * 0.4,   // drift left or right
      yVelocity:     (Math.random() - 0.5) * 0.4,   // drift up or down
      dotRadius:     Math.random() * 1.5 + 0.5,       // between 0.5px and 2px
      dotOpacity:    Math.random() * 0.4 + 0.1,       // faint — 10% to 50%
    };
  }

  /**
   * spawnAllParticles()
   *
   * Fills the particleDots array with freshly minted particles.
   * Called once on init and again if we ever need to reset
   * (like on a drastic resize).
   */
  function spawnAllParticles() {
    particleDots = [];
    for (let i = 0; i < howManyParticles; i++) {
      particleDots.push(createSingleParticle());
    }
  }

  /**
   * animateParticleFrame()
   *
   * The main render loop. Each frame we:
   *   - Clear the canvas
   *   - Move each particle by its velocity
   *   - Wrap particles around the edges (so they never disappear)
   *   - Draw connecting lines between nearby particles
   *   - Draw each particle dot
   *   - Request the next frame
   */
  function animateParticleFrame() {
    if (!animationIsRunning) return;

    const heroSection = heroCanvas.parentElement;
    const canvasWidth = heroSection.offsetWidth;
    const canvasHeight = heroSection.offsetHeight;

    // Wipe the slate clean for this frame
    drawingContext.clearRect(0, 0, canvasWidth, canvasHeight);

    // Move every particle and draw it
    for (let i = 0; i < particleDots.length; i++) {
      const thisDot = particleDots[i];

      // Update position based on velocity
      thisDot.xPosition += thisDot.xVelocity;
      thisDot.yPosition += thisDot.yVelocity;

      // Wrap around the edges — if a dot drifts off the right side,
      // it reappears on the left (and vice versa for all edges)
      if (thisDot.xPosition < 0)            thisDot.xPosition = canvasWidth;
      if (thisDot.xPosition > canvasWidth)   thisDot.xPosition = 0;
      if (thisDot.yPosition < 0)            thisDot.yPosition = canvasHeight;
      if (thisDot.yPosition > canvasHeight)  thisDot.yPosition = 0;

      // Draw the particle itself — a small glowing circle
      drawingContext.beginPath();
      drawingContext.arc(
        thisDot.xPosition,
        thisDot.yPosition,
        thisDot.dotRadius,
        0,
        Math.PI * 2  // full circle
      );
      drawingContext.fillStyle = `rgba(59, 130, 246, ${thisDot.dotOpacity})`;
      drawingContext.fill();

      // Now check every OTHER particle to see if it's close enough
      // for a connecting line. We only compare particles ahead of us
      // in the array (j = i+1) to avoid drawing each line twice.
      for (let j = i + 1; j < particleDots.length; j++) {
        const otherDot = particleDots[j];
        const distanceBetween = Math.hypot(
          thisDot.xPosition - otherDot.xPosition,
          thisDot.yPosition - otherDot.yPosition
        );

        if (distanceBetween < connectionDistance) {
          // The closer two dots are, the more opaque the line.
          // At max distance, line opacity = 0. At zero distance, line opacity = 0.15.
          const lineOpacity = 0.15 * (1 - distanceBetween / connectionDistance);

          drawingContext.beginPath();
          drawingContext.moveTo(thisDot.xPosition, thisDot.yPosition);
          drawingContext.lineTo(otherDot.xPosition, otherDot.yPosition);
          drawingContext.strokeStyle = `rgba(59, 130, 246, ${lineOpacity})`;
          drawingContext.lineWidth = 0.5;
          drawingContext.stroke();
        }
      }
    }

    // Keep the loop going
    requestAnimationFrame(animateParticleFrame);
  }

  // Fire it up
  resizeCanvasToFillHero();
  spawnAllParticles();
  animateParticleFrame();

  // Re-fit the canvas when the window resizes (debounced so we
  // don't thrash during a drag-resize)
  let resizeDebounceTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeDebounceTimer);
    resizeDebounceTimer = setTimeout(() => {
      resizeCanvasToFillHero();
    }, 200);
  });


  // =============================================================
  // 2. TYPING EFFECT — Rotates through David's role descriptions
  // =============================================================
  // Simulates someone typing out phrases one character at a time,
  // pausing to let you read, then deleting and moving to the next.
  // It's a classic portfolio flourish that adds energy to the hero.

  const typingOutputElement = document.getElementById('typed-output');

  // The phrases we cycle through — each one highlights a
  // different facet of David's expertise
  const phrasesToType = [
    'production agentic AI systems.',
    'multi-agent architectures.',
    'RAG pipelines at scale.',
    'enterprise cloud platforms.',
    'AI solutions that ship.',
  ];

  // Timing knobs (in milliseconds)
  const typingSpeed         = 60;    // how fast each character appears
  const deletingSpeed       = 35;    // how fast characters are removed
  const pauseAfterTyping    = 2200;  // how long we linger on a completed phrase
  const pauseBeforeNextWord = 400;   // brief gap before the next phrase starts

  // State tracking for the typing loop
  let currentPhraseIndex = 0;
  let currentCharPosition = 0;
  let isCurrentlyDeleting = false;

  /**
   * typeNextFrame()
   *
   * Handles one "tick" of the typing animation. Either adds the
   * next character, or removes one (if we're in deleting mode).
   * Then schedules itself again with setTimeout.
   */
  function typeNextFrame() {
    const activePhraseText = phrasesToType[currentPhraseIndex];

    if (isCurrentlyDeleting) {
      // Remove one character from the end
      currentCharPosition--;
      typingOutputElement.textContent = activePhraseText.substring(0, currentCharPosition);

      if (currentCharPosition === 0) {
        // Done deleting — move to the next phrase
        isCurrentlyDeleting = false;
        currentPhraseIndex = (currentPhraseIndex + 1) % phrasesToType.length;
        setTimeout(typeNextFrame, pauseBeforeNextWord);
        return;
      }

      setTimeout(typeNextFrame, deletingSpeed);
    } else {
      // Add the next character
      currentCharPosition++;
      typingOutputElement.textContent = activePhraseText.substring(0, currentCharPosition);

      if (currentCharPosition === activePhraseText.length) {
        // Finished typing the full phrase — pause, then start deleting
        isCurrentlyDeleting = true;
        setTimeout(typeNextFrame, pauseAfterTyping);
        return;
      }

      setTimeout(typeNextFrame, typingSpeed);
    }
  }

  // Kick off the typing effect after a short delay so the page
  // has time to settle visually
  setTimeout(typeNextFrame, 800);


  // =============================================================
  // 3. STAT COUNTER ANIMATION — Numbers count up from 0
  // =============================================================
  // When the stats come into view, each number counts up from 0
  // to its target value. Uses easing so it starts fast and
  // decelerates — feels more natural than linear counting.

  const allStatNumbers = document.querySelectorAll('.stat-number');

  // We track whether we've already triggered the count-up so
  // it doesn't fire every time the user scrolls past
  let statsHaveBeenCounted = false;

  /**
   * animateCountUp(element, targetValue, suffix)
   *
   * Animates a single stat number from 0 to targetValue over ~2s.
   * The suffix (like "M+", "x", "%+") gets appended to the display.
   *
   * @param {HTMLElement} element     - the DOM element to update
   * @param {number}      targetValue - the number to count up to
   * @param {string}      suffix      - text to append (e.g. "M+")
   */
  function animateCountUp(element, targetValue, suffix) {
    const countDurationMs = 2000;  // total animation time
    const startTimestamp = performance.now();

    function updateCounterDisplay(currentTimestamp) {
      const elapsedMs = currentTimestamp - startTimestamp;
      // Progress goes from 0 to 1 over the duration
      const rawProgress = Math.min(elapsedMs / countDurationMs, 1);

      // Apply "ease-out" easing: fast start, slow finish
      // The formula: 1 - (1 - t)^3  gives a nice deceleration curve
      const easedProgress = 1 - Math.pow(1 - rawProgress, 3);

      const displayedNumber = Math.floor(easedProgress * targetValue);
      element.textContent = displayedNumber + suffix;

      if (rawProgress < 1) {
        requestAnimationFrame(updateCounterDisplay);
      }
    }

    requestAnimationFrame(updateCounterDisplay);
  }

  /**
   * triggerAllStatCounters()
   *
   * Reads each stat element's data-target and data-suffix attributes,
   * then fires the count-up animation for each one.
   */
  function triggerAllStatCounters() {
    if (statsHaveBeenCounted) return;
    statsHaveBeenCounted = true;

    allStatNumbers.forEach((statElement) => {
      const targetValue = parseInt(statElement.dataset.target, 10);
      const suffix = statElement.dataset.suffix || '';
      animateCountUp(statElement, targetValue, suffix);
    });
  }


  // =============================================================
  // 4. INTERSECTION OBSERVER — Fade-in elements on scroll
  // =============================================================
  // Any element with [data-animate] starts invisible and slides up
  // when it enters the viewport. This is way more performant than
  // scroll event listeners because the browser handles the
  // observation natively.

  const fadeInObserver = new IntersectionObserver(
    (observedEntries) => {
      observedEntries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          // Once it's been revealed, no need to keep watching it
          fadeInObserver.unobserve(entry.target);
        }
      });
    },
    {
      // "threshold: 0.1" means trigger when 10% of the element
      // is visible. This fires early enough that the animation
      // feels smooth and timely.
      threshold: 0.1,
      // Adding a negative rootMargin makes elements trigger
      // slightly before they'd naturally enter the viewport,
      // which prevents the "too late" feeling on fast scrolls.
      rootMargin: '0px 0px -50px 0px',
    }
  );

  // Find and observe every element marked for animation
  const allAnimatedElements = document.querySelectorAll('[data-animate]');
  allAnimatedElements.forEach((el) => fadeInObserver.observe(el));


  // We also set up a separate observer for the stats section
  // so the counter animation triggers when stats scroll into view
  const statsObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          triggerAllStatCounters();
          // Only need to fire once
          statsObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.3 }
  );

  const heroStatsSection = document.querySelector('.hero-stats');
  if (heroStatsSection) {
    statsObserver.observe(heroStatsSection);
  }


  // =============================================================
  // 5. SMART NAVBAR — Hides on scroll-down, shows on scroll-up
  // =============================================================
  // Nobody wants a sticky nav eating screen real estate when
  // they're reading content. We hide it when scrolling down
  // and bring it back when they scroll up (meaning they're
  // looking for navigation). Also adds a shadow when scrolled.

  const mainNavbar = document.getElementById('main-nav');
  let lastKnownScrollY = 0;
  let navIsCurrentlyHidden = false;

  // We don't hide the nav until they've scrolled past a threshold —
  // no point hiding it when they're at the very top of the page
  const scrollThresholdToHideNav = 80;

  /**
   * handleNavbarVisibility()
   *
   * Compares current scroll position to the last known position.
   * If scrolling down past the threshold: hide. If scrolling up: show.
   * Also toggles the "scrolled" shadow class.
   */
  function handleNavbarVisibility() {
    const currentScrollY = window.scrollY;

    // Add shadow when user has scrolled away from the very top
    if (currentScrollY > 10) {
      mainNavbar.classList.add('nav--scrolled');
    } else {
      mainNavbar.classList.remove('nav--scrolled');
    }

    // Determine scroll direction and toggle visibility
    if (currentScrollY > lastKnownScrollY && currentScrollY > scrollThresholdToHideNav) {
      // Scrolling DOWN past threshold — hide the nav
      if (!navIsCurrentlyHidden) {
        mainNavbar.classList.add('nav--hidden');
        navIsCurrentlyHidden = true;
      }
    } else {
      // Scrolling UP — show the nav
      if (navIsCurrentlyHidden) {
        mainNavbar.classList.remove('nav--hidden');
        navIsCurrentlyHidden = false;
      }
    }

    lastKnownScrollY = currentScrollY;
  }

  // We throttle the scroll handler with requestAnimationFrame
  // to keep it locked to the display refresh rate (usually 60fps)
  let scrollTicking = false;
  window.addEventListener('scroll', () => {
    if (!scrollTicking) {
      requestAnimationFrame(() => {
        handleNavbarVisibility();
        scrollTicking = false;
      });
      scrollTicking = true;
    }
  });


  // =============================================================
  // 6. MOBILE HAMBURGER MENU
  // =============================================================
  // Toggles the full-screen nav overlay on mobile. Also closes
  // the menu when a link is clicked (because the user has made
  // their choice and expects the menu to go away).

  const hamburgerButton = document.getElementById('hamburger-btn');
  const navLinksList = document.querySelector('.nav-links');

  // The nav links themselves — we'll attach click listeners to close
  // the menu when any link is tapped
  const allNavLinks = document.querySelectorAll('.nav-link');

  hamburgerButton.addEventListener('click', () => {
    const menuIsOpen = hamburgerButton.classList.toggle('is-open');
    navLinksList.classList.toggle('is-open');

    // Prevent body scroll when the overlay is open
    // (otherwise the page scrolls behind the menu, which feels wrong)
    document.body.style.overflow = menuIsOpen ? 'hidden' : '';
  });

  // Close menu when any nav link is clicked
  allNavLinks.forEach((navLink) => {
    navLink.addEventListener('click', () => {
      hamburgerButton.classList.remove('is-open');
      navLinksList.classList.remove('is-open');
      document.body.style.overflow = '';
    });
  });


  // =============================================================
  // 7. ACTIVE NAV LINK HIGHLIGHTING
  // =============================================================
  // As the user scrolls through sections, the corresponding nav
  // link gets highlighted. This uses IntersectionObserver rather
  // than scroll-position math for better performance and accuracy.

  const allPageSections = document.querySelectorAll('.section, .hero');

  const sectionHighlightObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const visibleSectionId = entry.target.id;

          // Remove "active" from all nav links
          allNavLinks.forEach((link) => link.classList.remove('nav-link--active'));

          // Find the matching nav link and activate it
          const matchingNavLink = document.querySelector(
            `.nav-link[href="#${visibleSectionId}"]`
          );
          if (matchingNavLink) {
            matchingNavLink.classList.add('nav-link--active');
          }
        }
      });
    },
    {
      // rootMargin pulls the "active zone" up so the highlighting
      // switches a bit before the section fully enters the viewport.
      // The negative bottom margin means a section needs to occupy
      // at least 40% of the viewport to be "active".
      rootMargin: '-20% 0px -40% 0px',
    }
  );

  allPageSections.forEach((section) => {
    sectionHighlightObserver.observe(section);
  });


  // =============================================================
  // 8. SMOOTH SCROLL FOR NAV LINKS
  // =============================================================
  // While we have scroll-behavior: smooth in CSS, we also add
  // a JS handler to account for the fixed navbar height offset.
  // Without this, clicking a nav link scrolls the section under
  // the navbar instead of right below it.

  allNavLinks.forEach((link) => {
    link.addEventListener('click', (clickEvent) => {
      const targetHref = link.getAttribute('href');

      // Only handle internal anchor links (starting with #)
      if (targetHref && targetHref.startsWith('#')) {
        clickEvent.preventDefault();

        const targetSection = document.querySelector(targetHref);
        if (targetSection) {
          const navbarHeight = mainNavbar.offsetHeight;
          const sectionTopPosition = targetSection.offsetTop - navbarHeight;

          window.scrollTo({
            top: sectionTopPosition,
            behavior: 'smooth',
          });
        }
      }
    });
  });


  // =============================================================
  // 9. FOOTER YEAR — Because nobody wants to update this manually
  // =============================================================
  const yearElement = document.getElementById('current-year');
  if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
  }

});
