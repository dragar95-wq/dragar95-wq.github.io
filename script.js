document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', () => {
      document.body.dataset.lastSection = link.getAttribute('href').slice(1);
    });
  });
});
