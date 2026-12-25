'use strict';


/* ═══════════════════════════════════════════════════════════
   THEME TOGGLE
═══════════════════════════════════════════════════════════ */
(function initThemeToggle() {
  const root      = document.documentElement;
  const getSaved  = () => localStorage.getItem('theme');
  const prefersLight = () => window.matchMedia?.('(prefers-color-scheme: light)').matches;

  const applyTheme = (t) => {
    if (t === 'light') root.setAttribute('data-theme', 'light');
    else               root.removeAttribute('data-theme');
    localStorage.setItem('theme', t);
    updateIcons(t);
  };

  const currentTheme = () => (root.getAttribute('data-theme') === 'light' ? 'light' : 'dark');

  function updateIcons(t) {
    const name = t === 'light' ? 'moon-outline' : 'sunny-outline';
    document.querySelectorAll('[data-theme-icon]').forEach(el => el.setAttribute('name', name));
    // also update any ion-icon inside .nav-theme-btn and .theme-toggle--global
    document.querySelectorAll('.nav-theme-btn ion-icon, .theme-toggle--global ion-icon').forEach(el => {
      el.setAttribute('name', name);
    });
  }

  // Wire the nav button if present
  const navBtn = document.getElementById('nav-theme-toggle');

  // Also create a floating fallback button (only shown if nav btn absent)
  const floatBtn = document.createElement('button');
  floatBtn.className = 'theme-toggle theme-toggle--global';
  floatBtn.setAttribute('aria-label', 'Toggle theme');
  floatBtn.innerHTML = '<ion-icon name="moon-outline"></ion-icon>';
  if (!navBtn) {
    floatBtn.style.display = 'flex';
    document.body.appendChild(floatBtn);
  }

  function crossfadeTo(nextTheme) {
    const overlay = document.createElement('div');
    Object.assign(overlay.style, {
      position: 'fixed', inset: '0', zIndex: '9999', pointerEvents: 'none',
      background: nextTheme === 'light' ? 'rgba(245,246,250,0.92)' : 'rgba(10,11,14,0.92)',
      opacity: '0', transition: 'opacity 600ms ease',
      backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)'
    });
    document.body.appendChild(overlay);
    requestAnimationFrame(() => {
      overlay.style.opacity = '1';
      setTimeout(() => {
        applyTheme(nextTheme);
        if (typeof window.__updateParticleColors === 'function') {
          try { window.__updateParticleColors(); } catch (_) {}
        }
        requestAnimationFrame(() => {
          overlay.style.opacity = '0';
          overlay.addEventListener('transitionend', () => overlay.remove(), { once: true });
        });
      }, 300);
    });
  }

  const toggle = () => crossfadeTo(currentTheme() === 'light' ? 'dark' : 'light');

  if (navBtn)   navBtn.addEventListener('click', toggle);
  if (!navBtn)  floatBtn.addEventListener('click', toggle);

  // Initialise
  const initial = getSaved() ?? 'light';
  applyTheme(initial);

  // Sync system pref if user hasn't chosen
  try {
    window.matchMedia('(prefers-color-scheme: light)')
      .addEventListener('change', () => { if (!getSaved()) applyTheme(prefersLight() ? 'light' : 'dark'); });
  } catch (_) {}
})();


/* ═══════════════════════════════════════════════════════════
   MOBILE NAV HAMBURGER
═══════════════════════════════════════════════════════════ */
(function initMobileNav() {
  const hamburger = document.getElementById('nav-hamburger');
  const mobileNav = document.getElementById('mobile-nav');
  if (!hamburger || !mobileNav) return;

  const setOpen = (isOpen) => {
    mobileNav.classList.toggle('open', isOpen);
    hamburger.setAttribute('aria-expanded', String(isOpen));
    hamburger.setAttribute('aria-label', isOpen ? 'Close navigation menu' : 'Open navigation menu');
    mobileNav.setAttribute('aria-hidden', String(!isOpen));
  };
  hamburger.addEventListener('click', () => setOpen(!mobileNav.classList.contains('open')));
  mobileNav.querySelectorAll('[data-mobile-nav-link]').forEach(link => {
    link.addEventListener('click', () => setOpen(false));
  });

  document.addEventListener('click', (e) => {
    if (!hamburger.contains(e.target) && !mobileNav.contains(e.target)) {
      setOpen(false);
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && mobileNav.classList.contains('open')) {
      setOpen(false);
      hamburger.focus();
    }
  });
})();


/* ═══════════════════════════════════════════════════════════
   ACTIVE NAV LINK ON SCROLL
═══════════════════════════════════════════════════════════ */
(function initScrollSpy() {
  const sections = ['home', 'about', 'work', 'robotics', 'experience', 'resume', 'research', 'contact'];
  const navLinks  = document.querySelectorAll('.nav-link');

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const id = entry.target.id;
      navLinks.forEach(link => {
        const href = link.getAttribute('href');
        link.classList.toggle('active', href === `#${id}`);
      });
    });
  }, { rootMargin: '-40% 0px -55% 0px', threshold: 0 });

  sections.forEach(id => {
    const el = document.getElementById(id);
    if (el) observer.observe(el);
  });
})();


/* ═══════════════════════════════════════════════════════════
   PROJECT CARDS + DETAIL OVERLAY
═══════════════════════════════════════════════════════════ */
const projectGrid        = document.querySelector('[data-project-grid]');
const moreProjectsGrid  = document.getElementById('more-projects-grid');
const projectDetailShell = document.querySelector('[data-project-detail-shell]');

if (projectGrid && moreProjectsGrid && projectDetailShell) {
  const projectDetailClose    = projectDetailShell.querySelector('[data-project-detail-close]');
  const projectDetailBackdrop = projectDetailShell.querySelector('[data-project-detail-backdrop]');
  const projectDetailEyebrow  = projectDetailShell.querySelector('[data-project-detail-eyebrow]');
  const projectDetailTitle    = projectDetailShell.querySelector('[data-project-detail-title]');
  const projectDetailSummary  = projectDetailShell.querySelector('[data-project-detail-summary]');
  const projectCaseStudy = projectDetailShell.querySelector('[data-project-case-study]');
  const projectDetailLinks    = projectDetailShell.querySelector('[data-project-detail-links]');
  const projectDetailGallery  = projectDetailShell.querySelector('[data-project-detail-gallery]');
  const projectDetailPanel    = projectDetailShell.querySelector('.project-detail-panel');

  if (projectDetailShell.parentElement !== document.body) {
    document.body.appendChild(projectDetailShell);
  }

  const escapeHtml = (v) => String(v).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);

  const makeLink  = (label, href, icon = 'open-outline') => ({ label, href, icon });
  const makeImg   = (title, src, description, pageHref, pageLabel = 'Open page') => ({
    title, src, alt: title, description,
    links: pageHref
      ? [makeLink(pageLabel, pageHref), makeLink('Open image', src, 'image-outline')]
      : [makeLink('Open image', src, 'image-outline')]
  });
  const makeVideo = (title, src, description, poster) => ({
    title, src, alt: title, description, type: 'video', poster,
    links: [makeLink('Open video', src, 'play-circle-outline')]
  });

  /* ── PROJECT CATALOG ──────────────────────────────────── */
  const projectCatalog = [
    {
      slug: 'vets-it-guide',
      problem: 'Veterans exploring IT need a way to compare roles and see which skills and certifications lead to them.',
      outcome: 'The site offers role-based learning paths and was accepted into the VA Innovation Repository.',
      title: 'VetsITGuide',
      filter: 'vetsitguide',
      category: 'web',
      kicker: 'Founder & President',
      summary: 'A free AI-assisted platform helping U.S. military veterans transition into IT and cybersecurity careers through guided learning paths, role explanations, certification guidance, and job-search support. Built with Python, Django, JavaScript, and the Google Gemini API. Accepted into the U.S. Department of Veterans Affairs Innovation Repository.',
      accent: '#2b6aff',
      cardSummary: 'Career paths for veterans moving into IT or cybersecurity.',
      contribution: 'I founded and built it. The VA Innovation Repository accepted the project.',
      decision: 'I organized the education section by job role. Someone can start with a role like network engineer and see the skills and certifications that lead to it.',
      cover: './assets/images/vetsitguide-career-paths.webp',
      coverAlt: 'VetsITGuide career paths for cybersecurity, web development, and other IT roles.',
      featured: true,
      hideSource: true,
      links: [
        makeLink('Live site', 'https://www.vetsitguide.com/'),
        makeLink('GitHub', 'https://github.com/tanujranjith/vets2tech', 'logo-github')
      ],
      gallery: [
        makeImg('Home Page', './assets/images/VetsITGuide_Home.png', 'Landing screen for the veteran transition platform.', 'https://www.vetsitguide.com/', 'Visit live site'),
        makeImg('Sign Up', './assets/images/VetsITGuide_Signup.png', 'Account creation and onboarding flow.', 'https://www.vetsitguide.com/', 'Visit live site'),
        makeImg('Vision & Mission', './assets/images/VetsITGuide_VisionAndMission.png', 'Mission and vision messaging.', 'https://www.vetsitguide.com/', 'Visit live site'),
        makeImg('Employment Page', './assets/images/VetsITGuide_Employement.png', 'Career and employment guidance.', 'https://www.vetsitguide.com/employment/', 'Open employment page'),
        makeImg('Education Page', './assets/images/VetsITGuide_Education1.png', 'Education overview and learning pathways.', 'https://www.vetsitguide.com/', 'Visit live site'),
        makeImg('Education Details', './assets/images/VetsITGuide_Education2.png', 'Expanded education content.', 'https://www.vetsitguide.com/education/', 'Open education page'),
        makeImg('Find a Job', './assets/images/VetsITGuide_FindAJob.png', 'Job search and support flow.', 'https://www.vetsitguide.com/jobfind/', 'Open job page')
      ]
    },
    {
      slug: 'sutra',
      problem: 'Schoolwork is split across notes, assignment trackers, calendars, and exam prep tools.',
      outcome: 'Students can plan, study, and take notes in one browser workspace, including offline.',
      title: 'Sutra',
      filter: 'sutra',
      category: 'web',
      kicker: 'Browser workspace',
      summary: 'Sutra brings notes, assignments, calendar planning, AP exam prep, spaced-repetition review, and college applications into one student workspace. It runs in the browser and saves work on the device by default. Google Drive sync and AI features are optional.',
      accent: '#c8a857',
      cardSummary: 'A student workspace for notes, homework, AP exam prep, and college applications.',
      contribution: 'I built it to work offline and save your work on your device, with no account required.',
      decision: 'I made the browser the primary workspace so students can take notes and plan offline. They can move their work with a backup file or opt into Google Drive sync.',
      cover: './assets/images/sutra-today-preview.webp',
      coverAlt: 'Sutra Today dashboard with assignments, tasks, and a calendar.',
      brandMark: true,
      featured: true,
      links: [
        makeLink('Live demo', 'https://tanujranjith.github.io/Sutra/HomePage.html')
      ],
      gallery: [
        makeImg('Today Dashboard', './assets/images/Sutra_today.png', 'Daily overview of tasks, classes, and focus for the day.', 'https://tanujranjith.github.io/Sutra/HomePage.html', 'Open live demo'),
        makeImg('Homework & Assignments', './assets/images/Sutra_homework.png', 'Track assignments and coursework across classes.', 'https://tanujranjith.github.io/Sutra/HomePage.html', 'Open live demo'),
        makeImg('Notes Editor', './assets/images/Sutra_notes-editor.png', 'Rich note-taking with canvas-style pages.', 'https://tanujranjith.github.io/Sutra/HomePage.html', 'Open live demo'),
        makeImg('Weekly Timeline', './assets/images/Sutra_timeline-weekly.png', 'Week-at-a-glance planning view.', 'https://tanujranjith.github.io/Sutra/HomePage.html', 'Open live demo'),
        makeImg('Daily Timeline', './assets/images/Sutra_timeline-daily.png', 'Hour-by-hour daily schedule.', 'https://tanujranjith.github.io/Sutra/HomePage.html', 'Open live demo'),
        makeImg('Deadline Radar', './assets/images/Sutra_deadline-radar.png', 'Upcoming deadlines surfaced at a glance.', 'https://tanujranjith.github.io/Sutra/HomePage.html', 'Open live demo'),
        makeImg('Testing Hub', './assets/images/Sutra_testing-hub.png', 'Study tools and practice for tests.', 'https://tanujranjith.github.io/Sutra/HomePage.html', 'Open live demo'),
        makeImg('Testing Hub Review', './assets/images/Sutra_testing-hub-review.png', 'Review and feedback on practice sessions.', 'https://tanujranjith.github.io/Sutra/HomePage.html', 'Open live demo'),
        makeImg('Sutra Assistant', './assets/images/Sutra_assistant.png', 'AI assistant for organizing coursework and generating study materials.', 'https://tanujranjith.github.io/Sutra/HomePage.html', 'Open live demo'),
        makeImg('Themes & Customization', './assets/images/Sutra_themes-customization.png', 'Personalize the workspace appearance.', 'https://tanujranjith.github.io/Sutra/HomePage.html', 'Open live demo'),
        makeImg('Mobile View', './assets/images/Sutra_mobile-today.png', 'The Today view on mobile.', 'https://tanujranjith.github.io/Sutra/HomePage.html', 'Open live demo')
      ]
    },
    {
      slug: 'sutra-island',
      problem: 'Media controls, timers, and system information are scattered across Windows.',
      outcome: 'One always-on-top widget brings those controls together with screenshot tools and on-device dictation.',
      title: 'Sutra Island',
      filter: 'sutra island dynamic island for windows',
      category: 'tools',
      kicker: 'Windows desktop companion',
      summary: 'Sutra Island is an always-on-top Windows widget for playback, timers, and live system stats. Its command palette can launch apps and open Windows settings, and its screenshot tool can capture and annotate a region. Sutra Flow transcribes dictation on the device, and Sutra Assistant supports typed chat and optional screen help.',
      accent: '#7b6cff',
      cardSummary: 'An always-on-top Windows widget for media controls, timers, and system stats.',
      contribution: 'I built it in C# and WPF, with on-device dictation, screenshot tools, and a searchable command palette.',
      decision: 'I kept the current track, time, and battery in the compact view. Expanding it gives you playback controls and more system detail without opening a separate app.',
      cover: './assets/images/sutra-island/compact-pill.png',
      coverAlt: 'Sutra Island in compact mode showing the current track, memory, clock, and battery.',
      brandMark: true,
      featured: true,
      links: [
        makeLink('Project site', 'https://tanujranjith.github.io/Sutra-Island/site/'),
        makeLink('GitHub', 'https://github.com/tanujranjith/Sutra-Island', 'logo-github')
      ],
      gallery: [
        makeImg('Expanded Island', './assets/images/sutra-island/graphite-island.png', 'Now playing, playback controls, time, and system status in the expanded island.'),
        makeImg('Settings and Live Preview', './assets/images/sutra-island/graphite-settings.png', 'Choose what appears in the island and preview the compact or expanded layout as you edit.'),
        makeImg('Sutra Assistant', './assets/images/sutra-island/graphite-assistant.png', 'Assistant chat with model settings and optional screen context.'),
        makeImg('Timers, Alarms, and Stopwatch', './assets/images/sutra-island/graphite-timer.png', 'Timer controls with named countdowns, presets, and custom durations.'),
        makeImg('Command Palette', './assets/images/sutra-island/graphite-command-palette.png', 'Search Windows and island actions, including audio controls and the unit converter.')
      ]
    },
    {
      slug: 'vehicle-perception-simulator',
      problem: 'It can be hard to see how an autonomous vehicle combines different sensor views or why it makes a driving decision.',
      outcome: 'The browser demo shows detections, lane overlays, and an AI decision log as scenarios play out.',
      contribution: 'I built a JavaScript simulator with multiple camera views, depth-style overlays, and visualized sensor fusion.',
      title: 'Vehicle Perception Simulator',
      filter: 'vehicle perception simulator',
      category: 'ai-ml',
      kicker: 'Computer Vision · Simulation',
      summary: 'A browser-based autonomous driving simulator that models what a vehicle might see from multiple sensors. It includes multi-view camera feeds, LiDAR/depth-style overlays, object-detection boxes, lane detection, traffic lights, sensor fusion visuals, and an AI decision log. Built with JavaScript.',
      accent: '#0891b2',
      cover: './assets/images/simulator-cover.webp',
      coverAlt: 'Vehicle simulator showing the forward camera and lane overlays.',
      hideSource: true,
      links: [
        makeLink('Live demo', 'https://project-6fes9.vercel.app'),
        makeLink('GitHub', 'https://github.com/tanujranjith', 'logo-github')
      ],
      gallery: [
        makeVideo('Live Demo', './assets/images/SD_sim.mp4',
          'Full run-through of the Three.js perception simulator — multi-view cameras, sensor fusion overlays, object detection, lane following, and the AI decision log reacting to traffic in real time.',
          './assets/images/SD_sim_1.jpg'),
        makeImg('AV Stack Overview', './assets/images/SD_sim_1.jpg',
          'Planner / occupancy view above the forward camera feed, with the full control surface — target speed, scenario difficulty, environment, and weather — while cruising a clear route.'),
        makeImg('Stop-Sign Scenario', './assets/images/SD_sim_2.jpg',
          'Sensor-fusion view detecting a stop sign, pedestrian, and vehicles ahead; the controller reads the speed-limit sign and prepares a full stop.'),
        makeImg('Sensor Fusion HUD', './assets/images/SD_sim_3.jpg',
          'Camera + LiDAR fusion with projected depth, lane estimates, and a decision HUD — yielding at a detected yield sign while waiting for a safe gap.'),
        makeImg('Chase Camera Tracking', './assets/images/SD_sim_4.jpg',
          'Third-person chase view tracking the vehicle through an intersection, with red-light, pedestrian, car, and yield-sign detections projected onto the scene.'),
        makeImg('Intersection Approach', './assets/images/SD_sim_5.jpg',
          'AV-stack view approaching a crosswalk intersection, planned trajectory drawn through the lane graph as the controller cruises and adjusts for traffic lights.')
      ]
    },
    {
      slug: 'pong-ai',
      problem: 'A game-playing agent is easier to understand when you can observe training and play against it.',
      outcome: 'The demo shows both agent training and a match against the AI opponent.',
      contribution: 'I built the Python game and its training and observation modes.',
      title: 'Pong AI',
      filter: 'pong ai',
      category: 'ai-ml',
      kicker: 'AI demo',
      summary: 'An AI-vs-human Pong game built in Python featuring an AI-controlled opponent with trained game-playing behavior, real-time visual simulation, and a training/observation mode to watch the agent develop over time.',
      accent: '#22c1a2',
      cover: './assets/images/pong-gameplay-cover.webp',
      coverAlt: 'Pong gameplay against the AI opponent.',
      links: [
        makeLink('Watch demo', 'https://www.youtube.com/watch?v=UKmkkb-I8TY', 'play-circle-outline'),
        makeLink('GitHub', 'https://github.com/tanujranjith/AI-Pong-Player', 'logo-github')
      ],
      gallery: [
        makeImg('AI Training', './assets/images/Pong_AITraining.png', 'Training view for the Pong agent.', 'https://www.youtube.com/watch?v=UKmkkb-I8TY', 'Watch demo'),
        makeImg('Playing Against AI', './assets/images/Pong_PlayingAgainstAI.png', 'Gameplay against the AI.', 'https://www.youtube.com/watch?v=UKmkkb-I8TY', 'Watch demo')
      ]
    },
    {
      slug: 'endangered-animals',
      problem: 'Endangered wildlife information can be difficult to scan across species and habitats.',
      outcome: 'The gallery lets visitors browse by region and explore individual species.',
      contribution: 'I built the web gallery with habitat views and species spotlights.',
      title: 'Endangered Animals',
      filter: 'endangered animals',
      category: 'web',
      kicker: 'Gallery project',
      summary: 'A visual awareness project built around endangered wildlife, habitat views, and species highlights.',
      accent: '#66a86c',
      cover: './assets/images/animalendagerment1.png',
      links: [
        makeLink('Open project', 'https://endangered-animals-theta.vercel.app/'),
        makeLink('GitHub', 'https://github.com/tanujranjith/Drexel-CCI-summer-camp-project', 'logo-github')
      ],
      gallery: [
        makeImg('Home Page',       './assets/images/animalendagerment1.png', 'Landing screen and summary view.'),
        makeImg('Continental View','./assets/images/animalendagerment2.png', 'Regional overview.'),
        makeImg('Gallery View 3',  './assets/images/animalendagerment3.png', 'Wildlife artwork and content.'),
        makeImg('Canada Lynx',     './assets/images/animalendagerment4.png', 'Species spotlight page.')
      ]
    },
    {
      slug: 'ivoted',
      problem: 'Civic engagement information needs to make campaign materials and voting steps easy to find.',
      outcome: 'The site brings campaign highlights, organization information, and voting guidance together.',
      contribution: 'I built the civic site pages and voting flow views.',
      title: 'iVoted',
      filter: 'ivoted',
      category: 'web',
      kicker: 'Civic site',
      summary: 'A civic-engagement site with campaign highlights, organization pages, and voting flow visuals.',
      accent: '#e06b4f',
      cover: './assets/images/iVoted_Home.png',
      links: [makeLink('Live site', 'https://ivoted.us/')],
      gallery: [
        makeImg('Campaign Highlights', './assets/images/iVoted_CampingHighlights.png', 'Campaign highlight montage.', 'https://ivoted.us/', 'Visit live site'),
        makeImg('Home Page',           './assets/images/iVoted_Home.png', 'Landing screen.', 'https://ivoted.us/', 'Visit live site'),
        makeImg('Who Are We',          './assets/images/iVoted_WhoAreWe.png', 'About the organization.', 'https://ivoted.us/', 'Visit live site'),
        makeImg('Why Voting',          './assets/images/iVoted_WhyVoting.png', 'Why voting matters.', 'https://ivoted.us/', 'Visit live site'),
        makeImg('Voting Flow 1',       './assets/images/iVoted_Voting1.png', 'Voting interface.', 'https://ivoted.us/', 'Visit live site'),
        makeImg('Voting Flow 2',       './assets/images/iVoted_Voting2.png', 'Voting interface variation.', 'https://ivoted.us/', 'Visit live site'),
        makeImg('Voting Flow 3',       './assets/images/iVoted_Voting3.png', 'Voting interface variation.', 'https://ivoted.us/', 'Visit live site')
      ]
    },
    {
      slug: 'game-room',
      problem: 'A collection of browser games needs a shared place to discover and launch different experiences.',
      outcome: 'The public collection contains 18 browser games. Glimmerweald is a playable voxel sandbox with exploration, building, survival, and progression.',
      contribution: 'I directed the collection’s design, development, and iteration using AI-assisted workflows, including the shared launcher and release verification.',
      title: 'Game Room',
      filter: 'game room glimmerweald browser games',
      category: 'web',
      kicker: 'Browser games · Graphics',
      summary: 'An AI-assisted browser-game collection with a shared launcher for 18 games. The collection includes Glimmerweald, a voxel sandbox adventure with exploration, building, survival, and progression. The launcher provides game discovery and gameplay previews; games are playable on the public site.',
      accent: '#367a78',
      cardSummary: 'A playable collection of 18 browser games, including Glimmerweald.',
      cover: './assets/images/portfolio-135/game-room-cover.webp',
      coverAlt: 'Glimmerweald gameplay showing a blue voxel forest and glowing waystone.',
      links: [
        makeLink('Play Game Room', 'https://game-room-tanuj.vercel.app/'),
        makeLink('Play Glimmerweald', 'https://game-room-tanuj.vercel.app/games/glimmerweald/')
      ],
      gallery: [
        makeImg('Glimmerweald — Lumen Hollow', './assets/images/portfolio-135/game-room-cover.webp', 'A published Game Room gameplay preview showing a glowing waystone in the voxel wilderness.'),
        makeImg('Glimmerweald — Rime Tundra', './assets/images/portfolio-135/glimmerweald-gameplay.webp', 'A published gameplay preview from the launcher, showing a snowy biome, hotbar, compass, and minimap.')
      ]
    },
    {
      slug: 'tanuj-stack',
      problem: 'Reusable agent instructions and workflow references can be scattered across chats, repos, and local files.',
      outcome: 'The public skill index makes workflows readable offline and provides selective installation guidance and downloads.',
      contribution: 'I curated, adapted, and organized agent-workflow instructions and design references into a browsable, reusable skill library.',
      title: 'Tanuj Stack',
      filter: 'tanuj stack agent skills developer workflows',
      category: 'tools',
      kicker: 'Developer tooling · AI',
      summary: 'A curated library of reusable agent skills for interface design, reviewing changes, and release workflows. Its searchable index includes source instructions, guides, and downloadable skill folders for agent tools, bringing original workflows and adapted references together. Skills can be inspected and installed selectively rather than loaded all at once.',
      accent: '#ff7f89',
      cardSummary: 'A reusable library of agent skills for design, review, and release workflows.',
      cover: './assets/images/portfolio-135/tanuj-stack-cover.svg',
      coverAlt: 'Tanuj Stack branded title graphic in merlot and coral, representing design, review, and release workflows.',
      links: [
        makeLink('Browse skill index', 'https://tanuj-stack.vercel.app/'),
        makeLink('Setup instructions', 'https://tanuj-stack.vercel.app/setup.md')
      ],
      gallery: [
        makeImg('Tanuj Stack', './assets/images/portfolio-135/tanuj-stack-cover.svg', 'A title graphic reflecting the public index’s merlot and coral visual identity; not a screenshot of the interface.')
      ]
    }
  ];

  /* ── Render helpers ───────────────────────────────────── */
  const catalogMap = new Map(projectCatalog.map(p => [p.slug, p]));
  let lastTrigger = null, prevBodyOverflow = '';

  const renderLink = (link, compact = false) =>
    `<a class="project-link-pill${compact ? ' project-link-pill--compact' : ''}"
        href="${encodeURI(link.href)}" target="_blank" rel="noopener noreferrer">
      <ion-icon name="${escapeHtml(link.icon || 'open-outline')}"></ion-icon>
      <span>${escapeHtml(link.label)}</span>
    </a>`;

  const pickLinks = (p) => {
    const links   = Array.isArray(p.links) ? p.links : [];
    const isGH    = (h = '') => /github\.com/i.test(String(h));
    const source  = links.find(l => isGH(l.href)) || null;
    const primary = links.find(l => l?.href && !isGH(l.href)) || source;
    return { primary: primary || null, source };
  };

  const renderCard = (project) => {
    const { primary, source } = pickLinks(project);
    const pLabel = primary
      ? (source && primary.href === source.href ? 'Source'
        : /youtu\.be|youtube\.com/i.test(String(primary.href)) ? 'Watch demo'
        : 'Open project')
      : '';
    const pHref  = primary ? encodeURI(primary.href) : '';
    const sHref  = source  ? encodeURI(source.href)  : '';

    return `<li data-project-card data-category="${escapeHtml(project.category || 'web')}"${project.featured ? ' data-featured' : ''}>
      <article class="project-card${project.featured ? ' project-card--featured' : ''}" style="--project-accent:${project.accent};"
               data-project-open="${escapeHtml(project.slug)}">
        <div class="project-card-media">
          ${project.slug === 'sutra-island' ? '<img class="sutra-island-logo" src="./assets/images/sutra-logo.png" alt="" loading="lazy" data-no-zoom>' : ''}
          <img class="project-card-cover" src="${encodeURI(project.cover)}" alt="${escapeHtml(project.coverAlt ?? `${project.title} preview`)}"
               loading="lazy" data-no-zoom>
          ${project.brandMark && project.slug !== 'sutra-island' ? '<img class="project-card-brand-mark" src="./assets/images/sutra-logo.png" alt="" loading="lazy" data-no-zoom>' : ''}
        </div>
        <div class="project-card-body">
          <div class="project-card-header">
            <h3 class="project-card-title">${escapeHtml(project.title)}</h3>
            <p class="project-card-summary">${escapeHtml(project.cardSummary ?? project.summary)}</p>
            ${project.featured && project.contribution ? `<p class="project-card-contribution">${escapeHtml(project.contribution)}</p>` : ''}
          </div>
          ${project.featured ? '' : `<div class="project-card-meta">
            <span class="project-card-kicker">${escapeHtml(project.kicker)}</span>
          </div>`}
        <div class="project-card-actions">
            ${pHref ? `<a class="project-card-action project-card-action--primary"
                          href="${pHref}" target="_blank" rel="noopener noreferrer"
                          aria-label="${escapeHtml(pLabel)} for ${escapeHtml(project.title)}">
                          ${escapeHtml(pLabel)}</a>` : ''}
            ${sHref && !project.hideSource && (!primary || sHref !== pHref)
              ? `<a class="project-card-action" href="${sHref}"
                    target="_blank" rel="noopener noreferrer"
                    aria-label="Source code for ${escapeHtml(project.title)}">Source</a>` : ''}
            <button class="project-card-action project-card-action--ghost"
                    type="button" data-project-open="${escapeHtml(project.slug)}"
                    aria-label="Open details for ${escapeHtml(project.title)}">Details</button>
          </div>
        </div>
      </article>
    </li>`;
  };

  const renderDetail = (project) => {
    projectDetailPanel.style.setProperty('--project-accent', project.accent);
    projectDetailEyebrow.textContent = project.kicker;
    projectDetailTitle.textContent   = project.title;
    projectDetailSummary.textContent = project.summary;
    projectCaseStudy.innerHTML = [
      ['Problem', project.problem],
      ['My contribution', project.contribution],
      ['Outcome', project.outcome],
      ['Design choice', project.decision]
    ].filter(([, copy]) => copy).map(([label, copy]) => `<div><dt>${label}</dt><dd>${escapeHtml(copy)}</dd></div>`).join('');
    projectDetailLinks.innerHTML = project.links.map(link => renderLink(link)).join('');
    const linkedPages = new Set(project.links.map(link => link.href));
    projectDetailGallery.innerHTML = project.gallery.map(item => {
      const pageLinks = item.links.filter(link => {
        if (link.href === item.src || linkedPages.has(link.href)) return false;
        linkedPages.add(link.href);
        return true;
      });
      if (item.type === 'video') pageLinks.push(...item.links);
      return `
      <article class="project-detail-card${item.type === 'video' ? ' project-detail-card--video' : ''}">
        <div class="project-detail-card-media">
          ${item.type === 'video'
            ? `<video class="project-detail-video" src="${encodeURI(item.src)}"
                      ${item.poster ? `poster="${encodeURI(item.poster)}"` : ''}
                      controls preload="metadata" playsinline data-no-zoom></video>`
            : `<a class="project-screen-link" href="${encodeURI(item.src)}" target="_blank" rel="noopener noreferrer"
                  aria-label="Open full-size image: ${escapeHtml(item.title)}">
                  <img src="${encodeURI(item.src)}" alt="${escapeHtml(item.alt)}" loading="lazy" data-no-zoom>
                </a>`}
        </div>
        <div class="project-detail-card-body">
          <h4 class="project-detail-card-title">${escapeHtml(item.title)}</h4>
          <p class="project-detail-card-description">${escapeHtml(item.description)}</p>
          ${pageLinks.length ? `<div class="project-detail-card-links">${pageLinks.map(link => renderLink(link, true)).join('')}</div>` : ''}
        </div>
      </article>`;
    }).join('');
  };

  const sizeGalleryCards = (cards) => {
    const styles = getComputedStyle(projectDetailGallery);
    const row = parseFloat(styles.getPropertyValue('--gallery-row'));
    const gap = parseFloat(styles.getPropertyValue('--gallery-gap'));
    const spans = Array.from(cards, card => Math.ceil((card.getBoundingClientRect().height + gap) / row));

    Array.from(cards).forEach((card, i) => {
      card.style.setProperty('--gallery-span', spans[i]);
    });
  };
  const galleryObserver = typeof ResizeObserver === 'function'
    ? new ResizeObserver(entries => sizeGalleryCards(entries.map(entry => entry.target)))
    : null;

  const openDetail = (slug, trigger) => {
    const project = catalogMap.get(slug);
    if (!project || projectDetailShell.open) return;
    lastTrigger = trigger;
    prevBodyOverflow = document.body.style.overflow;
    renderDetail(project);
    projectDetailShell.showModal();
    projectDetailPanel.scrollTop = 0;
    document.body.style.overflow = 'hidden';
    if (galleryObserver) {
      const cards = projectDetailGallery.children;
      sizeGalleryCards(cards);
      projectDetailGallery.classList.add('is-masonry');
      Array.from(cards).forEach(card => galleryObserver.observe(card, { box: 'border-box' }));
    }
  };

  const closeDetail = () => {
    if (projectDetailShell.open) projectDetailShell.close();
  };

  projectGrid.innerHTML = projectCatalog.filter(project => project.featured).map(renderCard).join('');
  // A directory invitation, not a project or a detail-modal entry.
  const githubPortfolioCard = `<li>
    <article class="project-card project-card--github" style="--project-accent:#2da44e;">
      <div class="project-card-media">
        <img class="project-card-cover" src="./assets/images/portfolio-135/github-projects-cover.svg" alt="" loading="lazy" data-no-zoom>
      </div>
      <div class="project-card-body">
        <div class="project-card-header">
          <h3 class="project-card-title">More on GitHub</h3>
          <p class="project-card-summary">Check out all my other projects on GitHub.</p>
        </div>
        <div class="project-card-meta"><span class="project-card-kicker">Browse repositories</span></div>
        <div class="project-card-actions">
          <a class="project-card-action project-card-action--primary" href="https://github.com/tanujranjith" target="_blank" rel="noopener noreferrer" aria-label="Explore Tanuj Ranjith’s other projects on GitHub">View GitHub</a>
        </div>
      </div>
    </article>
  </li>`;
  moreProjectsGrid.innerHTML = projectCatalog.filter(project => !project.featured).map(renderCard).join('') + githubPortfolioCard;

  projectGrid.closest('section').addEventListener('click', (e) => {
    if (e.target.closest('a')) return;
    const card = e.target.closest('.project-card');
    const details = card?.querySelector('button[data-project-open]');
    if (details) openDetail(details.dataset.projectOpen, details);
  });

  projectDetailClose?.addEventListener('click', closeDetail);
  projectDetailBackdrop?.addEventListener('click', closeDetail);
  projectDetailShell.addEventListener('close', () => {
    galleryObserver?.disconnect();
    projectDetailGallery.classList.remove('is-masonry');
    document.body.style.overflow = prevBodyOverflow;
    lastTrigger?.focus({ preventScroll: true });
    lastTrigger = null;
  });
  projectDetailShell.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const controls = projectDetailPanel.querySelectorAll('button:not([disabled]), a[href], video[controls]');
    const first = controls[0];
    const last = controls[controls.length - 1];
    const boundary = e.shiftKey ? first : last;
    if (document.activeElement !== boundary) return;
    e.preventDefault();
    (e.shiftKey ? last : first).focus();
  });

  window.closeProjectDetail = closeDetail;
}

/* Robotics gallery controls and image enlargement. */
(function initRoboticsGallery() {
  const section = document.getElementById('robotics');
  if (!section) return;
  const track = section.querySelector('.robotics-track');
  const photos = [...track.querySelectorAll('img')];
  if (!photos.length) return;
  const previous = section.querySelector('[data-gallery-step="-1"]');
  const next = section.querySelector('[data-gallery-step="1"]');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0;
  let opener;

  const lightbox = document.createElement('dialog');
  lightbox.className = 'img-lightbox';
  lightbox.setAttribute('aria-label', 'Enlarged robotics photo');
  lightbox.innerHTML = `
    <button class="img-lightbox-close" type="button" aria-label="Close image" autofocus>×</button>
    <img class="img-lightbox-img" alt="">
    <div class="img-lightbox-controls gallery-arrows">
      <button type="button" aria-label="Previous enlarged photo">←</button>
      <span aria-live="polite"></span>
      <button type="button" aria-label="Next enlarged photo">→</button>
    </div>`;
  document.body.append(lightbox);
  const enlarged = lightbox.querySelector('img');
  const close = lightbox.querySelector('.img-lightbox-close');
  const [largePrevious, largeNext] = lightbox.querySelectorAll('.gallery-arrows button');
  const largePosition = lightbox.querySelector('.gallery-arrows span');
  let enlargedIndex = 0;
  const showPhoto = (index) => {
    enlargedIndex = Math.max(0, Math.min(photos.length - 1, index));
    const photo = photos[enlargedIndex];
    enlarged.src = photo.currentSrc || photo.src;
    enlarged.alt = photo.alt;
    largePosition.textContent = `${enlargedIndex + 1} / ${photos.length}`;
    largePrevious.setAttribute('aria-disabled', String(enlargedIndex === 0));
    largeNext.setAttribute('aria-disabled', String(enlargedIndex === photos.length - 1));
  };
  const openPhoto = (photo) => {
    opener = document.activeElement;
    showPhoto(photos.indexOf(photo));
    lightbox.showModal();
  };
  close.addEventListener('click', () => lightbox.close());
  largePrevious.addEventListener('click', () => showPhoto(enlargedIndex - 1));
  largeNext.addEventListener('click', () => showPhoto(enlargedIndex + 1));
  lightbox.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    showPhoto(enlargedIndex + (event.key === 'ArrowLeft' ? -1 : 1));
  });
  lightbox.addEventListener('click', (event) => {
    if (event.target === lightbox) lightbox.close();
  });
  lightbox.addEventListener('close', () => {
    enlarged.removeAttribute('src');
    opener?.focus({ preventScroll: true });
  });

  const slides = photos.map(photo => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'robotics-photo';
    button.tabIndex = -1;
    button.setAttribute('aria-label', `Enlarge ${photo.alt}`);
    photo.replaceWith(button);
    const caption = document.createElement('span');
    caption.className = 'robotics-photo-caption';
    caption.setAttribute('aria-hidden', 'true');
    caption.textContent = photo.alt;
    button.append(photo, caption);
    button.addEventListener('click', () => {
      if (!track.__wasDragging) openPhoto(photo);
    });
    return button;
  });
  const maxScroll = () => Math.max(0, track.scrollWidth - track.clientWidth);
  const update = () => {
    const atStart = track.scrollLeft <= 1;
    const atEnd = track.scrollLeft >= maxScroll() - 1;
    const edge = track.getBoundingClientRect().left;
    const firstVisible = slides.findIndex(slide => slide.getBoundingClientRect().right > edge + 1);
    current = atStart ? 0 : atEnd ? photos.length - 1 : Math.max(0, firstVisible);
    previous.setAttribute('aria-disabled', String(atStart));
    next.setAttribute('aria-disabled', String(atEnd));
  };
  const move = (step) => {
    const edge = track.getBoundingClientRect().left;
    const scrolled = track.scrollLeft;
    const limit = maxScroll();
    const offsets = slides.map(slide => Math.min(limit, slide.getBoundingClientRect().left - edge + scrolled));
    const left = step > 0
      ? offsets.find(offset => offset > scrolled + 1)
      : offsets.findLast(offset => offset < scrolled - 1);
    if (left === undefined) return;
    track.scrollTo({ left, behavior: reduceMotion.matches ? 'instant' : 'smooth' });
    if (reduceMotion.matches) update();
  };
  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  track.addEventListener('wheel', (event) => {
    if (!event.cancelable || event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
    const scale = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? track.clientWidth : 1;
    const distance = event.deltaY * scale;
    const canScroll = distance > 0 ? track.scrollLeft < maxScroll() - 1 : track.scrollLeft > 1;
    if (!canScroll) return;
    event.preventDefault();
    track.scrollLeft += distance;
  }, { passive: false });
  track.addEventListener('keydown', (event) => {
    if (event.target !== track) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1);
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openPhoto(photos[current]);
    }
  });
  let scrollTimer;
  track.addEventListener('scroll', () => {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(update, 120);
  }, { passive: true });
  new ResizeObserver(update).observe(track);
  update();
})();

const resumePreview = document.querySelector('[data-resume-src]');
resumePreview?.closest('details').addEventListener('toggle', (event) => {
  if (!event.currentTarget.open || resumePreview.childElementCount) return;
  const pdf = document.createElement('iframe');
  pdf.className = 'resume-doc';
  pdf.title = 'Résumé PDF preview';
  pdf.src = resumePreview.dataset.resumeSrc;
  resumePreview.append(pdf);
});


/* ═══════════════════════════════════════════════════════════
   GALLERY: click-and-drag to pan (mouse). Touch uses native scroll.
═══════════════════════════════════════════════════════════ */
(function initRoboticsDrag() {
  const track = document.querySelector('.robotics-track');
  if (!track) return;

  let down = false, startX = 0, startScroll = 0, moved = false, pid = null;
  let vel = 0, lastScroll = 0, lastT = 0;        // velocity in px/ms
  let raf = null;

  const stopMomentum = () => { if (raf !== null) { cancelAnimationFrame(raf); raf = null; } };

  function momentum(now) {
    const dt = Math.min(now - lastT, 40) || 16;
    lastT = now;
    track.scrollLeft += vel * dt;
    // Stop at the edges.
    const max = track.scrollWidth - track.clientWidth;
    if (track.scrollLeft <= 0)   { track.scrollLeft = 0;   vel = 0; }
    if (track.scrollLeft >= max) { track.scrollLeft = max; vel = 0; }
    vel *= Math.pow(0.95, dt / 16);              // friction (frame-rate independent)
    if (Math.abs(vel) < 0.015) { raf = null; return; }   // ~15 px/s -> rest
    raf = requestAnimationFrame(momentum);
  }

  track.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') return;       // let touch scroll natively
    if (e.button !== 0) return;
    stopMomentum();
    down = true; moved = false; pid = e.pointerId;
    startX = e.clientX;
    startScroll = lastScroll = track.scrollLeft;
    lastT = performance.now();
    vel = 0;
  });

  track.addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - startX;
    // Only begin a real drag past a small threshold — a plain click stays a
    // click (so the image still opens the lightbox), and capture is taken
    // only once dragging starts so it doesn't swallow the click event.
    if (!moved && Math.abs(dx) > 4) {
      moved = true;
      track.classList.add('is-dragging');
      track.setPointerCapture?.(pid);
    }
    if (moved) {
      track.scrollLeft = startScroll - dx;
      e.preventDefault();
      // Track flick velocity from how fast scrollLeft is changing.
      const now = performance.now();
      const dt = now - lastT;
      if (dt > 0) {
        const v = (track.scrollLeft - lastScroll) / dt;
        vel = 0.8 * v + 0.2 * vel;               // light smoothing
        lastT = now;
        lastScroll = track.scrollLeft;
      }
    }
  });

  const end = () => {
    if (!down) return;
    down = false;
    track.classList.remove('is-dragging');
    track.__wasDragging = moved;                 // checked by the image click handler
    setTimeout(() => { track.__wasDragging = false; }, 0);
    // Fling: the harder the flick, the further it glides.
    if (moved && Math.abs(vel) > 0.02) {
      lastT = performance.now();
      stopMomentum();
      raf = requestAnimationFrame(momentum);
    }
  };
  track.addEventListener('pointerup', end);
  track.addEventListener('pointercancel', end);

  // A new interaction (wheel or pointer) cancels an in-flight fling.
  track.addEventListener('wheel', stopMomentum, { passive: true });

  // Stop the browser's native image-drag ghost from hijacking the pan.
  track.querySelectorAll('img').forEach(img =>
    img.addEventListener('dragstart', (e) => e.preventDefault()));
})();


/* ═══════════════════════════════════════════════════════════
   NAV BACKGROUND on scroll
═══════════════════════════════════════════════════════════ */
(function () {
  const nav = document.querySelector('.site-nav');
  if (!nav) return;
  const update = () => nav.classList.toggle('scrolled', window.scrollY > 20);
  window.addEventListener('scroll', update, { passive: true });
  update();
})();






/* ═══════════════════════════════════════════════════════════
   EXPANDABLE TABS — PROJECT FILTER
═══════════════════════════════════════════════════════════ */
(function initProjectTabs() {
  const tabs = document.querySelectorAll('.exp-tab');
  const grid = document.getElementById('work');
  if (!tabs.length || !grid) return;

  function filterCards(tab) {
    const category = tab.dataset.tab;
    tabs.forEach(t => {
      t.classList.toggle('active', t === tab);
      t.setAttribute('aria-selected', String(t === tab));
    });
    grid.querySelectorAll('[data-project-card]').forEach(card => {
      const match = category === 'all' || card.dataset.category === category;
      card.toggleAttribute('data-hidden', !match);
    });
  }

  tabs.forEach(tab => tab.addEventListener('click', () => filterCards(tab)));
})();


/* ═══════════════════════════════════════════════════════════
   BEAMS CANVAS — FOOTER BACKGROUND
═══════════════════════════════════════════════════════════ */
(function initBeamsBackground() {
  const canvas = document.getElementById('beams-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const BEAM_COUNT = 6;
  const HUES = [220, 230, 210, 240, 215, 225];

  function makeBeam(index) {
    return {
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      angle: (Math.random() * Math.PI * 2),
      speed: 0.3 + Math.random() * 0.5,
      length: 120 + Math.random() * 180,
      width: 2 + Math.random() * 3,
      hue: HUES[index % HUES.length],
      pulse: Math.random() * Math.PI * 2,
      pulseSpeed: 0.02 + Math.random() * 0.02,
      opacity: 0.4 + Math.random() * 0.5,
    };
  }

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width  = rect.width  || window.innerWidth;
    canvas.height = rect.height || 300;
  }

  resize();
  window.addEventListener('resize', resize, { passive: true });

  const beams = Array.from({ length: BEAM_COUNT }, (_, i) => makeBeam(i));

  function drawBeam(b) {
    const alpha = b.opacity * (0.7 + 0.3 * Math.sin(b.pulse));
    const dx = Math.cos(b.angle) * b.length;
    const dy = Math.sin(b.angle) * b.length;
    const grad = ctx.createLinearGradient(b.x, b.y, b.x + dx, b.y + dy);
    grad.addColorStop(0,   `hsla(${b.hue}, 70%, 60%, 0)`);
    grad.addColorStop(0.4, `hsla(${b.hue}, 70%, 60%, ${alpha})`);
    grad.addColorStop(1,   `hsla(${b.hue}, 70%, 60%, 0)`);
    ctx.save();
    ctx.strokeStyle = grad;
    ctx.lineWidth   = b.width;
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.x + dx, b.y + dy);
    ctx.stroke();
    ctx.restore();
  }

  function tickBeam(b) {
    b.x     += Math.cos(b.angle) * b.speed;
    b.y     += Math.sin(b.angle) * b.speed;
    b.pulse += b.pulseSpeed;
    const w = canvas.width, h = canvas.height;
    const margin = b.length;
    if (b.x < -margin || b.x > w + margin || b.y < -margin || b.y > h + margin) {
      const side = Math.floor(Math.random() * 4);
      if (side === 0)      { b.x = Math.random() * w; b.y = -margin; }
      else if (side === 1) { b.x = w + margin;         b.y = Math.random() * h; }
      else if (side === 2) { b.x = Math.random() * w; b.y = h + margin; }
      else                 { b.x = -margin;             b.y = Math.random() * h; }
      b.angle = Math.atan2(h / 2 - b.y, w / 2 - b.x) + (Math.random() - 0.5) * 1.2;
    }
  }

  function animate() {
    requestAnimationFrame(animate);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    beams.forEach(b => { tickBeam(b); drawBeam(b); });
  }
  animate();
})();


/* ═══════════════════════════════════════════════════════════
   BACKGROUND SHADER — site-wide animated WebGL flow field
   Domain-warped fractal noise tinted with the navy accent.
   Sits behind all content; subtle enough to keep text readable.
═══════════════════════════════════════════════════════════ */
(function initBackgroundShader() {
  const canvas = document.getElementById('bg-shader');
  if (!canvas) return;

  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false })
          || canvas.getContext('experimental-webgl', { antialias: false, alpha: false, depth: false });
  if (!gl) return; // graceful fallback: body base color shows instead

  const VERT = `
    attribute vec2 a_pos;
    void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
  `;

  const FRAG = `
    precision highp float;
    uniform vec2  u_res;
    uniform float u_time;
    uniform vec3  u_accent;
    uniform float u_dark;   // 1.0 = dark theme, 0.0 = light

    // Smooth, clean height field — layered ridges, no grainy noise.
    float surface(vec2 p, float t) {
      float h = 0.0;
      h +=        sin(p.x * 1.20 + t * 0.55);
      h +=        sin(p.y * 1.55 - t * 0.45);
      h += 0.80 * sin((p.x + p.y) * 0.95 + t * 0.35);
      h += 0.60 * sin((p.x - p.y) * 1.85 - t * 0.65);
      h += 0.45 * sin(length(p - vec2(sin(t * 0.25) * 1.5, cos(t * 0.21) * 1.5)) * 2.4 - t * 0.9);
      return h;
    }

    // Faux studio environment that the glass reflects / refracts.
    vec3 env(vec2 dir, vec3 base, vec3 accent, float dark) {
      float g = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
      vec3 c = mix(base, mix(base * 1.5, accent, 0.40), g);
      // soft light booth — a couple of bright reflections
      c += vec3(1.0) * exp(-3.2 * length(dir - vec2(0.35, 0.55))) * mix(0.18, 0.36, dark);
      c += accent    * exp(-4.0 * length(dir + vec2(0.45, 0.30))) * mix(0.08, 0.45, dark);
      return c;
    }

    void main() {
      vec2 uv = gl_FragCoord.xy / u_res.xy;
      vec2 p  = (uv - 0.5) * vec2(u_res.x / u_res.y, 1.0) * 4.2;
      float t = u_time * 0.35;

      // surface normal from the height-field gradient -> glassy lighting
      float e  = 0.045;
      float h  = surface(p, t);
      float hx = surface(p + vec2(e, 0.0), t);
      float hy = surface(p + vec2(0.0, e), t);
      vec3  n  = normalize(vec3(h - hx, h - hy, e * 5.0));

      vec3 viewDir = vec3(0.0, 0.0, 1.0);
      float fres = pow(1.0 - max(n.z, 0.0), 2.4);          // Fresnel: more reflective at edges

      vec3 darkBase  = vec3(0.012, 0.018, 0.038);
      vec3 lightBase = vec3(1.0, 1.0, 1.0);
      vec3 base = mix(lightBase, darkBase, u_dark);

      // Refraction through the glass, with chromatic dispersion (prismatic edges).
      vec2 d = uv * 2.0 - 1.0;
      vec2 bend = n.xy * 0.26;
      vec3 trans;
      trans.r = env(d + bend * 1.05, base, u_accent, u_dark).r;
      trans.g = env(d + bend * 1.00, base, u_accent, u_dark).g;
      trans.b = env(d + bend * 0.95, base, u_accent, u_dark).b;

      // Reflection of the environment off the glass surface.
      vec3 refl = env(reflect(-viewDir, n).xy, base, u_accent, u_dark);

      // Glass = Fresnel blend of transmission (face) and reflection (grazing edges).
      vec3 col = mix(trans, refl, clamp(fres * 0.85, 0.0, 1.0));

      // Sharp mirror glints on top — reduced so white flares stay subdued.
      vec3 lightDir = normalize(vec3(0.45, 0.65, 0.62));
      vec3 halfDir  = normalize(lightDir + viewDir);
      float spec = pow(max(dot(n, halfDir), 0.0), 140.0);
      col += vec3(1.0) * spec * mix(0.30, 0.48, u_dark);

      // Cool accent rim sheen.
      col += u_accent * fres * mix(0.10, 0.20, u_dark);

      // gentle vignette so the panel settles into the page edges
      float vig = smoothstep(1.35, 0.30, length(uv - 0.5));
      col *= mix(0.90, 1.0, vig);

      // Hard ceiling: no pixel exceeds this brightness, keeping text legible
      // without any CSS overlay or visible box anywhere on the page.
      col = min(col, vec3(0.74));

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  function compile(type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn('bg-shader compile error:', gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  const vs = compile(gl.VERTEX_SHADER, VERT);
  const fs = compile(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return;

  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn('bg-shader link error:', gl.getProgramInfoLog(prog));
    return;
  }
  gl.useProgram(prog);

  // full-screen triangle
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'a_pos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const uRes    = gl.getUniformLocation(prog, 'u_res');
  const uTime   = gl.getUniformLocation(prog, 'u_time');
  const uAccent = gl.getUniformLocation(prog, 'u_accent');
  const uDark   = gl.getUniformLocation(prog, 'u_dark');

  // Mobile / touch devices: render a single static frame instead of an
  // animation loop. An animated full-screen canvas behind backdrop-filter
  // panels re-blurs every frame and drains battery on phones.
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lowPower = window.matchMedia('(max-width: 768px)').matches
                || window.matchMedia('(pointer: coarse)').matches;
  const staticOnly = reduceMotion || lowPower;

  // render at a reduced scale — it's a soft backdrop, not a sharp asset
  // (lower still on mobile, where the static frame is GPU-cheap)
  const SCALE = lowPower ? 0.45 : 0.6;
  const DPR_CAP = lowPower ? 1.0 : 1.5;
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
    const w = Math.max(1, Math.floor(window.innerWidth  * dpr * SCALE));
    const h = Math.max(1, Math.floor(window.innerHeight * dpr * SCALE));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    gl.uniform2f(uRes, w, h);
    if (staticOnly) drawStatic();   // re-render the frozen frame at the new size
  }

  // theme-aware tint
  function hexToRgb(hex) {
    const m = hex.trim().replace('#', '');
    const n = parseInt(m.length === 3 ? m.replace(/(.)/g, '$1$1') : m, 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  function syncTheme() {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    const accent = getComputedStyle(document.documentElement)
      .getPropertyValue('--accent').trim() || '#4169e1';
    const rgb = accent.startsWith('#') ? hexToRgb(accent) : [0.255, 0.412, 0.882];
    gl.uniform3f(uAccent, rgb[0], rgb[1], rgb[2]);
    gl.uniform1f(uDark, isLight ? 0.0 : 1.0);
  }
  let raf = null;
  let start = null;
  function drawStatic() {
    gl.uniform1f(uTime, 9.0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function frame(now) {
    if (start === null) start = now;
    gl.uniform1f(uTime, (now - start) / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    raf = requestAnimationFrame(frame);
  }
  function play() {
    if (raf === null) raf = requestAnimationFrame(frame);
  }
  function stop() {
    if (raf !== null) { cancelAnimationFrame(raf); raf = null; }
  }

  // initial sizing + theme (drawStatic is now defined for resize() to call)
  resize();
  syncTheme();
  window.addEventListener('resize', resize, { passive: true });
  new MutationObserver(() => { syncTheme(); if (staticOnly) drawStatic(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  if (staticOnly) {
    drawStatic();   // one frozen frame — no animation loop on mobile / reduced-motion
  } else {
    play();
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop(); else { start = null; play(); }
    });
  }
})();


/* ═══════════════════════════════════════════════════════════
   ENTRANCE ANIMATIONS
═══════════════════════════════════════════════════════════ */
(function initScrollReveals() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-visible');
      io.unobserve(e.target);
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -48px 0px' });

  document.querySelectorAll('.section-header').forEach(el => {
    if (el.closest('.projects-section') || el.getBoundingClientRect().top < window.innerHeight) return;
    el.classList.add('anim-enter');
    io.observe(el);
  });
})();
