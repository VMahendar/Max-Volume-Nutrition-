(() => {
  const dialog = document.getElementById('mvnFinderDialog');
  if (!dialog || typeof dialog.showModal !== 'function') return;
  const heading = document.getElementById('mvnFinderHeading');
  const progress = document.getElementById('mvnFinderProgress');
  const content = document.getElementById('mvnFinderContent');
  const back = document.getElementById('mvnFinderBack');
  const money = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2, minimumFractionDigits: 0 });
  const goals = {
    protein: { title: 'Meet my protein goal', category: 'whey', match: ['protein', 'whey'] },
    'mass gainer': { title: 'Gain weight', category: 'mass', match: ['mass gainer', 'mass'] },
    creatine: { title: 'Train for strength', category: 'creatine', match: ['creatine'] },
    'pre-workout': { title: 'Browse pre-workout', category: 'pre', match: ['pre-workout', 'pre'] }
  };
  const questions = [
    { title: 'What’s your training goal?', choices: Object.entries(goals).map(([key, goal]) => [key, goal.title]) },
    { title: 'What matters most for this order?', choices: [['1500', 'Up to ₹1,500 per pack'], ['3000', 'Up to ₹3,000 per pack'], ['4500', 'Up to ₹4,500 per pack'], ['size', 'A smaller pack'], ['any', 'No preference']] },
    { title: 'Do you avoid stimulant pre-workouts?', choices: [['avoid', 'Yes, skip stimulant pre-workouts'], ['any', 'No preference']] },
    { title: 'How often do you train?', choices: [['occasional', '1–2 days a week'], ['regular', '3 or more days a week'], ['any', 'Skip this question']] },
    { title: 'Have you tried a brand you want to stick with?', choices: [['unicorn', 'Unicorn Pro Series'], ['globe-tech', 'Globe-Tech Nutrition'], ['any', 'I’m open to either brand']] }
  ];
  const officialImages = {
    'mass-5kg': '/assets/unicorn-pro-series-nitro-mass-5kg-double-rich-chocolate-cutout.webp',
    'whey-coffee': '/assets/mvn-hero-whey-cutout-card.webp?v=20261124-intact-cap'
  };
  const answers = [];
  let request = 0;
  let opener;

  function element(tag, text, className) {
    const item = document.createElement(tag);
    if (text) item.textContent = text;
    if (className) item.className = className;
    return item;
  }

  function link(text, href, className) {
    const item = element('a', text, className);
    item.href = href;
    return item;
  }

  function renderQuestion() {
    const question = questions[answers.length];
    progress.textContent = `Question ${answers.length + 1} of ${questions.length}`;
    heading.textContent = question.title;
    back.hidden = answers.length === 0;
    const choices = element('div', '', 'mvn-finder-choices');
    for (const [key, label] of question.choices) {
      const button = element('button', label);
      button.type = 'button';
      button.addEventListener('click', () => {
        answers.push(key);
        if (answers.length === questions.length) showResult();
        else renderQuestion();
      });
      choices.append(button);
    }
    content.replaceChildren(choices);
    heading.focus();
  }

  function packWeight(label) {
    const weight = label.match(/(\d+(?:\.\d+)?)\s*(kg|lbs?|g)\b/i);
    if (!weight) return null;
    return Number(weight[1]) * ({ kg: 1000, lb: 453.592, lbs: 453.592, g: 1 })[weight[2].toLowerCase()];
  }

  function photoFor(variant) {
    if (!variant.image) return '';
    const url = new URL(variant.image, location.origin);
    if (url.origin !== location.origin || !/^\/(assets|uploads)\//.test(url.pathname)) return '';
    return officialImages[variant.id] || url.href;
  }

  function selectPack(products) {
    const [goal, priority, stimulant, frequency, brand] = answers;
    if (goal === 'pre-workout' && stimulant === 'avoid') return null;
    const budgetPaise = Number(priority) * 100;
    const candidates = products
      .filter(product => goals[goal].match.includes(product.category.toLowerCase()) &&
        (brand === 'any' || product.brand.toLowerCase().startsWith(brand)))
      .flatMap(product => product.variants
        .filter(variant => variant.stock > 0 && Number.isSafeInteger(variant.pricePaise) && variant.pricePaise > 0 &&
          (!Number.isFinite(budgetPaise) || variant.pricePaise <= budgetPaise))
        .map(variant => ({ product, variant, photo: photoFor(variant), weight: packWeight(variant.label) })));
    const preferSmaller = priority === 'size' || (priority === 'any' && frequency === 'occasional');
    candidates.sort((a, b) => {
      const weightDifference = a.weight !== null && b.weight !== null ? a.weight - b.weight : 0;
      if (preferSmaller && weightDifference) return weightDifference;
      return a.variant.pricePaise - b.variant.pricePaise || Number(Boolean(b.photo)) - Number(Boolean(a.photo));
    });
    return candidates[0];
  }

  async function showResult() {
    const pending = ++request;
    const goal = goals[answers[0]];
    progress.textContent = 'Your selection';
    heading.textContent = 'Checking current stock…';
    back.hidden = false;
    content.replaceChildren();
    heading.focus();
    try {
      const response = await fetch('/api/retail/catalog', { cache: 'no-store', signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw new Error('Catalogue unavailable');
      const catalogue = await response.json();
      if (catalogue.tier !== 'retail' || !Array.isArray(catalogue.products)) throw new Error('Catalogue unavailable');
      if (!dialog.open || pending !== request) return;
      const match = selectPack(catalogue.products);
      if (!match) {
        heading.textContent = 'No in-stock match';
        const avoidsStimulants = answers[0] === 'pre-workout' && answers[2] === 'avoid';
        content.append(element('p', avoidsStimulants
          ? 'We don’t have a verified stimulant-free pre-workout in the finder. Ask our team to confirm ingredients.'
          : 'Go back to adjust your choices or browse this category.'));
      } else {
        const { product, variant, photo } = match;
        heading.textContent = product.name;
        const result = element('div', '', 'mvn-finder-result');
        if (photo) {
          const img = element('img');
          img.alt = `${product.name} · ${variant.label}`;
          img.addEventListener('error', () => img.remove(), { once: true });
          img.src = photo;
          result.append(img);
        }
        const details = element('div');
        details.append(element('p', product.brand), element('p', variant.label));
        const price = element('div', '', 'mvn-finder-price');
        price.append(element('strong', money.format(variant.pricePaise / 100)));
        if (Number.isSafeInteger(variant.mrpPaise) && variant.mrpPaise > variant.pricePaise) {
          const discount = Math.floor((variant.mrpPaise - variant.pricePaise) * 100 / variant.mrpPaise);
          price.append(element('del', 'MRP ' + money.format(variant.mrpPaise / 100)));
          if (discount > 0) price.append(element('span', discount + '% off'));
        }
        details.append(price, element('p', 'In stock · Order confirmed on WhatsApp'));
        const message = `Hi Max Volume Nutrition, the Supplement Finder matched me with ${product.name} (${variant.label}). Can you confirm this pack at ${money.format(variant.pricePaise / 100)}?`;
        const whatsApp = link('Confirm on WhatsApp ↗', 'https://wa.me/917708830513?text=' + encodeURIComponent(message), 'mvn-goal-cta');
        whatsApp.target = '_blank';
        whatsApp.rel = 'noopener';
        details.append(whatsApp, link('Refill reminder preferences', '/account.html#marketingTitle', 'mvn-finder-category'));
        result.append(details);
        content.append(result);
      }
    } catch {
      if (!dialog.open || pending !== request) return;
      heading.textContent = 'Current stock is unavailable';
      content.append(element('p', 'Browse your category or go back and try again.'));
    }
    content.append(link('Browse this category ↗', '/shop.html?cat=' + goal.category, 'mvn-finder-category'));
    heading.focus();
  }

  function start(source, goal) {
    opener = source;
    answers.splice(0, answers.length, ...(goal ? [goal] : []));
    dialog.showModal();
    renderQuestion();
  }

  document.querySelectorAll('[data-mvn-finder-start]').forEach(button => {
    button.hidden = false;
    button.addEventListener('click', () => start(button));
  });
  document.querySelectorAll('[data-mvn-goal]').forEach(tile => {
    tile.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      start(tile, tile.dataset.mvnGoal);
    });
  });
  document.addEventListener('click', event => {
    const heroLink = event.target.closest('[data-mvn-finder-hero]');
    if (!heroLink || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    start(heroLink);
  });
  back.addEventListener('click', () => {
    ++request;
    answers.pop();
    renderQuestion();
  });
  dialog.addEventListener('close', () => {
    ++request;
    opener?.focus();
  });
})();
