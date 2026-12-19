// =====================================================
// 0. 설정값 (README에도 적어 주세요)
// =====================================================
const GITHUB_USERNAME = 'your-github-id'; // ← 본인 GitHub 아이디로 바꾸세요
const NAV_SCROLL_OFFSET = 60;             // 스크롤 60px 이상이면 네비 배경 변경
const SCROLL_TOP_OFFSET = 300;            // 스크롤 300px 이상이면 맨 위 버튼 표시
const OBSERVER_THRESHOLD = 0.2;           // 요소가 20% 보이면 애니메이션 시작
const MAX_REPOS = 12;                     // 가져올 저장소 최대 개수

// 사용자가 입력한 글자가 HTML로 해석되지 않게 안전하게 바꿔 주는 함수
const escapeHTML = (text) =>
  String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

// =====================================================
// 1. 햄버거 메뉴
// =====================================================
const hamburger = document.querySelector('.hamburger');
const navMenu = document.querySelector('.nav-menu');
const navLinks = document.querySelectorAll('.nav-menu a');

const setMenuOpen = (isOpen) => {
  navMenu.classList.toggle('active', isOpen);
  hamburger.setAttribute('aria-expanded', String(isOpen));
};

hamburger.addEventListener('click', () => {
  setMenuOpen(!navMenu.classList.contains('active'));
});

// 메뉴 항목을 누르면 메뉴 닫기
navLinks.forEach((link) => {
  link.addEventListener('click', () => setMenuOpen(false));
});

// =====================================================
// 2. 다크 모드 (이벤트 → 테마 상태 변경 → 화면 변경)
// =====================================================
const themeToggle = document.querySelector('.theme-toggle');

const applyTheme = (theme) => {
  document.documentElement.setAttribute('data-theme', theme);
  themeToggle.textContent = theme === 'dark' ? '☀️' : '🌙';
  localStorage.setItem('theme', theme);
};

// 저장된 값이 있으면 그것을, 없으면 컴퓨터의 다크 모드 설정을 따라가요
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches
  ? 'dark'
  : 'light';
applyTheme(localStorage.getItem('theme') || systemTheme);

themeToggle.addEventListener('click', () => {
  const currentTheme = document.documentElement.getAttribute('data-theme');
  applyTheme(currentTheme === 'dark' ? 'light' : 'dark');
});

// =====================================================
// 3. 스크롤 이벤트 (네비 배경 + 맨 위로 버튼)
// =====================================================
const siteHeader = document.querySelector('.site-header');
const scrollTopBtn = document.querySelector('.scroll-top');

window.addEventListener('scroll', () => {
  const { scrollY } = window;
  siteHeader.classList.toggle('scrolled', scrollY > NAV_SCROLL_OFFSET);
  scrollTopBtn.classList.toggle('show', scrollY > SCROLL_TOP_OFFSET);
});

scrollTopBtn.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

// =====================================================
// 4. 스크롤 애니메이션 (Intersection Observer)
// =====================================================
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target); // 한 번만 보여 주면 감시 끝
      }
    });
  },
  { threshold: OBSERVER_THRESHOLD }
);

const observeFadeIns = () => {
  document
    .querySelectorAll('.fade-in:not(.visible)')
    .forEach((element) => observer.observe(element));
};

// =====================================================
// 5. Projects (API 호출 → 상태 변경 → 화면 변경)
// =====================================================
const projectsContent = document.querySelector('#projects-content');
const projectFilters = document.querySelector('#project-filters');

// 상태: status는 'loading' | 'success' | 'error' | 'empty' 중 하나
const projectsState = {
  status: 'loading',
  repos: [],
  filter: 'all',
  errorMessage: '',
};

// 상태를 바꾸면 화면도 반드시 다시 그려요
const setProjectsState = (patch) => {
  Object.assign(projectsState, patch);
  renderProjects();
};

// 저장소 하나를 카드 HTML로 바꾸기
const createCard = (repo) => {
  const { name, description, html_url, language, stargazers_count, updated_at } = repo;
  const updated = new Date(updated_at).toLocaleDateString('ko-KR');

  return `
    <article class="project-card fade-in">
      <h3><a href="${escapeHTML(html_url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(name)}</a></h3>
      <p class="project-desc">${escapeHTML(description || '설명이 없습니다.')}</p>
      <div class="project-meta">
        <span>💻 ${escapeHTML(language || '기타')}</span>
        <span>⭐ ${stargazers_count}</span>
        <span>🕒 ${updated}</span>
      </div>
    </article>
  `;
};

// 언어별 필터 버튼 그리기
const renderFilters = () => {
  const { status, repos, filter } = projectsState;

  if (status !== 'success') {
    projectFilters.innerHTML = '';
    return;
  }

  const languages = [...new Set(repos.map((repo) => repo.language).filter(Boolean))];
  const options = ['all', ...languages];

  projectFilters.innerHTML = options
    .map(
      (option) => `
        <button type="button"
                class="filter-btn ${option === filter ? 'active' : ''}"
                data-filter="${escapeHTML(option)}">
          ${option === 'all' ? '전체' : escapeHTML(option)}
        </button>`
    )
    .join('');
};

// 상태에 맞는 화면 그리기
const renderProjects = () => {
  const { status, repos, filter, errorMessage } = projectsState;

  renderFilters();

  if (status === 'loading') {
    projectsContent.innerHTML = `
      <div class="status-box">
        <div class="spinner" aria-hidden="true"></div>
        <p>로딩 중...</p>
      </div>`;
    return;
  }

  if (status === 'error') {
    projectsContent.innerHTML = `
      <div class="status-box">
        <p>프로젝트를 불러올 수 없습니다.</p>
        <p class="status-detail">${escapeHTML(errorMessage)}</p>
        <button type="button" class="btn btn-primary" data-action="retry">다시 시도</button>
      </div>`;
    return;
  }

  if (status === 'empty') {
    projectsContent.innerHTML = `
      <div class="status-box">
        <p>표시할 프로젝트가 없습니다.</p>
      </div>`;
    return;
  }

  // success
  const visibleRepos =
    filter === 'all' ? repos : repos.filter((repo) => repo.language === filter);

  projectsContent.innerHTML = `
    <div class="projects-grid">
      ${visibleRepos.map(createCard).join('')}
    </div>`;
  observeFadeIns();
};

// GitHub에서 저장소 목록 가져오기
const fetchRepos = async () => {
  setProjectsState({ status: 'loading' });

  try {
    const url = `https://api.github.com/users/${GITHUB_USERNAME}/repos?sort=updated&per_page=${MAX_REPOS}`;
    const response = await fetch(url);

    if (!response.ok) {
      if (response.status === 403) {
        throw new Error('GitHub 요청 한도를 넘었어요. 잠시 후 다시 시도해 주세요.');
      }
      if (response.status === 404) {
        throw new Error('GitHub 사용자를 찾을 수 없어요. 아이디를 확인해 주세요.');
      }
      throw new Error(`서버 오류가 발생했어요. (${response.status})`);
    }

    const repos = await response.json();
    setProjectsState({
      repos,
      filter: 'all',
      status: repos.length > 0 ? 'success' : 'empty',
    });
  } catch (error) {
    const message =
      error instanceof TypeError ? '네트워크 연결을 확인해 주세요.' : error.message;
    setProjectsState({ status: 'error', errorMessage: message });
  }
};

// 카드가 나중에 만들어지므로, 부모에서 한꺼번에 클릭을 지켜봐요 (이벤트 위임)
projectsContent.addEventListener('click', (event) => {
  if (event.target.closest('[data-action="retry"]')) {
    fetchRepos();
  }
});

projectFilters.addEventListener('click', (event) => {
  const button = event.target.closest('[data-filter]');
  if (button) {
    setProjectsState({ filter: button.dataset.filter });
  }
});

// =====================================================
// 6. 문의 폼 (입력 → 검증 상태 변경 → 에러 메시지 표시/숨김)
// =====================================================
const contactForm = document.querySelector('#contact-form');
const formSuccess = document.querySelector('#form-success');
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// 각 칸의 검사 규칙: 문제가 있으면 메시지를, 괜찮으면 빈 글자('')를 돌려줘요
const validators = {
  name: (value) => (value.trim() ? '' : '이름을 입력해 주세요.'),
  email: (value) => {
    if (!value.trim()) return '이메일을 입력해 주세요.';
    return EMAIL_PATTERN.test(value.trim())
      ? ''
      : '올바른 이메일 형식이 아니에요. (예: name@example.com)';
  },
  message: (value) => {
    const text = value.trim();
    if (!text) return '메시지를 입력해 주세요.';
    return text.length >= 10 ? '' : '메시지는 10자 이상 입력해 주세요.';
  },
};

const fields = Object.keys(validators);

// 상태: 각 칸의 에러 메시지
const formErrors = { name: '', email: '', message: '' };

// 상태를 화면에 반영
const renderFieldError = (field) => {
  const input = contactForm.elements[field];
  const errorElement = document.querySelector(`#${field}-error`);
  const hasError = Boolean(formErrors[field]);

  errorElement.textContent = formErrors[field];
  input.classList.toggle('invalid', hasError);
  input.setAttribute('aria-invalid', String(hasError));
};

// 검사하고, 상태를 바꾸고, 화면 반영. 통과하면 true
const validateField = (field) => {
  const input = contactForm.elements[field];
  formErrors[field] = validators[field](input.value);
  renderFieldError(field);
  return formErrors[field] === '';
};

fields.forEach((field) => {
  const input = contactForm.elements[field];

  // 칸을 벗어날 때 검사
  input.addEventListener('blur', () => validateField(field));

  // 이미 에러가 떠 있으면, 고치는 동안 바로 다시 검사
  input.addEventListener('input', () => {
    formSuccess.hidden = true;
    if (formErrors[field]) validateField(field);
  });
});

contactForm.addEventListener('submit', (event) => {
  event.preventDefault(); // 페이지가 새로고침되는 기본 동작을 막아요

  // 모든 칸을 검사 (map으로 전부 검사한 뒤 every로 결과 확인)
  const isValid = fields.map(validateField).every(Boolean);

  if (!isValid) {
    formSuccess.hidden = true;
    contactForm.querySelector('.invalid').focus();
    return;
  }

  contactForm.reset();
  formSuccess.hidden = false;
});

// =====================================================
// 7. 시작!
// =====================================================
observeFadeIns();
fetchRepos();