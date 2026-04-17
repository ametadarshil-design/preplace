/* ═══════════════════════════════════════════════════
   ResumeForge — temp_resume.js
   Two Overleaf-inspired templates: Deedy-CV & Jake's
═══════════════════════════════════════════════════ */

const API_BASE = 'http://localhost:5000';

let currentTemplate = 'deedy';
let expCount = 0, eduCount = 0, projCount = 0;

/* ─── 1. OPEN / CLOSE EDITOR ─────────────────────── */
function openEditor(template) {
  currentTemplate = template;
  document.getElementById('ed-label').textContent =
    template === 'deedy' ? 'Editing: Deedy-CV' : "Editing: Jake's Resume";

  document.getElementById('selection-page').style.display = 'none';
  const overlay = document.getElementById('editor-overlay');
  overlay.classList.remove('editor-hidden');

  // Pre-populate with one experience + education
  if (expCount === 0) addExperience();
  if (eduCount === 0) addEducation();
  if (projCount === 0) addProject();

  renderResume();
  loadSavedResume();   // ← loads saved data from DB when editor opens
}

function closeEditor() {
  document.getElementById('editor-overlay').classList.add('editor-hidden');
  document.getElementById('selection-page').style.display = '';
}

/* ─── 2. DYNAMIC FORM ITEMS ──────────────────────── */
function addExperience() {
  const id = expCount++;
  const html = `
    <div class="ed-dyn-item" id="exp-${id}">
      <button class="ed-remove" onclick="removeItem('exp-${id}')">✕</button>
      <div class="ed-field"><label>Job Title</label>
        <input type="text" id="exp-title-${id}" placeholder="e.g. Software Engineer" oninput="renderResume()"/></div>
      <div class="ed-field"><label>Company</label>
        <input type="text" id="exp-company-${id}" placeholder="e.g. Google" oninput="renderResume()"/></div>
      <div class="ed-row2">
        <div class="ed-field"><label>Location</label>
          <input type="text" id="exp-loc-${id}" placeholder="San Francisco, CA" oninput="renderResume()"/></div>
        <div class="ed-field"><label>Dates</label>
          <input type="text" id="exp-dates-${id}" placeholder="Jan 2022 – Present" oninput="renderResume()"/></div>
      </div>
      <div class="ed-field"><label>Bullet Points <span class="ed-hint">(one per line)</span></label>
        <textarea id="exp-bullets-${id}" rows="3" placeholder="Built scalable APIs serving 1M+ users&#10;Reduced load time by 40%" oninput="renderResume()"></textarea></div>
    </div>`;
  document.getElementById('exp-list').insertAdjacentHTML('beforeend', html);
}

function addEducation() {
  const id = eduCount++;
  const html = `
    <div class="ed-dyn-item" id="edu-${id}">
      <button class="ed-remove" onclick="removeItem('edu-${id}')">✕</button>
      <div class="ed-field"><label>Degree</label>
        <input type="text" id="edu-degree-${id}" placeholder="e.g. B.Tech Computer Science" oninput="renderResume()"/></div>
      <div class="ed-field"><label>Institution</label>
        <input type="text" id="edu-school-${id}" placeholder="e.g. IIT Delhi" oninput="renderResume()"/></div>
      <div class="ed-row2">
        <div class="ed-field"><label>Location</label>
          <input type="text" id="edu-loc-${id}" placeholder="Delhi, India" oninput="renderResume()"/></div>
        <div class="ed-field"><label>Dates</label>
          <input type="text" id="edu-dates-${id}" placeholder="2019 – 2023" oninput="renderResume()"/></div>
      </div>
      <div class="ed-field"><label>Details <span class="ed-hint">(GPA, honors, etc.)</span></label>
        <input type="text" id="edu-details-${id}" placeholder="GPA: 3.8/4.0 · Dean's List" oninput="renderResume()"/></div>
    </div>`;
  document.getElementById('edu-list').insertAdjacentHTML('beforeend', html);
}

function addProject() {
  const id = projCount++;
  const html = `
    <div class="ed-dyn-item" id="proj-${id}">
      <button class="ed-remove" onclick="removeItem('proj-${id}')">✕</button>
      <div class="ed-field"><label>Project Name</label>
        <input type="text" id="proj-name-${id}" placeholder="e.g. Portfolio Website" oninput="renderResume()"/></div>
      <div class="ed-row2">
        <div class="ed-field"><label>Tech Stack</label>
          <input type="text" id="proj-tech-${id}" placeholder="React, Node.js" oninput="renderResume()"/></div>
        <div class="ed-field"><label>Link / Date</label>
          <input type="text" id="proj-link-${id}" placeholder="github.com/..." oninput="renderResume()"/></div>
      </div>
      <div class="ed-field"><label>Description <span class="ed-hint">(one per line)</span></label>
        <textarea id="proj-desc-${id}" rows="2" placeholder="Designed and built a full-stack app..." oninput="renderResume()"></textarea></div>
    </div>`;
  document.getElementById('proj-list').insertAdjacentHTML('beforeend', html);
}

function removeItem(id) {
  const el = document.getElementById(id);
  if (el) { el.remove(); renderResume(); }
}

/* ─── 3. COLLECT FORM DATA ───────────────────────── */
function val(id) {
  const el = document.getElementById(id);
  return el ? el.value.trim() : '';
}

function collectData() {
  // Experiences
  const experiences = [];
  document.querySelectorAll('[id^="exp-title-"]').forEach(el => {
    const i = el.id.replace('exp-title-', '');
    experiences.push({
      title:   val(`exp-title-${i}`),
      company: val(`exp-company-${i}`),
      loc:     val(`exp-loc-${i}`),
      dates:   val(`exp-dates-${i}`),
      bullets: val(`exp-bullets-${i}`).split('\n').map(s => s.trim()).filter(Boolean)
    });
  });

  // Education
  const education = [];
  document.querySelectorAll('[id^="edu-degree-"]').forEach(el => {
    const i = el.id.replace('edu-degree-', '');
    education.push({
      degree:  val(`edu-degree-${i}`),
      school:  val(`edu-school-${i}`),
      loc:     val(`edu-loc-${i}`),
      dates:   val(`edu-dates-${i}`),
      details: val(`edu-details-${i}`)
    });
  });

  // Projects
  const projects = [];
  document.querySelectorAll('[id^="proj-name-"]').forEach(el => {
    const i = el.id.replace('proj-name-', '');
    projects.push({
      name:  val(`proj-name-${i}`),
      tech:  val(`proj-tech-${i}`),
      link:  val(`proj-link-${i}`),
      desc:  val(`proj-desc-${i}`).split('\n').map(s => s.trim()).filter(Boolean)
    });
  });

  const skillsTech  = val('f-skills-tech').split(',').map(s => s.trim()).filter(Boolean);
  const skillsOther = val('f-skills-other').split(',').map(s => s.trim()).filter(Boolean);

  return {
    name: val('f-name'), role: val('f-role'),
    email: val('f-email'), phone: val('f-phone'),
    location: val('f-location'), website: val('f-website'),
    linkedin: val('f-linkedin'), github: val('f-github'),
    summary: val('f-summary'),
    experiences, education, projects,
    skillsTech, skillsOther,
    template: currentTemplate
  };
}

/* ─── 4. RENDER RESUME ───────────────────────────── */
function renderResume() {
  const data = collectData();
  const paper = document.getElementById('resume-paper');
  if (!paper) return;

  if (data.template === 'deedy') {
    paper.className = 'tpl-deedy';
    paper.innerHTML = renderDeedy(data);
  } else {
    paper.className = 'tpl-jake';
    paper.innerHTML = renderJake(data);
  }
}

/* ── Deedy-CV Renderer ────────────────────────────── */
function renderDeedy(d) {
  const contactItems = [
    d.email    && `<div class="deedy-contact-item">✉ ${d.email}</div>`,
    d.phone    && `<div class="deedy-contact-item">✆ ${d.phone}</div>`,
    d.location && `<div class="deedy-contact-item">◎ ${d.location}</div>`,
    d.website  && `<div class="deedy-contact-item">⌁ ${d.website}</div>`,
    d.linkedin && `<div class="deedy-contact-item">in ${d.linkedin}</div>`,
    d.github   && `<div class="deedy-contact-item">⌥ ${d.github}</div>`,
  ].filter(Boolean).join('');

  const techPills  = d.skillsTech.map(s  => `<span class="deedy-skill-pill">${s}</span>`).join('');
  const otherPills = d.skillsOther.map(s => `<span class="deedy-skill-pill">${s}</span>`).join('');

  const sidebar = `
    <div class="deedy-sidebar">
      <div class="deedy-name">${d.name || 'Your Name'}</div>
      <div class="deedy-role">${d.role || 'Your Title'}</div>
      <div class="deedy-sidebar-divider"></div>
      ${contactItems ? `<div class="deedy-sidebar-sec">Contact</div>${contactItems}` : ''}
      ${d.summary ? `<div class="deedy-sidebar-sec">About</div><div class="deedy-summary">${d.summary}</div>` : ''}
      ${techPills  ? `<div class="deedy-sidebar-sec">Technical</div><div class="deedy-skills-cloud">${techPills}</div>` : ''}
      ${otherPills ? `<div class="deedy-sidebar-sec">Tools</div><div class="deedy-skills-cloud">${otherPills}</div>` : ''}
    </div>`;

  const expHTML = d.experiences.filter(e => e.title || e.company).map(e => `
    <div class="deedy-entry">
      <div class="deedy-entry-header">
        <span class="deedy-entry-title">${e.title}</span>
        <span class="deedy-entry-dates">${e.dates}</span>
      </div>
      <div class="deedy-entry-sub">${[e.company, e.loc].filter(Boolean).join(' · ')}</div>
      ${e.bullets.length ? `<ul class="deedy-bullets">${e.bullets.map(b => `<li>${b}</li>`).join('')}</ul>` : ''}
    </div>`).join('');

  const eduHTML = d.education.filter(e => e.degree || e.school).map(e => `
    <div class="deedy-entry">
      <div class="deedy-entry-header">
        <span class="deedy-entry-title">${e.degree}</span>
        <span class="deedy-entry-dates">${e.dates}</span>
      </div>
      <div class="deedy-entry-sub">${[e.school, e.loc].filter(Boolean).join(' · ')}</div>
      ${e.details ? `<div style="font-size:0.78rem;color:#888;margin-top:2px">${e.details}</div>` : ''}
    </div>`).join('');

  const projHTML = d.projects.filter(p => p.name).map(p => `
    <div class="deedy-entry">
      <div class="deedy-entry-header">
        <span class="deedy-entry-title">${p.name}${p.tech ? ` <span style="font-weight:400;color:#888;font-size:0.78rem">· ${p.tech}</span>` : ''}</span>
        <span class="deedy-entry-dates">${p.link}</span>
      </div>
      ${p.desc.length ? `<ul class="deedy-bullets">${p.desc.map(b => `<li>${b}</li>`).join('')}</ul>` : ''}
    </div>`).join('');

  const main = `
    <div class="deedy-main">
      ${d.experiences.some(e => e.title || e.company) ? `
        <div class="deedy-section">
          <div class="deedy-sec-head">Experience</div>
          <div class="deedy-sec-rule"></div>
          ${expHTML}
        </div>` : ''}
      ${d.education.some(e => e.degree || e.school) ? `
        <div class="deedy-section">
          <div class="deedy-sec-head">Education</div>
          <div class="deedy-sec-rule"></div>
          ${eduHTML}
        </div>` : ''}
      ${d.projects.some(p => p.name) ? `
        <div class="deedy-section">
          <div class="deedy-sec-head">Projects</div>
          <div class="deedy-sec-rule"></div>
          ${projHTML}
        </div>` : ''}
    </div>`;

  return sidebar + main;
}

/* ── Jake's Resume Renderer ─────────────────────────── */
function renderJake(d) {
  const contacts = [
    d.phone, d.email, d.location, d.linkedin, d.github, d.website
  ].filter(Boolean);
  const contactHTML = contacts.map((c, i) =>
    `<span>${c}</span>${i < contacts.length - 1 ? '<span class="jake-contact-sep">|</span>' : ''}`
  ).join('');

  const expHTML = d.experiences.filter(e => e.title || e.company).map(e => `
    <div class="jake-entry">
      <div class="jake-entry-row">
        <span class="jake-entry-title">${e.company}</span>
        <span class="jake-entry-dates">${e.dates}</span>
      </div>
      <div class="jake-entry-sub-row">
        <span class="jake-entry-sub">${e.title}</span>
        <span class="jake-entry-loc">${e.loc}</span>
      </div>
      ${e.bullets.length ? `<ul class="jake-bullets">${e.bullets.map(b => `<li>${b}</li>`).join('')}</ul>` : ''}
    </div>`).join('');

  const eduHTML = d.education.filter(e => e.degree || e.school).map(e => `
    <div class="jake-entry">
      <div class="jake-entry-row">
        <span class="jake-entry-title">${e.school}</span>
        <span class="jake-entry-dates">${e.dates}</span>
      </div>
      <div class="jake-entry-sub-row">
        <span class="jake-entry-sub">${e.degree}</span>
        <span class="jake-entry-loc">${e.loc}</span>
      </div>
      ${e.details ? `<div style="font-size:0.79rem;color:#555;margin-top:2px;padding-left:0">${e.details}</div>` : ''}
    </div>`).join('');

  const projHTML = d.projects.filter(p => p.name).map(p => `
    <div class="jake-entry">
      <div class="jake-entry-row">
        <span class="jake-entry-title">${p.name}${p.tech ? ` <span style="font-weight:400;font-size:0.8rem;color:#555"> | ${p.tech}</span>` : ''}</span>
        <span class="jake-entry-dates">${p.link}</span>
      </div>
      ${p.desc.length ? `<ul class="jake-bullets">${p.desc.map(b => `<li>${b}</li>`).join('')}</ul>` : ''}
    </div>`).join('');

  const skillRows = [
    d.skillsTech.length  && `<tr><td>Technical:</td><td>${d.skillsTech.join(', ')}</td></tr>`,
    d.skillsOther.length && `<tr><td>Tools:</td><td>${d.skillsOther.join(', ')}</td></tr>`,
  ].filter(Boolean).join('');

  return `
    <div class="jake-header">
      <div class="jake-name">${d.name || 'Your Name'}</div>
      ${contactHTML ? `<div class="jake-contact">${contactHTML}</div>` : ''}
    </div>

    ${d.summary ? `
    <div class="jake-section">
      <div class="jake-sec-head-row"><div class="jake-sec-title">Summary</div><div class="jake-sec-rule"></div></div>
      <p class="jake-summary">${d.summary}</p>
    </div>` : ''}

    ${d.education.some(e => e.degree || e.school) ? `
    <div class="jake-section">
      <div class="jake-sec-head-row"><div class="jake-sec-title">Education</div><div class="jake-sec-rule"></div></div>
      ${eduHTML}
    </div>` : ''}

    ${d.experiences.some(e => e.title || e.company) ? `
    <div class="jake-section">
      <div class="jake-sec-head-row"><div class="jake-sec-title">Experience</div><div class="jake-sec-rule"></div></div>
      ${expHTML}
    </div>` : ''}

    ${d.projects.some(p => p.name) ? `
    <div class="jake-section">
      <div class="jake-sec-head-row"><div class="jake-sec-title">Projects</div><div class="jake-sec-rule"></div></div>
      ${projHTML}
    </div>` : ''}

    ${skillRows ? `
    <div class="jake-section">
      <div class="jake-sec-head-row"><div class="jake-sec-title">Technical Skills</div><div class="jake-sec-rule"></div></div>
      <table class="jake-skills-table"><tbody>${skillRows}</tbody></table>
    </div>` : ''}
  `;
}

/* ─── 5. SAVE TO BACKEND ─────────────────────────── */
// CHANGED: removed localStorage, added credentials: 'include' for session cookie
async function saveResume() {
  const data = collectData();

  try {
    const res = await fetch(`${API_BASE}/save-resume`, {
      method: 'POST',
      credentials: 'include',                    // ← KEY: sends session cookie to server
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: JSON.stringify(data)            // ← no user_id here, server reads from session
      })
    });

    const json = await res.json();

    if (json.message === 'Resume saved successfully ✅') {
      showToast('✓ Resume saved!');
    } else {
      showToast('⚠ Save failed — check console');
      console.error(json);
    }
  } catch (err) {
    showToast("⚠ Can't reach server");
    console.warn('Save error:', err);
  }
}

/* ─── 6. LOAD SAVED RESUME FROM DB ──────────────── */
// CHANGED: removed localStorage, uses /get-resume with session cookie
async function loadSavedResume() {
  try {
    const res = await fetch(`${API_BASE}/get-resume`, {
      credentials: 'include'                     // ← KEY: sends session cookie to server
    });
    const json = await res.json();

    if (!json.found) return;                     // no saved resume yet, that's fine

    const data = JSON.parse(json.content);

    // Restore all basic fields
    const fields = [
      ['f-name',         data.name],
      ['f-role',         data.role],
      ['f-email',        data.email],
      ['f-phone',        data.phone],
      ['f-location',     data.location],
      ['f-website',      data.website],
      ['f-linkedin',     data.linkedin],
      ['f-github',       data.github],
      ['f-summary',      data.summary],
      ['f-skills-tech',  (data.skillsTech  || []).join(', ')],
      ['f-skills-other', (data.skillsOther || []).join(', ')]
    ];
    fields.forEach(([id, value]) => {
      const el = document.getElementById(id);
      if (el && value) el.value = value;
    });

    // Restore experiences (clear the default blank one first)
    if (data.experiences && data.experiences.length > 0) {
      document.getElementById('exp-list').innerHTML = '';
      expCount = 0;
      data.experiences.forEach(exp => {
        addExperience();
        const i = expCount - 1;
        document.getElementById(`exp-title-${i}`).value   = exp.title   || '';
        document.getElementById(`exp-company-${i}`).value = exp.company || '';
        document.getElementById(`exp-loc-${i}`).value     = exp.loc     || '';
        document.getElementById(`exp-dates-${i}`).value   = exp.dates   || '';
        document.getElementById(`exp-bullets-${i}`).value = (exp.bullets || []).join('\n');
      });
    }

    // Restore education
    if (data.education && data.education.length > 0) {
      document.getElementById('edu-list').innerHTML = '';
      eduCount = 0;
      data.education.forEach(edu => {
        addEducation();
        const i = eduCount - 1;
        document.getElementById(`edu-degree-${i}`).value  = edu.degree  || '';
        document.getElementById(`edu-school-${i}`).value  = edu.school  || '';
        document.getElementById(`edu-loc-${i}`).value     = edu.loc     || '';
        document.getElementById(`edu-dates-${i}`).value   = edu.dates   || '';
        document.getElementById(`edu-details-${i}`).value = edu.details || '';
      });
    }

    // Restore projects
    if (data.projects && data.projects.length > 0) {
      document.getElementById('proj-list').innerHTML = '';
      projCount = 0;
      data.projects.forEach(proj => {
        addProject();
        const i = projCount - 1;
        document.getElementById(`proj-name-${i}`).value = proj.name || '';
        document.getElementById(`proj-tech-${i}`).value = proj.tech || '';
        document.getElementById(`proj-link-${i}`).value = proj.link || '';
        document.getElementById(`proj-desc-${i}`).value = (proj.desc || []).join('\n');
      });
    }

    renderResume();
    showToast('✓ Resume loaded from saved data');

  } catch (err) {
    console.warn('Could not load saved resume:', err);
  }
}

/* ─── 7. DOWNLOAD PDF ────────────────────────────── */
function downloadPDF() {
  const el   = document.getElementById('resume-paper');
  const name = val('f-name') || 'resume';
  if (!el) return;

  const opt = {
    margin:      0,
    filename:    `${name.replace(/\s+/g,'_')}_resume.pdf`,
    image:       { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2.5, useCORS: true, backgroundColor: '#ffffff' },
    jsPDF:       { unit: 'mm', format: 'a4', orientation: 'portrait' }
  };

  showToast('⬇ Generating PDF…');
  html2pdf().set(opt).from(el).save().then(() => {
    showToast('✓ PDF downloaded!');
  });
}

/* ─── 8. TOAST ───────────────────────────────────── */
function showToast(msg) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.style.display = 'block';
  clearTimeout(t._timeout);
  t._timeout = setTimeout(() => { t.style.display = 'none'; }, 3000);
}

/* ─── 9. EXISTING selectTemplate() COMPAT ────────── */
function selectTemplate(t) {
  const map = { template1: 'deedy', template2: 'jake', template3: 'deedy' };
  openEditor(map[t] || 'deedy');
}