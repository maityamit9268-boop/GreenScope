const params = new URLSearchParams(window.location.search);
const plantName = params.get("plant");
let finalDetails;
const loader = document.getElementById("loader");
const ultraSection = document.getElementById("ultra-section");
const aboutSection = document.getElementById("about-section");

function mergeMissing(apiData, localData) {

    if (
        apiData === null ||
        apiData === undefined ||
        apiData === ""
    ) {
        return localData;
    }

    if (
        Array.isArray(apiData) &&
        apiData.length === 0
    ) {
        return localData;
    }

    if (
        typeof apiData === "object" &&
        !Array.isArray(apiData) &&
        typeof localData === "object" &&
        localData !== null &&
        !Array.isArray(localData)
    ) {

        const merged = { ...localData };

        for (const key in apiData) {
            merged[key] = mergeMissing(
                apiData[key],
                localData[key]
            );
        }

        return merged;
    }

    return apiData;
}

async function loadPlantDetails() {
    loader.style.display = "block";
    aboutSection.style.display = "none";

    try {
        // Ask our backend for the plant details
        const response = await fetch(
            `/plants/${encodeURIComponent(plantName)}`
        );

        const details = await response.json();

        console.log("Trefle plant data:", details);

        if (details.error || !details.data) {
            console.log("Detailed information unavailable");
            return;
        }

        finalDetails = details.data;

        // Load locally curated plant information
        const enrichmentResponse = await fetch(
            "data/plant-enrichment.json"
        );

        const enrichmentData = await enrichmentResponse.json();

        // Match using scientific name
        const localPlant =
            enrichmentData[finalDetails.scientific_name];

        // Merge local information without overwriting API data
        if (localPlant) {

            finalDetails = mergeMissing(
                finalDetails,
                localPlant
            );
            // Prioritise curated edible information
            if (localPlant.edible !== undefined) {
                finalDetails.edible = localPlant.edible;
            }

            if (localPlant.edible_part !== undefined) {
                finalDetails.edible_part = localPlant.edible_part;
            }

            finalDetails.common_name = localPlant.common_name;
        }


        await syncFavoriteState();

        // ===============================
        // HELPER FUNCTIONS
        // ===============================

        function setField(id, value, formatter = null) {

            const element = document.getElementById(id);

            if (!element) {
                return false;
            }

            const card = element.parentElement;

            // If there is no useful data, hide the card
            if (
                value === null ||
                value === undefined ||
                value === ""
            ) {
                if (card) {
                    card.style.display = "none";
                }

                return false;
            }

            // Format the value if a formatter was provided
            if (formatter) {
                value = formatter(value);
            }

            // Formatter decided there is nothing useful to display
            if (
                value === null ||
                value === undefined ||
                value === ""
            ) {
                if (card) {
                    card.style.display = "none";
                }

                return false;
            }

            element.textContent = value;

            // Make sure the card is visible
            if (card) {
                card.style.display = "";
            }

            return true;
        }

        // Converts arrays into readable text
        function formatArray(value) {
            if (!Array.isArray(value) || value.length === 0) {
                return null;
            }

            return value.join(", ");
        }


        // Converts Trefle boolean values into readable text
        function formatBoolean(value) {
            if (value === true) {
                return "Yes";
            }

            if (value === false) {
                return "No";
            }

            return value;
        }

        // Handles Trefle temperature objects
        function formatTemperature(value) {

            if (!value || typeof value !== "object") {
                return value;
            }

            const celsius = value.deg_c;
            const fahrenheit = value.deg_f;

            if (celsius !== null && celsius !== undefined) {

                if (
                    fahrenheit !== null &&
                    fahrenheit !== undefined
                ) {
                    return `${celsius}°C (${fahrenheit}°F)`;
                }

                return `${celsius}°C`;
            }

            if (
                fahrenheit !== null &&
                fahrenheit !== undefined
            ) {
                return `${fahrenheit}°F`;
            }

            return null;
        }

        // Handles min/max ranges such as pH
        function formatRange(min, max, suffix = "") {

            if (
                (min === null || min === undefined) &&
                (max === null || max === undefined)
            ) {
                return null;
            }

            if (
                min !== null &&
                min !== undefined &&
                max !== null &&
                max !== undefined
            ) {
                return `${min} – ${max}${suffix}`;
            }

            if (min !== null && min !== undefined) {
                return `${min}${suffix}`;
            }

            return `${max}${suffix}`;
        }

        // Handles Trefle synonym objects
        function formatSynonyms(value) {

            if (!Array.isArray(value) || value.length === 0) {
                return null;
            }

            const names = value
                .map((synonym) => {

                    if (typeof synonym === "string") {
                        return synonym;
                    }

                    return synonym?.name;

                })
                .filter(Boolean);

            if (names.length === 0) {
                return null;
            }

            return names.join(", ");
        }

        // ===============================
        // DESCRIPTION GENERATOR
        // ===============================

        function createDescription(plant) {

            // If Trefle already has a proper description,
            // use that instead of generating one.
            if (plant.growth?.description) {
                return plant.growth.description;
            }

            const sentences = [];

            const name = plant.common_name;
            const scientificName = plant.scientific_name;
            const family = plant.family;
            const genus = plant.genus;

            // Opening sentence
            if (name && scientificName) {

                sentences.push(
                    `${name} (${scientificName}) is a species of the ${family || "plant"} family.`
                );

            } else if (scientificName && family) {

                sentences.push(
                    `${scientificName} belongs to the ${family} family.`
                );

            } else if (name) {

                sentences.push(
                    `${name} is a plant species${genus ? ` of the ${genus} genus` : ""}.`
                );
            }

            // Growth information
            const growthForm =
                plant.growth?.growth_form ||
                plant.specifications?.growth_form;

            if (growthForm) {

                sentences.push(
                    `Its growth form is described as ${growthForm}.`
                );
            }

            // Flower information
            if (plant.flower?.color) {

                sentences.push(
                    `Its flowers are ${plant.flower.color} in color.`
                );
            }

            // Foliage information
            if (plant.foliage?.color) {

                sentences.push(
                    `The foliage is ${plant.foliage.color}.`
                );
            }

            // If absolutely nothing useful was available
            if (sentences.length === 0) {
                return "Detailed description is not available for this plant.";
            }

            return sentences.join(" ");
        }


        // ===============================
        // TOP PLANT INFORMATION
        // ===============================

        document.getElementById("plant-name").textContent =
            finalDetails.common_name || "Not available";

        document.getElementById("scientific-name").textContent =
            finalDetails.scientific_name || "Not available";

        document.getElementById("plant-type").textContent =
            finalDetails.growth?.growth_form ||
            finalDetails.rank ||
            "Not available";

        document.getElementById("plant-family").textContent =
            finalDetails.family || "Not available";

        // DESCRIPTION
        document.getElementById("plant-description").textContent =
            createDescription(finalDetails);

        // IMAGE
        const plantImage = document.getElementById("plant-image");

        plantImage.src =
            finalDetails.image_url ||
            "Images/default-plant.jpg";

        plantImage.onerror = () => {
            plantImage.onerror = null;
            plantImage.src = "Images/default-plant.jpg";
        };

        // ===============================
        // GROWTH & ENVIRONMENT
        // ===============================

        const growth = finalDetails.growth || {};

        setField(
            "light",
            growth.light
        );

        setField(
            "soil-humidity",
            growth.soil_humidity
        );

        setField(
            "atmospheric-humidity",
            growth.atmospheric_humidity
        );

        setField(
            "soil-texture",
            growth.soil_texture
        );

        setField(
            "soil-nutrients",
            growth.soil_nutriments
        );

        setField(
            "soil-salinity",
            growth.soil_salinity
        );

        setField(
            "soil-ph",
            formatRange(
                growth.ph_minimum,
                growth.ph_maximum
            )
        );

        setField(
            "min-temperature",
            growth.minimum_temperature,
            formatTemperature
        );

        setField(
            "max-temperature",
            growth.maximum_temperature,
            formatTemperature
        );

        setField(
            "growth-rate",
            growth.growth_rate
        );

        setField(
            "growth-months",
            growth.growth_months,
            formatArray
        );

        setField(
            "bloom-months",
            growth.bloom_months,
            formatArray
        );

        setField(
            "fruit-months",
            growth.fruit_months,
            formatArray
        );

        // ===============================
        // DISTRIBUTION
        // ===============================

        setField(
            "native-regions",
            finalDetails.distribution?.native,
            formatArray
        );

        setField(
            "introduced-regions",
            finalDetails.distribution?.introduced,
            formatArray
        );

        // ===============================
        // FLOWER & FOLIAGE
        // ===============================

        setField(
            "flower-color",
            finalDetails.flower?.color
        );

        setField(
            "flower-conspicuous",
            finalDetails.flower?.conspicuous,
            formatBoolean
        );

        setField(
            "leaf-color",
            finalDetails.foliage?.color
        );

        setField(
            "leaf-texture",
            finalDetails.foliage?.texture
        );

        setField(
            "leaf-retention",
            finalDetails.foliage?.leaf_retention,
            formatBoolean
        );

        // ===============================
        // FRUIT & SEED
        // ===============================

        setField(
            "fruit-color",
            finalDetails.fruit_or_seed?.color
        );

        setField(
            "fruit-shape",
            finalDetails.fruit_or_seed?.shape
        );

        setField(
            "fruit-conspicuous",
            finalDetails.fruit_or_seed?.conspicuous,
            formatBoolean
        );

        setField(
            "seed-persistence",
            finalDetails.fruit_or_seed?.seed_persistence,
            formatBoolean
        );

        // ===============================
        // EDIBILITY
        // ===============================

        setField(
            "edible",
            finalDetails.edible,
            formatBoolean
        );

        setField(
            "edible-part",
            finalDetails.edible_part
        );

        // ===============================
        // BOTANICAL INFORMATION
        // ===============================

        setField(
            "genus",
            finalDetails.genus
        );

        setField(
            "rank",
            finalDetails.rank
        );

        setField(
            "year",
            finalDetails.year
        );

        setField(
            "status",
            finalDetails.status
        );

        setField(
            "synonyms",
            finalDetails.synonyms,
            formatSynonyms
        );

    } catch (error) {
        console.error("Error loading plant:", error);

    } finally {
        hideEmptySections();
        loader.style.display = "none";
        ultraSection.style.display = "block";
        aboutSection.style.display = "block";
    }
}

loadPlantDetails();

function hideEmptySections() {

    // Plant Information
    const plantInfoTitle = document.querySelector(".plant-care > div");
    const plantInfoGrid = plantInfoTitle.nextElementSibling;
    const plantInfoFields = plantInfoGrid.querySelectorAll("p");
    const plantInfoHasData = [...plantInfoFields].some(field =>
        field.textContent.trim() !== ""
    );

    if (!plantInfoHasData) {
        plantInfoTitle.style.display = "none";
        plantInfoGrid.style.display = "none";
    }


    // Remaining sections
    const sections = document.querySelectorAll(".section-subtitle");

    sections.forEach(sectionTitle => {

        const grid = sectionTitle.nextElementSibling;
        const fields = grid.querySelectorAll("p");
        const hasData = [...fields].some(field =>
            field.textContent.trim() !== ""
        );

        if (!hasData) {
            sectionTitle.style.display = "none";
            grid.style.display = "none";
        }
    });
}

const favoriteButton = document.getElementById("favorites");
let isFavorite = false;
favoriteButton.textContent = "♡";

function setFavoriteState(fav) {
    isFavorite = fav;
    favoriteButton.classList.toggle("favorited", fav);
    favoriteButton.textContent = fav ? "♥" : "♡";
}

async function syncFavoriteState() {
    const email = localStorage.getItem("loggedInUser");

    if (!email || !finalDetails) {
        setFavoriteState(false);
        return;
    }

    const currentPlantId = String(finalDetails.id);

    try {
        const response = await fetch(
            `/favorites/${encodeURIComponent(email)}`
        );

        const data = await response.json();
        const favorites = data.favorites || [];
        const alreadySaved = favorites.some(
            (plant) => String(plant.plantId) === currentPlantId
        );

        setFavoriteState(alreadySaved);

    } catch (error) {
        console.error("Could not sync favorite state:", error);
        setFavoriteState(false);
    }
}

favoriteButton.addEventListener("click", async (event) => {
    event.stopPropagation();

    const email = localStorage.getItem("loggedInUser");
    if (!email) {
        alert("Please login to use favorites.");
        return;
    }

    if (!finalDetails) return;

    const currentPlantId = String(finalDetails.id);
    try {
        if (!isFavorite) {
            const response = await fetch("/favorites", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email,
                    plant: {
                        plantId: currentPlantId,
                        name: finalDetails.common_name,
                        scientificName: finalDetails.scientific_name,
                        imageUrl: finalDetails.image_url
                    }
                })
            });

            const data = await response.json();

            if (response.ok) {
                setFavoriteState(true);
            } else {
                console.error(data.message);
            }

        } else {
            const response = await fetch("/favorites", {
                method: "DELETE",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email,
                    plantId: currentPlantId
                })
            });

            const data = await response.json();

            if (response.ok) {
                setFavoriteState(false);
            } else {
                console.error(data.message);
            }
        }

    } catch (error) {
        console.error("Favorite toggle failed:", error);
    }
});

// const seller = document.getElementById("seller-btn");

// seller.addEventListener("click", () => {
//     const existingMenu = seller.querySelector(".sellerMenu");
//     if (existingMenu) {
//         existingMenu.remove();
//         return;
//     }

//     const menu = document.createElement('div');
//     menu.classList.add("sellerMenu");
//     seller.appendChild(menu);

//     const flipkart = document.createElement('button');
//     const amazon = document.createElement('button');
//     const nurseryLive = document.createElement('button');

//     flipkart.dataset.store = "flipkart"
//     amazon.dataset.store = "amazon"
//     nurseryLive.dataset.store = "nurseryLive"

//     flipkart.textContent = "Flipkart"
//     amazon.textContent = "Amazon"
//     nurseryLive.textContent = "NurseryLive"

//     menu.appendChild(flipkart);
//     menu.appendChild(amazon);
//     menu.appendChild(nurseryLive);

//     const sellers = [flipkart, amazon, nurseryLive];
//     const sellerUrls = {
//         // amazon: "https://www.amazon.in/s?k=",
//         // flipkart: "https://www.flipkart.com/search?q=",
//         nurseryLive: "https://nurserylive.com/search?q="
//     };

//     const sellerNameOverrides = {
//         "Fruit-salad-plant": "Monstera"
//     };

//     const sellerName =
//         sellerNameOverrides[finalDetails.common_name] || finalDetails.common_name || plantName;

//     sellers.forEach((button) => {
//         button.addEventListener("click", (event) => {
//             const store = event.target.dataset.store;
//             const url = sellerUrls[store] + encodeURIComponent(sellerName);
//             window.open(url, "_blank");
//         })
//     });
// });

const seller = document.getElementById("seller-btn");

seller.addEventListener("click", () => {

    if (!finalDetails) {
        console.log("Plant data is not loaded yet.");
        return;
    }

    const sellerNameOverrides = {
        "Fruit-salad-plant": "Monstera"
    };

    const sellerName =
        sellerNameOverrides[finalDetails.common_name] ||
        finalDetails.common_name ||
        plantName;

    const url =
        "https://nurserylive.com/search?q=" +
        encodeURIComponent(sellerName);

    window.open(url, "_blank");
});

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

const applogo = document.getElementById("logo");
const webname = document.getElementById("webname");

applogo.addEventListener("click", () => {
    window.location.href = "index.html";
});

webname.addEventListener("click", () => {
    window.location.href = "index.html";
});