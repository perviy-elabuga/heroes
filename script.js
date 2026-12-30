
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
    if (/^\d{4}$/.test(String(date))) return String(date);

    const parsed = new Date(date + "T00:00:00");
    if (Number.isNaN(parsed.getTime())) return "Не указана";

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

            <div class="hero-card-actions">
                <div class="hero-card-arrow" aria-hidden="true">→</div>
                <button type="button" class="hero-share-button" aria-label="Поделиться страницей: ${escapeHTML(hero.name)}" data-share-hero="${hero.id}">
                    <span aria-hidden="true">↗</span> Поделиться
                </button>
            </div>

        </div>
    `;

    card.addEventListener("click", event => {
        if (event.target.closest(".hero-share-button")) return;
        openHero(hero.id);
    });

    card.querySelector(".hero-share-button").addEventListener("click", event => {
        event.stopPropagation();
        shareHero(hero);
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

        // Открываем героя, если страница была открыта по персональной ссылке.
        const sharedHeroId = Number(new URLSearchParams(window.location.search).get("hero"));
        if (sharedHeroId) openHero(sharedHeroId, false);

    } catch (error) {

        console.error("Ошибка:", error);

        heroesGrid.innerHTML = "";
        noResults.textContent =
            "Не удалось загрузить список. Проверьте файл heroes.json.";
        noResults.style.display = "block";

    }
}

// Расширенный поиск по ФИО, упоминаниям мест и датам.
const localitySearch = document.getElementById("localitySearch");
const birthFrom = document.getElementById("birthFrom");
const birthTo = document.getElementById("birthTo");
const deathFrom = document.getElementById("deathFrom");
const deathTo = document.getElementById("deathTo");
const resetFilters = document.getElementById("resetFilters");
const advancedSearchToggle = document.getElementById("advancedSearchToggle");
const searchFilters = document.getElementById("searchFilters");

advancedSearchToggle.addEventListener("click", () => {
    const isOpen = searchFilters.classList.toggle("open");
    advancedSearchToggle.setAttribute("aria-expanded", String(isOpen));
    searchFilters.setAttribute("aria-hidden", String(!isOpen));
});


function normalizeSearch(value) {
    return String(value ?? "").trim().toLocaleLowerCase("ru");
}

function parseStoredDate(value) {
    if (!value) return null;
    const raw = String(value).trim();
    if (/^\d{4}$/.test(raw)) return { year: Number(raw), month: null, day: null };
    const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return null;
    return { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
}

function dateMatchesRange(storedValue, fromValue, toValue) {
    if (!fromValue && !toValue) return true;
    const stored = parseStoredDate(storedValue);
    if (!stored) return false;

    const storedStart = stored.year * 10000 + (stored.month ?? 1) * 100 + (stored.day ?? 1);
    const storedEnd = stored.year * 10000 + (stored.month ?? 12) * 100 + (stored.day ?? 31);
    const from = fromValue ? Number(fromValue.replaceAll("-", "")) : -Infinity;
    const to = toValue ? Number(toValue.replaceAll("-", "")) : Infinity;
    return storedEnd >= from && storedStart <= to;
}

function applyFilters() {
    const nameQuery = normalizeSearch(heroSearch.value);
    const placeQuery = normalizeSearch(localitySearch.value);

    const filteredHeroes = heroes.filter(hero => {
        const nameMatches = normalizeSearch(hero.name).includes(nameQuery);
        const placeText = [hero.city, hero.biography, hero.details, hero.position].filter(Boolean).join(" ");
        const placeMatches = !placeQuery || normalizeSearch(placeText).includes(placeQuery);

        return nameMatches &&
            placeMatches &&
            dateMatchesRange(hero.birth, birthFrom.value, birthTo.value) &&
            dateMatchesRange(hero.death, deathFrom.value, deathTo.value);
    });

    renderHeroes(filteredHeroes);
}

[heroSearch, localitySearch, birthFrom, birthTo, deathFrom, deathTo].forEach(input => {
    input.addEventListener("input", applyFilters);
    input.addEventListener("change", applyFilters);
});

resetFilters.addEventListener("click", () => {
    [heroSearch, localitySearch, birthFrom, birthTo, deathFrom, deathTo].forEach(input => {
        input.value = "";
    });
    applyFilters();
});

// Открытие подробной информации
function getHeroShareUrl(hero) {
    const url = new URL(window.location.href);
    url.search = "";
    url.searchParams.set("hero", String(hero.id));
    url.hash = "";
    return url.toString();
}

async function shareHero(hero) {
    const shareData = {
        title: hero.name + " — Елабуга хранит память героев",
        text: "Память о " + hero.name,
        url: getHeroShareUrl(hero)
    };

    if (navigator.share) {
        try {
            await navigator.share(shareData);
            return;
        } catch (error) {
            if (error.name === "AbortError") return;
        }
    }

    try {
        await navigator.clipboard.writeText(shareData.url);
        showShareFeedback("Ссылка скопирована");
    } catch (error) {
        window.prompt("Скопируйте ссылку на страницу героя:", shareData.url);
    }
}

function showShareFeedback(message) {
    let feedback = document.querySelector(".share-feedback");
    if (!feedback) {
        feedback = document.createElement("div");
        feedback.className = "share-feedback";
        feedback.setAttribute("role", "status");
        document.body.appendChild(feedback);
    }
    feedback.textContent = message;
    feedback.classList.add("visible");
    window.setTimeout(() => feedback.classList.remove("visible"), 2200);
}

function openHero(id, updateAddress = true) {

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

    if (updateAddress) {
        const url = new URL(window.location.href);
        url.searchParams.set("hero", String(hero.id));
        window.history.pushState({ heroId: hero.id }, "", url);
    }
}

// Закрытие окна
function closeHero(updateAddress = true) {

    heroModal.classList.remove("active");
    document.body.style.overflow = "";

    if (updateAddress && new URLSearchParams(window.location.search).has("hero")) {
        const url = new URL(window.location.href);
        url.searchParams.delete("hero");
        window.history.pushState({}, "", url);
    }

}

window.addEventListener("popstate", () => {
    const heroId = Number(new URLSearchParams(window.location.search).get("hero"));
    if (heroId) openHero(heroId, false);
    else closeHero(false);
});

modalClose.addEventListener("click", closeHero);

modalOverlay.addEventListener("click", closeHero);

// Закрытие клавишей Escape
document.addEventListener("keydown", event => {

    if (event.key === "Escape") {
        closeHero();
    }

});

// =================================
// ОБЩАЯ СВЕЧА ПАМЯТИ
// =================================
const dedicateButton = document.getElementById("dedicateButton");
const dedicateCount = document.getElementById("dedicateCount");
const dedicateStatus = document.getElementById("dedicateStatus");
const candleStage = document.querySelector(".memory-candle-stage");
if (localStorage.getItem("elabuga-memory-marked") === "yes") { candleStage.classList.add("is-lit"); dedicateButton.hidden = true; }
const memorialConfig = window.MEMORIAL_CONFIG || {};
const supabaseReady = memorialConfig.url && memorialConfig.anonKey &&
    !memorialConfig.url.includes("YOUR_") && !memorialConfig.anonKey.includes("YOUR_");

function getVisitorToken() {
    const storageKey = "elabuga-memory-visitor";
    let token = localStorage.getItem(storageKey);
    if (!token) {
        token = crypto.randomUUID();
        localStorage.setItem(storageKey, token);
    }
    return token;
}

async function callMemorialRpc(functionName, payload = {}) {
    const response = await fetch(
        memorialConfig.url.replace(/\/$/, "") + "/rest/v1/rpc/" + functionName,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "apikey": memorialConfig.anonKey,
                "Authorization": "Bearer " + memorialConfig.anonKey
            },
            body: JSON.stringify(payload)
        }
    );
    if (!response.ok) {
        const details = await response.text();
        throw new Error("Memorial service returned " + response.status + ": " + details);
    }
    return response.json();
}

function formatDedicationCount(count) {
    const value = Number(count) || 0;
    const mod10 = value % 10;
    const mod100 = value % 100;
    const word = mod10 === 1 && mod100 !== 11 ? "раз" :
        mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14) ? "раза" : "раз";
    return "Память почтили (" + value.toLocaleString("ru-RU") + ") " + word;
}

async function loadDedicationCount() {
    if (!supabaseReady) {
        dedicateCount.textContent = "Общий счётчик будет доступен после подключения";
        dedicateStatus.textContent = "Сервис памяти ещё не настроен.";
        dedicateButton.disabled = true;
        return;
    }
    try {
        const count = await callMemorialRpc("memory_dedication_count");
        dedicateCount.textContent = formatDedicationCount(count);
        dedicateButton.disabled = false;
        if (localStorage.getItem("elabuga-memory-marked") === "yes") {
            candleStage.classList.add("is-lit");
            dedicateButton.hidden = true;
        }
    } catch (error) {
        console.error("Не удалось загрузить счётчик памяти:", error);
        dedicateCount.textContent = "Не удалось загрузить общий счётчик";
        dedicateStatus.textContent = "Попробуйте обновить страницу позже.";
    }
}

dedicateButton.addEventListener("click", async () => {
    if (!supabaseReady || dedicateButton.disabled) return;
    dedicateButton.disabled = true;
    dedicateButton.textContent = "Зажигаем свечу…";
    dedicateStatus.textContent = "";
    try {
        const count = await callMemorialRpc("dedicate_memory", {
            p_visitor_id: getVisitorToken()
        });
        localStorage.setItem("elabuga-memory-marked", "yes");
        candleStage.classList.add("is-lit");
        dedicateCount.textContent = formatDedicationCount(count);
        dedicateStatus.textContent = "Спасибо, что сохраняете память.";
        dedicateButton.classList.add("is-removing");
        window.setTimeout(() => { dedicateButton.hidden = true; }, 380);
    } catch (error) {
        console.error("Не удалось почтить память:", error);
        dedicateButton.disabled = false;
        dedicateButton.textContent = "Почтить память";
        dedicateStatus.textContent = "Не удалось отправить отметку. Попробуйте ещё раз.";
    }
});

loadDedicationCount();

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
