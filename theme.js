(() => {

  const key = 'jm-theme';
  const current = () => document.documentElement.dataset.theme;
  let preference;
  try { preference = localStorage.getItem(key); } catch {}
  const apply = (value) => {
    document.documentElement.dataset.theme = value;
    const dark = value === 'dark';
    document.querySelector('meta[name="theme-color"]').content = dark ? '#101011' : '#faf9f6';
    const toggle = document.querySelector('#mode');
    if (toggle) {
      const label = dark ? 'Switch to light mode' : 'Switch to dark mode';
      toggle.setAttribute('aria-label',label);
      toggle.title = label;
    }
  };
  apply(preference || 'dark');
  window.addEventListener('storage',e=>{
    if (e.key !== key) return;
    preference = e.newValue;
    apply(preference || 'dark');
  });
  window.addEventListener('DOMContentLoaded', () => {
    const toggle = document.querySelector('#mode');
    apply(current());
    let transition;
    toggle.addEventListener('click', () => {
      transition?.skipTransition();
      const next = preference = current() === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(key,next); } catch {}
      if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
        apply(next);
        return;
      }
      const bounds = toggle.getBoundingClientRect();
      const x = bounds.x + bounds.width/2;
      const y = bounds.y + bounds.height/2;
      const reach = Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
      const style = document.documentElement.style;
      style.setProperty('--center',x+'px '+y+'px');
      style.setProperty('--reach',reach+'px');
      transition = document.startViewTransition(() => apply(next));
      transition.ready.catch(()=>{});
    });
  });
})();
