
const heroesGrid = document.getElementById("heroesGrid");
const heroSearch = document.getElementById("heroSearch");
const noResults = document.getElementById("noResults");

const heroModal = document.getElementById("heroModal");
const modalBody = document.getElementById("modalBody");
const modalClose = document.getElementById("modalClose");
const modalOverlay = document.getElementById("modalOverlay");

let heroes = [];

// Безопасное отображение текста из JSON
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

// Форматирование дат
function formatDate(date) {
    if (!date) return "Не указана";

    const parsed = new Date(date + "T00:00:00");

    if (Number.isNaN(parsed.getTime())) {
        return "Не указана";
    }

    return parsed.toLocaleDateString("ru-RU", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
    });
}

// Создание карточки
function createHeroCard(hero, index) {

    const card = document.createElement("article");

    card.className = "hero-card";
    card.style.animationDelay = `${index * 0.08}s`;

    card.innerHTML = `
        <img
            src="${escapeHTML(hero.photo)}"
            alt="${escapeHTML(hero.name)}"
            loading="lazy"
        >

        <div class="hero-card-info">

            <div class="hero-card-name">
                ${escapeHTML(hero.name)}
            </div>

            <div class="hero-card-dates">
                ${formatDate(hero.birth)}
                —
                ${formatDate(hero.death)}
            </div>

            <div class="hero-card-arrow">→</div>

        </div>
    `;

    card.addEventListener("click", () => {
        openHero(hero.id);
    });

    return card;
}

// Отображение карточек
function renderHeroes(list) {

    heroesGrid.innerHTML = "";

    list.forEach((hero, index) => {
        heroesGrid.appendChild(
            createHeroCard(hero, index)
        );
    });

    noResults.style.display =
        list.length === 0 ? "block" : "none";
}

// Загрузка информации
async function loadHeroes() {

    try {

        const response = await fetch("data/heroes.json");

        if (!response.ok) {
            throw new Error("Не удалось загрузить heroes.json");
        }

        heroes = await response.json();

        if (!Array.isArray(heroes)) {
            throw new Error("Неверный формат JSON");
        }

        renderHeroes(heroes);

    } catch (error) {

        console.error("Ошибка:", error);

        heroesGrid.innerHTML = "";
        noResults.textContent =
            "Не удалось загрузить список. Проверьте файл heroes.json.";
        noResults.style.display = "block";

    }
}

// Поиск по ФИО
heroSearch.addEventListener("input", () => {

    const query = heroSearch.value
        .trim()
        .toLocaleLowerCase("ru");

    const filteredHeroes = heroes.filter(hero =>
        hero.name.toLocaleLowerCase("ru").includes(query)
    );

    renderHeroes(filteredHeroes);

});

// Открытие подробной информации
function openHero(id) {

    const hero = heroes.find(item => item.id === id);

    if (!hero) return;

    modalBody.innerHTML = `

        <div class="modal-person">

            <img
                src="${escapeHTML(hero.photo)}"
                alt="${escapeHTML(hero.name)}"
            >

            <div class="modal-info">

                <h2>${escapeHTML(hero.name)}</h2>

                <div class="modal-dates">
                    ${formatDate(hero.birth)}
                    —
                    ${formatDate(hero.death)}
                </div>

                <h3>Биография</h3>

                <p>${escapeHTML(hero.biography)}</p>

                <div class="modal-extra">

                    <h3>Дополнительная информация</h3>

                    <p>${escapeHTML(hero.details)}</p>

                </div>

            </div>

        </div>

    `;

    heroModal.classList.add("active");
    document.body.style.overflow = "hidden";

}

// Закрытие окна
function closeHero() {

    heroModal.classList.remove("active");
    document.body.style.overflow = "";

}

modalClose.addEventListener("click", closeHero);

modalOverlay.addEventListener("click", closeHero);

// Закрытие клавишей Escape
document.addEventListener("keydown", event => {

    if (event.key === "Escape") {
        closeHero();
    }

});

// Запуск
loadHeroes();

// =================================
// КНОПКА НАВЕРХ
// =================================

const scrollTop = document.getElementById("scrollTop");

window.addEventListener("scroll", () => {
    if (window.scrollY > 400) {
        scrollTop.classList.add("visible");
    } else {
        scrollTop.classList.remove("visible");
    }
});

scrollTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
});


// =================================
// ВИДЖЕТ ПОМОЩИ
// =================================

const helpButton = document.getElementById("helpButton");
const helpCard = document.getElementById("helpCard");

helpButton.addEventListener("click", (event) => {
    event.stopPropagation();
    const isOpen = helpCard.classList.toggle("open");
    helpButton.setAttribute("aria-expanded", String(isOpen));
});

// Закрытие при клике вне карточки
document.addEventListener("click", (event) => {
    if (
        helpCard.classList.contains("open") &&
        !helpCard.contains(event.target) &&
        event.target !== helpButton
    ) {
        helpCard.classList.remove("open");
        helpButton.setAttribute("aria-expanded", "false");
    }
});

// Закрытие по Escape
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        helpCard.classList.remove("open");
        helpButton.setAttribute("aria-expanded", "false");
    }
});
