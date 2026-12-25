
function getDateString(daysAgo = 0) {
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function getToday() {
    return getDateString();
}

function showDate() {
    const today = new Date();

    document.getElementById("currentDate").textContent =
        today.toLocaleDateString("en-US", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric"
        });
}

const defaultHabits = [
    {
        id: 1,
        name: "Morning run",
        emoji: "🏃",
        completedDates: []
    },
    {
        id: 2,
        name: "Meditate",
        emoji: "🧘",
        completedDates: []
    },
    {
        id: 3,
        name: "Code for 1 hour",
        emoji: "💻",
        completedDates: []
    },
    {
        id: 4,
        name: "Drink water",
        emoji: "💧",
        completedDates: []
    }
];

function loadHabits() {
    try {
        const saved = localStorage.getItem("habitlyHabits");

        if (saved === null) {
            return defaultHabits.map(habit => ({
                ...habit,
                completedDates: []
            }));
        }

        const data = JSON.parse(saved);

        if (
            !Array.isArray(data) ||
            !data.every(habit =>
                habit &&
                Number.isSafeInteger(habit.id) &&
                typeof habit.name === "string" &&
                typeof habit.emoji === "string" &&
                Array.isArray(habit.completedDates) &&
                habit.completedDates.every(date =>
                    typeof date === "string" &&
                    /^\d{4}-\d{2}-\d{2}$/.test(date)
                )
            )
        ) {
            return defaultHabits.map(habit => ({
                ...habit,
                completedDates: []
            }));
        }

        return data;

    } catch (error) {
        console.error("Loading error:", error);

        return defaultHabits.map(habit => ({
            ...habit,
            completedDates: []
        }));
    }
}

let habits = loadHabits();

function saveHabits() {
    try {
        localStorage.setItem(
            "habitlyHabits",
            JSON.stringify(habits)
        );

        return true;

    } catch (error) {
        console.error("Saving error:", error);

        showMessage(
            "Unable to save data. Check browser storage.",
            true
        );

        return false;
    }
}

const habitForm = document.getElementById("habitForm");
const habitInput = document.getElementById("habitInput");
const habitsGrid = document.getElementById("habitsGrid");

const doneCount = document.getElementById("doneCount");
const bestStreak = document.getElementById("bestStreak");
const weekRate = document.getElementById("weekRate");

const weeklyChart = document.getElementById("weeklyChart");
const emojiList = document.getElementById("emojiList");

const formMessage = document.getElementById("formMessage");

const quoteText = document.getElementById("quoteText");
const quoteAuthor = document.getElementById("quoteAuthor");

const filterButtons = document.querySelectorAll(".filter");

const themeToggle = document.getElementById("themeToggle");

const themeMeta = document.querySelector('meta[name="theme-color"]');

const systemTheme = window.matchMedia(
    "(prefers-color-scheme: dark)"
);

let selectedEmoji = "💧";
let currentFilter = "all";
let messageTimer;
let lastCompletedHabit = null;

function showMessage(message, isError = false) {
    clearTimeout(messageTimer);

    formMessage.textContent = message;
    formMessage.classList.toggle("error", isError);

    messageTimer = setTimeout(() => {
        formMessage.textContent = "";
        formMessage.classList.remove("error");
    }, 3000);
}

function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);

    const isDark = theme === "dark";

    themeToggle.textContent = isDark ? "☀️" : "🌙";

    themeToggle.setAttribute(
        "aria-label",
        isDark ? "Switch to light mode" : "Switch to dark mode"
    );

    themeToggle.setAttribute(
        "aria-pressed",
        String(isDark)
    );

    themeMeta.setAttribute(
        "content",
        isDark ? "#0b1220" : "#f8fafc"
    );
}

function saveTheme(theme) {
    try {
        localStorage.setItem("habitlyTheme", theme);
        return true;
    } catch (error) {
        console.error("Theme saving error:", error);
        return false;
    }
}

function loadTheme() {
    try {
        const savedTheme = localStorage.getItem("habitlyTheme");

        if (savedTheme === "dark" || savedTheme === "light") {
            applyTheme(savedTheme);
        } else {
            applyTheme(systemTheme.matches ? "dark" : "light");
        }

    } catch (error) {
        console.error("Theme loading error:", error);
        applyTheme(systemTheme.matches ? "dark" : "light");
    }
}

themeToggle.addEventListener("click", function() {
    const currentTheme =
        document.documentElement.getAttribute("data-theme");

    const newTheme = currentTheme === "dark" ? "light" : "dark";

    applyTheme(newTheme);
    saveTheme(newTheme);
});

systemTheme.addEventListener("change", function(event) {
    try {
        const savedTheme = localStorage.getItem("habitlyTheme");

        if (!savedTheme) {
            applyTheme(event.matches ? "dark" : "light");
        }
    } catch (error) {
        applyTheme(event.matches ? "dark" : "light");
    }
});

function selectEmoji(button) {
    document.querySelectorAll(".emoji").forEach(emoji => {
        emoji.classList.remove("active");
    });

    button.classList.add("active");

    selectedEmoji = button.dataset.emoji;
}

emojiList.addEventListener("click", function(event) {
    const button = event.target.closest(".emoji");

    if (!button) return;

    selectEmoji(button);
});

habitForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const habitName = habitInput.value.trim();

    if (!habitName) {
        showMessage("Please enter a habit name.", true);
        habitInput.focus();
        return;
    }

    const duplicate = habits.some(habit =>
        habit.name.toLowerCase() === habitName.toLowerCase()
    );

    if (duplicate) {
        showMessage("This habit already exists!", true);
        habitInput.focus();
        return;
    }

    const newHabit = {
        id: Date.now(),
        name: habitName,
        emoji: selectedEmoji,
        completedDates: []
    };

    habits.push(newHabit);

    if (!saveHabits()) {
        habits.pop();
        return;
    }

    habitInput.value = "";

    refreshUI();

    showMessage("Habit added successfully!");
    habitInput.focus();
});

function calculateStreak(completedDates) {
    const dates = new Set(completedDates);

    let streak = 0;

    let daysAgo = dates.has(getToday()) ? 0 : 1;

    while (dates.has(getDateString(daysAgo))) {
        streak++;
        daysAgo++;
    }

    return streak;
}

function renderHabits() {
    habitsGrid.replaceChildren();

    const today = getToday();

    let filteredHabits = habits;

    if (currentFilter === "done") {
        filteredHabits = habits.filter(habit =>
            habit.completedDates.includes(today)
        );
    } else if (currentFilter === "pending") {
        filteredHabits = habits.filter(habit =>
            !habit.completedDates.includes(today)
        );
    }

    if (filteredHabits.length === 0) {
        const empty = document.createElement("div");

        empty.className = "empty-state";

        const heading = document.createElement("h3");
        const description = document.createElement("p");

        if (habits.length === 0) {
            heading.textContent = "No habits yet! 🌱";

            description.textContent =
                "Add your first habit to start your journey.";
        } else {
            heading.textContent = "Nothing to show here.";

            description.textContent =
                "Try selecting another filter.";
        }

        empty.append(heading, description);

        habitsGrid.appendChild(empty);

        return;
    }

    filteredHabits.forEach(habit => {
        const isCompleted =
            habit.completedDates.includes(today);

        const streak = calculateStreak(habit.completedDates);

        const card = document.createElement("article");

        card.className = "habit-card";

        const info = document.createElement("div");

        info.className = "habit-info";

        const icon = document.createElement("span");

        icon.className = "habit-icon";
        icon.textContent = habit.emoji;

        const details = document.createElement("div");

        const name = document.createElement("h4");

        name.textContent = habit.name;

        const streakText = document.createElement("p");

        streakText.className = "streak-count";

        streakText.textContent =
            `🔥 ${streak} ${streak === 1 ? "day" : "days"} streak`;

        if (habit.id === lastCompletedHabit) {
            streakText.classList.add("bump");
        }

        const deleteButton = document.createElement("button");

        deleteButton.className = "delete-btn";

        deleteButton.textContent = "🗑";

        deleteButton.type = "button";

        deleteButton.setAttribute(
            "aria-label",
            `Delete ${habit.name}`
        );

        deleteButton.addEventListener("click", function() {
            deleteHabit(habit.id);
        });

        details.append(name, streakText);

        info.append(icon, details, deleteButton);

        const completeButton = document.createElement("button");

        completeButton.type = "button";

        completeButton.className = "complete-btn";

        if (isCompleted) {
            completeButton.classList.add("completed");
        }

        const circle = document.createElement("span");

        circle.className = "circle";

        const buttonText = document.createElement("span");

        buttonText.textContent = isCompleted
            ? "Completed"
            : "Mark as done";

        completeButton.append(circle, buttonText);

        completeButton.setAttribute(
            "aria-label",
            isCompleted
                ? `Mark ${habit.name} as pending`
                : `Mark ${habit.name} as completed`
        );

        completeButton.setAttribute(
            "aria-pressed",
            String(isCompleted)
        );

        completeButton.addEventListener("click", function() {
            toggleComplete(habit.id);
        });

        card.append(info, completeButton);

        habitsGrid.appendChild(card);
    });

    lastCompletedHabit = null;
}

function toggleComplete(id) {
    const habit = habits.find(item => item.id === id);

    if (!habit) return;

    const today = getToday();

    const oldDates = [...habit.completedDates];

    if (habit.completedDates.includes(today)) {
        habit.completedDates =
            habit.completedDates.filter(date => date !== today);

        lastCompletedHabit = null;

    } else {
        habit.completedDates.push(today);

        lastCompletedHabit = id;
    }

    if (!saveHabits()) {
        habit.completedDates = oldDates;
        lastCompletedHabit = null;
        return;
    }

    refreshUI();
}

function deleteHabit(id) {
    const habit = habits.find(item => item.id === id);

    if (!habit) return;

    const confirmed = confirm(
        `Are you sure you want to delete "${habit.name}"?`
    );

    if (!confirmed) return;

    const oldHabits = habits;

    habits = habits.filter(item => item.id !== id);

    if (!saveHabits()) {
        habits = oldHabits;
        return;
    }

    if (lastCompletedHabit === id) {
        lastCompletedHabit = null;
    }

    refreshUI();

    showMessage("Habit deleted successfully!");
}

function updateSummary() {
    const today = getToday();

    const total = habits.length;

    const completed = habits.filter(habit =>
        habit.completedDates.includes(today)
    ).length;

    doneCount.textContent = `${completed}/${total}`;

    const highestStreak = habits.reduce((highest, habit) => {
        const streak = calculateStreak(habit.completedDates);

        return Math.max(highest, streak);
    }, 0);

    bestStreak.textContent =
        `${highestStreak} ${highestStreak === 1 ? "day" : "days"}`;

    let totalCompleted = 0;

    for (let i = 0; i < 7; i++) {
        const date = getDateString(i);

        totalCompleted += habits.filter(habit =>
            habit.completedDates.includes(date)
        ).length;
    }

    const totalPossible = total * 7;

    const rate = totalPossible === 0
        ? 0
        : Math.round((totalCompleted / totalPossible) * 100);

    weekRate.textContent = `${rate}%`;
}

function renderWeeklyChart() {
    weeklyChart.replaceChildren();

    const today = getToday();

    for (let i = 6; i >= 0; i--) {
        const date = getDateString(i);

        const dateObject = new Date(`${date}T12:00:00`);

        const dayName = dateObject.toLocaleDateString(
            "en-US",
            {
                weekday: "short"
            }
        );

        const completed = habits.filter(habit =>
            habit.completedDates.includes(date)
        ).length;

        const total = habits.length;

        const percentage = total === 0
            ? 0
            : Math.round((completed / total) * 100);

        const dayElement = document.createElement("div");

        dayElement.className = "day";

        if (date === today) {
            dayElement.classList.add("today");
        }

        const percent = document.createElement("span");

        percent.className = "percentage";

        percent.textContent = `${percentage}%`;

        const barContainer = document.createElement("div");

        barContainer.className = "bar-container";

        const bar = document.createElement("div");

        bar.className = "bar";

        bar.style.height = `${percentage}%`;

        const label = document.createElement("span");

        label.className = "day-name";

        label.textContent = dayName;

        barContainer.appendChild(bar);

        dayElement.append(
            percent,
            barContainer,
            label
        );

        weeklyChart.appendChild(dayElement);
    }
}

filterButtons.forEach(button => {
    button.addEventListener("click", function() {
        filterButtons.forEach(btn => {
            btn.classList.remove("active");
            btn.setAttribute("aria-pressed", "false");
        });

        button.classList.add("active");

        button.setAttribute("aria-pressed", "true");

        currentFilter = button.dataset.filter;

        renderHabits();
    });
});

async function fetchDailyQuote() {
    quoteText.textContent = "Loading your daily inspiration...";

    quoteAuthor.textContent = "Please wait";

    try {
        const response = await fetch(
            "https://dummyjson.com/quotes/random"
        );

        if (!response.ok) {
            throw new Error("Failed to fetch quote");
        }

        const data = await response.json();

        quoteText.textContent = `“${data.quote}”`;

        quoteAuthor.textContent = `— ${data.author}`;

    } catch (error) {
        console.error("Quote API error:", error);

        quoteText.textContent =
            "“Great things are done by a series of small things brought together.”";

        quoteAuthor.textContent = "— Vincent van Gogh";
    }
}

function refreshUI() {
    renderHabits();

    updateSummary();

    renderWeeklyChart();
}

function init() {
    loadTheme();

    showDate();

    refreshUI();

    fetchDailyQuote();
}

init();
