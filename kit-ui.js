/* The menu every keeper window shares: character · bag · dressing · friends · skills. No save data lives here. */
'use strict';
window.DreamKit = (() => {
    const bag = ['bag', 'gearWorkshop', 'regionWorkshop', 'cook'], pets = ['pets', 'petChoice', 'petHatch'];
    const entries = [['characterDetail','캐릭터','M8 7a4 4 0 1 0 8 0 4 4 0 0 0-8 0M4 22v-4c0-5 16-5 16 0v4'],['bag','가방','M5 8h14l2 14H3L5 8m3 0V5a4 4 0 0 1 8 0v3M8 14h8'],['wardrobe','꾸미기','m8 3-6 5 4 4 2-2v12h8V10l2 2 4-4-6-5c0 4-8 4-8 0'],['pets','펫','M7 12c-6 2-5 9 0 9h10c5 0 6-7 0-9-3-2-7-2-10 0M5 5v3M10 2v4M15 2v4M20 5v3'],['growth','기술','m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7']];
    function mount(kind, navigate, points = 0, egg = false) {
        window.DREAM_WINDOWS.mount(kind);
        const card = document.getElementById('modal').querySelector('.modal-card'), active = bag.includes(kind) ? 'bag' : pets.includes(kind) ? 'pets' : kind;
        card.querySelector('.kit-nav')?.remove();
        if (!entries.some(([id]) => id === active)) return;
        document.getElementById('modalContent').insertAdjacentHTML('beforebegin', `<nav class="kit-nav" aria-label="꿈 지킴이 메뉴">${entries.map(([id, label, path]) => `<button data-kit-page="${id}" ${id === active ? 'aria-current="page"' : ''}><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>${label}${id === 'growth' && points ? `<b aria-label="배울 포인트 ${points}">${points}</b>` : id === 'pets' && egg ? '<b aria-label="깨어날 알">1</b>' : ''}</span></button>`).join('')}</nav>`);
        card.querySelectorAll('[data-kit-page]').forEach(button => button.onclick = () => navigate(button.dataset.kitPage));
    }
    return { mount };
})();
