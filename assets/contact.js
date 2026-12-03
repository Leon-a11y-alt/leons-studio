// Contact form: sends through Netlify Forms without leaving the page.
// On Netlify it posts to Netlify Forms; anywhere else (GitHub Pages) it opens the visitor's email app instead.
(() => {
  const form = document.querySelector('.ct-form');
  if (!form) return;
  const status = form.querySelector('.ct-status');
  const btn = form.querySelector('.ct-submit');
  const say = (text, cls) => { status.textContent = text; status.className = 'ct-status ' + (cls || ''); };

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    // Not on Netlify (e.g. GitHub Pages): open the visitor's email app with the message filled in,
    // addressed to the email link shown in the Contact card.
    const mailLink = document.querySelector('.ct-list a[href^="mailto:"]');
    if (!/netlify\.app$/.test(location.hostname) && mailLink) {
      const f = new FormData(form);
      const subject = 'Portfolio enquiry from ' + f.get('name');
      const bodyText = f.get('message') + '\n\n' + f.get('name') + ' (' + f.get('email') + ')';
      location.href = mailLink.href + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(bodyText);
      say('Your email app should open with the message ready to send.', 'ok');
      return;
    }
    btn.disabled = true;
    say('Sending…');
    try {
      const res = await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(new FormData(form)).toString(),
      });
      if (!res.ok) throw new Error(res.status);
      form.reset();
      say('Thanks! Your message has been sent. I will get back to you soon.', 'ok');
    } catch {
      say('Sorry, the message could not be sent right now. Please email me instead.', 'err');
    } finally {
      btn.disabled = false;
    }
  });
})();
