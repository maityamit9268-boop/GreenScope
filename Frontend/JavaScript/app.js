const searchInput = document.getElementById("plant-search");
const searchButton = document.getElementById("search-btn");
const imageInput = document.getElementById("identify-input");
const imagePreview = document.getElementById("image-preview");
const identifyBtn = document.getElementById("identify-btn");
const accountBtn = document.getElementById("account");
const historyContainer = document.getElementById("history-container");
const navBars = document.querySelectorAll(".nav-bar");
const menuToggles = document.querySelectorAll(".menu-toggle");

menuToggles.forEach(toggle => {
    toggle.addEventListener("click", () => {
        const navBar = toggle.closest(".nav-bar");

        if (!navBar) return;

        navBar.classList.toggle("open");
        const isOpen = navBar.classList.contains("open");

        toggle.setAttribute("aria-expanded", String(isOpen));
    });
});

document.addEventListener("click", (event) => {
    navBars.forEach(navBar => {
        const toggle = navBar.querySelector(".menu-toggle");
        const links = navBar.querySelector(".links");

        if (!toggle || !links) return;

        const clickedInsideMenu = navBar.contains(event.target);
        if (!clickedInsideMenu) {
            navBar.classList.remove("open");
            toggle.setAttribute("aria-expanded", "false");
        }
    });
});

document.querySelectorAll(".links a").forEach(link => {
    link.addEventListener("click", () => {
        navBars.forEach(navBar => navBar.classList.remove("open"));
    });
});

const popularContainer = document.getElementById("pop-container");


// Only run home page code if elements exist
if (popularContainer) {
    async function loadPopularPlants() {
        try {
            const response =
                await fetch("/popular-plants");

            if (!response.ok) {
                throw new Error("Could not load popular plants");
            }

            const plants = await response.json();

            popularContainer.innerHTML = "";
            plants.forEach(plant => {
                const card = document.createElement("div");
                card.classList.add("plant-card");
                card.innerHTML = `
                    <img
                        src="${plant.imageUrl}"
                        alt="${plant.name}"
                    >
                    <h3>${plant.name}</h3>
                    <p>${plant.scientificName}</p>
                `;

                card.addEventListener("click", () => {
                    if (hasDragged) return;
                    window.location.href =
                        `details.html?plant=${encodeURIComponent(plant.plantId)}`;

                });

                popularContainer.appendChild(card);
            });

        } catch (error) {
            console.error(
                "Could not load popular plants:",
                error
            );

        }
    }

    loadPopularPlants();

    let isDragging = false;
    let startX;
    let startScrollLeft;
    let hasDragged = false;

    popularContainer.addEventListener("mousedown", (event) => {
        isDragging = true;
        hasDragged = false;
        startX = event.pageX;
        startScrollLeft = popularContainer.scrollLeft;

        popularContainer.style.cursor = "grabbing";
    });

    popularContainer.addEventListener("mousemove", (event) => {
        if (!isDragging) return;

        const distance = event.pageX - startX;

        if (Math.abs(distance) > 5) {
            hasDragged = true;
        }

        popularContainer.scrollLeft =
            startScrollLeft - distance;
    });

    popularContainer.addEventListener("mouseup", () => {
        isDragging = false;
        popularContainer.style.cursor = "grab";
    });

    popularContainer.addEventListener("mouseleave", () => {
        isDragging = false;
        popularContainer.style.cursor = "grab";
    });
}


// Home page specific code - only runs if elements exist
if (historyContainer && searchButton && imageInput && identifyBtn) {
    async function loadSearchHistory() {
        const email = localStorage.getItem("loggedInUser");
        const historySection = document.getElementById("search-history-section");

        // Don't show history to logged-out users
        if (!email) {
            historySection.style.display = "none";
            return;
        }

        try {
            const response = await fetch(
                `/history?email=${encodeURIComponent(email)}`
            );

            const data = await response.json();
            if (!response.ok || !data.searchHistory.length) {
                historySection.style.display = "none";
                return;
            }

            historyContainer.innerHTML = "";

            // Show only the latest 10
            const recentHistory =
                data.searchHistory.slice(-10).reverse();

            recentHistory.forEach(plant => {
                const card = document.createElement("div");
                card.classList.add("plant-card");
                card.innerHTML = `
                <img src="${plant.imageUrl}" alt="${plant.name}">
                    <h3>${plant.name}</h3>
                    <p>${plant.scientificName}</p>
                `;

                card.addEventListener("click", () => {
                    if (hasDragged) return;

                    window.location.href =
                        `details.html?plant=${encodeURIComponent(plant.plantId)}`;

                });

                historyContainer.appendChild(card);
            });

        } catch (error) {

            console.error("Could not load search history:", error);
            historySection.style.display = "none";
        }
    }

    loadSearchHistory();

    let isDragging = false;
    let startX;
    let startScrollLeft;
    let hasDragged = false;

    historyContainer.addEventListener("mousedown", (event) => {
        isDragging = true;
        hasDragged = false;
        startX = event.pageX;
        startScrollLeft = historyContainer.scrollLeft;
        historyContainer.style.cursor = "grabbing";
    });

    historyContainer.addEventListener("mousemove", (event) => {
        if (!isDragging) return;

        const distance = event.pageX - startX;

        if (Math.abs(distance) > 5) {
            hasDragged = true;
        }

        historyContainer.scrollLeft =
            startScrollLeft - distance;
    });

    historyContainer.addEventListener("mouseup", () => {
        isDragging = false;
        historyContainer.style.cursor = "grab";
    });

    historyContainer.addEventListener("mouseleave", () => {
        isDragging = false;
        historyContainer.style.cursor = "grab";
    });

    const popularForwardBtn = document.querySelector(".popular-plants .forward");
    const popularBackwardBtn = document.querySelector(".popular-plants .backward");
    const historyForwardBtn = document.querySelector(".search-history .forward");
    const historyBackwardBtn = document.querySelector(".search-history .backward");

    if (popularContainer && popularForwardBtn) {
        popularForwardBtn.addEventListener("click", () => {
            popularContainer.scrollBy({ left: 500, behavior: "smooth" });
        });
    }

    if (popularContainer && popularBackwardBtn) {
        popularBackwardBtn.addEventListener("click", () => {
            popularContainer.scrollBy({ left: -500, behavior: "smooth" });
        });
    }

    if (historyContainer && historyForwardBtn) {
        historyForwardBtn.addEventListener("click", () => {
            historyContainer.scrollBy({ left: 500, behavior: "smooth" });
        });
    }

    if (historyContainer && historyBackwardBtn) {
        historyBackwardBtn.addEventListener("click", () => {
            historyContainer.scrollBy({ left: -500, behavior: "smooth" });
        });
    }

    searchButton.addEventListener("click", () => {
        const searchTerm = searchInput.value.trim();

        if (searchTerm.length === 0) {
            alert("Please enter a plant");
            return;
        }

        console.log("search button clicked");
        console.log("search term:", searchTerm);

        window.location.href = `search.html?plant=${encodeURIComponent(searchTerm)}`;

    });

    searchInput.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
            event.preventDefault();
            searchButton.click();
        }
    });

    imageInput.addEventListener("change", () => {
        const file = imageInput.files[0];
        if (!file) {
            return;
        }

        const imageURL = URL.createObjectURL(file);
        imagePreview.src = imageURL;
    });

    identifyBtn.addEventListener("click", async () => {
        const file = imageInput.files[0];

        if (!file) {
            alert("Please select an image first.");
            return;
        }

        const identifyLoader = document.getElementById("identify-loader");

        identifyLoader.style.display = "block";
        identifyBtn.disabled = true;

        try {

            const formData = new FormData();
            formData.append("image", file);

            const response = await fetch("/identify", {
                method: "POST",
                body: formData
            });



            const result = await response.json();
            if (!response.ok) {
                throw new Error(
                    result.error || "Plant identification failed"
                );
            }
            console.log("Identification result:", result);

            if (!result.identified) {
                alert("Plant could not be identified");
                return;
            }

            const plantQuery = result.slug || result.scientificName;
            window.location.href = `details.html?plant=${encodeURIComponent(plantQuery)}`;

            console.log(result);

        }
        catch (error) {
            console.error("Plant identification error:", error);
            alert(error.message);

        } finally {
            identifyLoader.style.display = "none";
            identifyBtn.disabled = false;
        }
    });

};
// Account button works on ALL pages
if (accountBtn) {
    accountBtn.addEventListener("click", () => {
        const isLoggedIn = localStorage.getItem("loggedInUser");
        const existingMenu = accountBtn.querySelector(".menu-btn, .loginMenu-btn");

        if (existingMenu) {
            existingMenu.remove();
            return;
        }

        if (isLoggedIn) {
            const menu = document.createElement('div');
            const logoutBtn = document.createElement('button');

            menu.classList.add("menu-btn");
            accountBtn.appendChild(menu);

            logoutBtn.textContent = "logout"
            logoutBtn.classList.add("logout-btn")
            menu.appendChild(logoutBtn);

            logoutBtn.addEventListener("click", (event) => {
                event.stopPropagation();
                localStorage.removeItem("loggedInUser");
                const historySection = document.getElementById("search-history-section");
                historySection.style.display = "none";
                accountBtn.removeChild(menu);
                alert("User has been logged out successfully");

            });

        } else if (!isLoggedIn) {
            const loginMenu = document.createElement('div');
            const loginBtn = document.createElement('button');

            loginMenu.classList.add("loginMenu-btn");
            accountBtn.appendChild(loginMenu);

            loginBtn.textContent = "Register/Login";
            loginBtn.classList.add("loginBtn")
            loginMenu.appendChild(loginBtn);

            loginBtn.addEventListener("click", (event) => {
                event.stopPropagation();
                accountBtn.removeChild(loginMenu);
                window.location.href = "auth.html";
            });

        } else {
            alert("Something went wrong");
        }

        document.addEventListener("click", (event) => {
            if (!accountBtn.contains(event.target)) {
                const menu = accountBtn.querySelector(".menu-btn, .loginMenu-btn");
                if (menu) {
                    menu.remove();
                }
            }
        });

    });

}

// Home page - image preview click
if (imagePreview) {
    imagePreview.addEventListener("click", () => {
        imageInput.click();
    });
}

function faqSection() {
    const faqItems = document.querySelectorAll(".faq-item");

    faqItems.forEach(item => {
        const question = item.querySelector(".question");
        const answer = item.querySelector(".answer");

        question.addEventListener("click", () => {
            answer.classList.toggle("open");
        });
    });
}

faqSection();


