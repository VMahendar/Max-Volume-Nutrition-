(() => {
  const selector = document.getElementById('gtFlavor');
  const photo = document.querySelector('.gt-product-image-wrap img');
  const note = document.querySelector('.gt-image-note');
  const order = document.getElementById('gtOrder');
  const thumbs = [...document.querySelectorAll('.gt-gallery-thumb')];
  const variants = {
    pineapple: {
      label: '400 g · Pineapple Voltage',
      image: '/assets/globtech-f1-2-official.webp',
      alt: 'Globe-Tech Force 1 Pre-Workout · Pineapple Voltage · 400 g',
    },
    berry: {
      label: '400 g · Red Fusion Berry',
      image: '/assets/globtech-force-1-red-official.webp',
      alt: 'Globe-Tech Force 1 Pre-Workout · Red Fusion Berry · 400 g',
    },
  };
  const update = () => {
    const variant = variants[selector?.value] || variants.pineapple;
    if (photo) {
      photo.src = variant.image;
      photo.alt = variant.alt;
    }
    thumbs.forEach((thumb) => {
      const active = thumb.dataset.flavour === (selector?.value || 'pineapple');
      thumb.classList.toggle('is-active', active);
      thumb.setAttribute('aria-pressed', String(active));
    });
    if (note) note.textContent = `${variant.label} · Official pack image. Check the current label for full product information.`;
    if (order) {
      const message = `Hello Max Volume Nutrition, please confirm availability for Globe-Tech Force 1 Pre-Workout, ${variant.label}. Please confirm the current price and delivery.`;
      order.href = `https://wa.me/917708830513?text=${encodeURIComponent(message)}`;
    }
  };
  selector?.addEventListener('change', update);
  thumbs.forEach((thumb) => thumb.addEventListener('click', () => {
    if (selector && variants[thumb.dataset.flavour]) {
      selector.value = thumb.dataset.flavour;
      update();
    }
  }));
  update();
})();
