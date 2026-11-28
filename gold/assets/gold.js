'use strict';
const GOLD_CONFIG = Object.freeze({ priceMode: 'MANUAL', emailEnabled: false });
const Gold = (() => {
  const toGrams = (value, unit) => unit === 'don' ? value * 3.75 : value;
  function calculate({price, priceUnit, weight, weightUnit, quantity}) {
    const grams = toGrams(Number(weight), weightUnit);
    const rate = Number(price) / (priceUnit === 'don' ? 3.75 : 1);
    const count = Number(quantity);
    if (!Number.isFinite(grams) || grams < 0.001 || grams > 37500 || !Number.isFinite(rate) || rate <= 0 || !Number.isInteger(count) || count < 1 || count > 999) throw new Error('기준가와 무게(0.001~37,500g), 수량(1~999개)을 확인해 주세요.');
    const raw = rate * grams * count;
    const total = Math.round(raw);
    if (!Number.isSafeInteger(total) || total <= 0) throw new Error('계산할 수 없는 금액입니다. 입력값을 확인해 주세요.');
    return total;
  }
  const allowed = new Set(['page_view','result_view','related_click','portfolio_cta_view','portfolio_cta_click']);
  function emit(name, component) {
    if (!allowed.has(name) || !/^[a-z0-9_-]+$/.test(component)) return;
    document.dispatchEvent(new CustomEvent('gold:analytics', {detail: {event: name, component_id: component}}));
  }
  function once(name, component) {
    const key = 'gold:' + name + ':' + component;
    try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, '1'); } catch (_) { return; }
    emit(name, component);
  }
  return {toGrams, calculate, emit, once};
})();
document.addEventListener('DOMContentLoaded', () => {
  Gold.emit('page_view', document.body.dataset.page);
  document.querySelectorAll('[data-related]').forEach(link => link.addEventListener('click', () => Gold.emit('related_click', link.dataset.related)));
  const form = document.querySelector('[data-calculator]');
  if (form) {
    const weight = form.elements.weight, unit = form.elements.weightUnit;
    let previousUnit = unit.value;
    unit.addEventListener('change', () => {
      const value = Number(weight.value);
      if (weight.value !== '' && Number.isFinite(value)) weight.value = String(Number((Gold.toGrams(value, previousUnit) / (unit.value === 'don' ? 3.75 : 1)).toPrecision(14)));
      previousUnit = unit.value;
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      const result = document.querySelector('[data-result]');
      try {
        const total = Gold.calculate({price: form.elements.price.value, priceUnit: form.elements.priceUnit.value, weight: weight.value, weightUnit: unit.value, quantity: form.elements.quantity.value});
        result.textContent = '예상 금의 가치: 약 ' + total.toLocaleString('ko-KR') + '원';
        result.className = 'result'; Gold.emit('result_view', 'calculator');
      } catch (error) { result.className = 'error'; result.textContent = error.message; }
    });
    form.addEventListener('input', () => { document.querySelector('[data-result]').textContent = ''; });
  }
  const cta = document.querySelector('[data-interest]');
  if (cta) {
    let timer;
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      clearTimeout(timer);
      if (entry.isIntersecting && entry.intersectionRatio >= .5 && !document.hidden) timer = setTimeout(() => Gold.once('portfolio_cta_view', 'interest'), 1000);
    }), {threshold: [.5]});
    observer.observe(cta);
    document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(timer); });
    cta.addEventListener('click', () => { Gold.once('portfolio_cta_click', 'interest'); cta.textContent = '관심을 표시했어요'; });
  }
});
