import ExecutionEnvironment from '@docusaurus/ExecutionEnvironment';

function appearOnScroll() {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }

  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('in');
      observer.unobserve(entry.target);
    }
  }), { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });

  document.querySelectorAll('main section[class*="section_"] > [class*="wrap_"] > *').forEach(element => {
    if (!element.classList.contains('appear')) {
      element.classList.add('appear');
      observer.observe(element);
    }
  });
}

export function onRouteDidUpdate({ location }) {
  if (ExecutionEnvironment.canUseDOM && location.pathname.replace(/\/$/, '') === '/fbt') {
    setTimeout(appearOnScroll);
  }
}
