'use client';
/** Port of odishaaspirants public/js/admin.js: mobile sidebar drawer + live clock. */
import { useEffect } from 'react';

export default function AdminShellClient() {
  useEffect(() => {
    const sidebar = document.getElementById('adminSidebar');
    const backdrop = document.getElementById('sidebarBackdrop');
    const toggleBtn = document.getElementById('sidebarToggleBtn');
    const bottomMenuBtn = document.getElementById('bottomMenuTrigger');
    const closeBtn = document.getElementById('sidebarCloseBtn');

    const open = () => { sidebar?.classList.add('open'); backdrop?.classList.add('active'); document.body.style.overflow = 'hidden'; };
    const close = () => { sidebar?.classList.remove('open'); backdrop?.classList.remove('active'); document.body.style.overflow = ''; };
    const toggle = () => (sidebar?.classList.contains('open') ? close() : open());
    const onNav = () => { if (window.innerWidth <= 992) close(); };

    toggleBtn?.addEventListener('click', open);
    bottomMenuBtn?.addEventListener('click', toggle);
    closeBtn?.addEventListener('click', close);
    backdrop?.addEventListener('click', close);
    const links = sidebar ? Array.from(sidebar.querySelectorAll('a.nav-item')) : [];
    links.forEach(l => l.addEventListener('click', onNav));

    const tick = () => {
      const el = document.getElementById('clockTime');
      if (el) el.textContent = new Date().toLocaleTimeString('en-IN', { hour12: true });
    };
    tick();
    const timer = setInterval(tick, 1000);

    return () => {
      clearInterval(timer);
      toggleBtn?.removeEventListener('click', open);
      bottomMenuBtn?.removeEventListener('click', toggle);
      closeBtn?.removeEventListener('click', close);
      backdrop?.removeEventListener('click', close);
      links.forEach(l => l.removeEventListener('click', onNav));
      document.body.style.overflow = '';
    };
  }, []);
  return null;
}
