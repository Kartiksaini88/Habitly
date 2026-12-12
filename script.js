
function getToday() {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}


// Starting habits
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
        const savedHabits = localStorage.getItem("habitlyHabits");

        if (savedHabits === null) {
            return defaultHabits;
        }

        const parsedHabits = JSON.parse(savedHabits);

        if (
            !Array.isArray(parsedHabits) ||
            !parsedHabits.every(habit =>
                habit &&
                Number.isSafeInteger(habit.id) &&
                typeof habit.name === "string" &&
                typeof habit.emoji === "string" &&
                Array.isArray(habit.completedDates) &&
                habit.completedDates.every(date =>
                    typeof date === "string"
                )
            )
        ) {
            return defaultHabits;
        }

        return parsedHabits;

    } catch (error) {
        console.error("Error loading habits:", error);
        return defaultHabits;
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
        console.error("Error saving habits:", error);
        showMessage("Could not save data. Check your browser storage.", true);
        return false;
    }
}




const habitForm = document.getElementById("habitForm");
const habitInput = document.getElementById("habitInput");

const habitsGrid = document.getElementById("habitsGrid");

const doneCount = document.getElementById("doneCount");

const emojiList = document.getElementById("emojiList");

const formMessage = document.getElementById("formMessage");

const quoteText = document.getElementById("quoteText");
const quoteAuthor = document.getElementById("quoteAuthor");

const currentDate = document.getElementById("currentDate");

const filterButtons = document.querySelectorAll(".filter");



function showDate() {

    const today = new Date();

    currentDate.textContent = today.toLocaleDateString(
        "en-US",
        {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric"
        }
    );
}



let selectedEmoji = "💧";

emojiList.addEventListener("click", function (event) {

    const button = event.target.closest(".emoji");

    if (!button) return;

    // Remove previous active class
    document.querySelectorAll(".emoji").forEach(emoji => {
        emoji.classList.remove("active");
    });

    button.classList.add("active");

    selectedEmoji = button.dataset.emoji;

});




let messageTimer;

function showMessage(message, isError = false) {

    clearTimeout(messageTimer);

    formMessage.textContent = message;

    formMessage.classList.toggle("error", isError);

    messageTimer = setTimeout(() => {
        formMessage.textContent = "";
        formMessage.classList.remove("error");
    }, 3000);
}




habitForm.addEventListener("submit", function (event) {

    event.preventDefault();

    const habitName = habitInput.value.trim();


    if (habitName === "") {
        showMessage("Please enter a habit name.", true);
        return;
    }

    // Duplicate validation
    const duplicate = habits.some(habit =>
        habit.name.toLowerCase() === habitName.toLowerCase()
    );

    if (duplicate) {
        showMessage("This habit already exists!", true);
        return;
    }

    const newHabit = {
        id: Date.now(),
        name: habitName,
        emoji: selectedEmoji,
        completedDates: []
    };


    habits.push(newHabit);

    // Save and update UI
    saveHabits();

    renderHabits();

    updateSummary();

    // Reset input
    habitInput.value = "";

    showMessage("Habit added successfully!");

});




let currentFilter = "all";

function renderHabits() {

    // Clear previous cards
    habitsGrid.replaceChildren();

    const today = getToday();

    // Filter habits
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

    // Empty state
    if (filteredHabits.length === 0) {

        const emptyState = document.createElement("div");

        emptyState.className = "empty-state";

        const heading = document.createElement("h3");
        heading.textContent = habits.length === 0
            ? "No habits yet! 🌱"
            : "Nothing to show here.";

        const description = document.createElement("p");
        description.textContent = habits.length === 0
            ? "Start building better habits by adding your first habit."
            : "Try another filter to see your habits.";

        emptyState.append(heading, description);

        habitsGrid.appendChild(emptyState);

        return;
    }


    filteredHabits.forEach(habit => {

        const isCompleted = habit.completedDates.includes(today);

        const card = document.createElement("article");
        card.className = "habit-card";

        // Habit information
        const info = document.createElement("div");
        info.className = "habit-info";

        const icon = document.createElement("span");
        icon.className = "habit-icon";
        icon.textContent = habit.emoji;

        const details = document.createElement("div");

        const name = document.createElement("h4");
        name.textContent = habit.name;

        const streak = document.createElement("p");
        streak.textContent = "🔥 0 day streak";

        details.append(name, streak);

   
        const deleteButton = document.createElement("button");

        deleteButton.className = "delete-btn";
        deleteButton.textContent = "🗑";
        deleteButton.type = "button";
        deleteButton.setAttribute(
            "aria-label",
            `Delete ${habit.name}`
        );

        deleteButton.addEventListener("click", () => {
            deleteHabit(habit.id);
        });

        info.append(icon, details, deleteButton);


        // Complete button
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

        completeButton.addEventListener("click", () => {
            toggleComplete(habit.id);
        });


        // Add everything to card
        card.append(info, completeButton);

        habitsGrid.appendChild(card);

    });

}



function toggleComplete(id) {

    const habit = habits.find(habit => habit.id === id);

    if (!habit) return;

    const today = getToday();

    const alreadyCompleted = habit.completedDates.includes(today);

    if (alreadyCompleted) {

        // Remove today's date
        habit.completedDates = habit.completedDates.filter(
            date => date !== today
        );

    } else {

        habit.completedDates.push(today);

    }

 
    saveHabits();

  
    renderHabits();

    updateSummary();

}




function deleteHabit(id) {

    const habit = habits.find(habit => habit.id === id);

    if (!habit) return;

    const confirmDelete = confirm(
        `Are you sure you want to delete "${habit.name}"?`
    );

    if (!confirmDelete) return;

    habits = habits.filter(habit => habit.id !== id);

    saveHabits();

    renderHabits();

    updateSummary();

    showMessage("Habit deleted successfully!");

}



function updateSummary() {

    const today = getToday();

    const totalHabits = habits.length;

    const completedHabits = habits.filter(habit =>
        habit.completedDates.includes(today)
    ).length;

    // Update summary
    doneCount.textContent =
        `${completedHabits}/${totalHabits}`;

}




filterButtons.forEach(button => {

    button.addEventListener("click", function () {

        // Remove active class
        filterButtons.forEach(btn => {
            btn.classList.remove("active");
        });

        // Set current active filter
        button.classList.add("active");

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

        // Fallback quote
        quoteText.textContent =
            "“Great things are done by a series of small things brought together.”";

        quoteAuthor.textContent = "— Vincent van Gogh";

    }

}




function init() {

    showDate();

    renderHabits();

    updateSummary();

    fetchDailyQuote();

}


init();
