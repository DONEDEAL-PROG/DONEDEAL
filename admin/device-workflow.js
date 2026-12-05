(() => {
  const node = (tag, text, className) => {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    return element;
  };

  function steps({ container, panels, labels, save, validate, review }) {
    let current = 0;
    container.classList.add('dd-device-workflow');
    const progress = node('ol', '', 'dd-workflow-progress');
    progress.setAttribute('aria-label', 'Workflow steps');
    labels.forEach(label => progress.append(node('li', label)));
    const controls = node('div', '', 'dd-workflow-actions');
    const back = node('button', 'Back', 'secondary');
    const next = node('button', 'Continue');
    back.type = next.type = 'button';
    controls.append(back, next, save);
    container.prepend(progress);
    container.append(controls);

    function show(index, focus = true) {
      current = index;
      panels.forEach((panel, position) => { panel.hidden = position !== index; });
      Array.from(progress.children).forEach((step, position) => {
        if (position === index) step.setAttribute('aria-current', 'step');
        else step.removeAttribute('aria-current');
      });
      back.hidden = index === 0;
      next.hidden = index === panels.length - 1;
      save.hidden = !next.hidden;
      if (next.hidden) review?.();
      if (focus) panels[index].querySelector('h3')?.focus();
    }

    back.onclick = () => show(current - 1);
    next.onclick = () => { if (validate?.(current) !== false) show(current + 1); };
    show(0, false);
    return {
      reset: (focus = true) => show(0, focus),
      busy(value) {
        back.disabled = next.disabled = save.disabled = value;
        container.toggleAttribute('aria-busy', value);
      }
    };
  }

  function panel(title, description) {
    const section = node('section', '', 'dd-workflow-step');
    const heading = node('h3', title);
    heading.tabIndex = -1;
    section.append(heading);
    if (description) section.append(node('p', description, 'dd-workflow-help'));
    return section;
  }

  function facts(parent, entries) {
    const list = node('dl', '', 'dd-workflow-facts');
    for (const [name, value] of entries) {
      const row = node('div');
      row.append(node('dt', name), node('dd', value));
      list.append(row);
    }
    parent.replaceChildren(list);
  }

  window.ddAdminDevice = { steps, panel, facts };
})();
