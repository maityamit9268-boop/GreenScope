const plantContainer = document.getElementById("plant-container");
const params = new URLSearchParams(window.location.search);
const searchTerm = params.get("plant");

const applogo = document.getElementById("logo");
const webname = document.getElementById("webname");

const loader = document.getElementById("loader");
const aboutSection = document.getElementById("about-section");

aboutSection.style.display = "none";

getPlants(searchTerm);

async function getPlants(searchTerm) {
    loader.style.display = "block";

    try {
        const response = await fetch(
            `/plants?search=${encodeURIComponent(searchTerm)}`
        );
        const data = await response.json();
        if (data.error) {
            return;
        }

        const plants = data.data;

        if (plants.length === 0) {
            alert("No plants found");
            window.location.href = "index.html";
            return;
        }

        plants.forEach((plant) => {
            const card = createPlantCard(plant);
            plantContainer.appendChild(card);
        });

    } catch (error) {
        console.log(error);

    } finally {
        aboutSection.style.display = "block";
        loader.style.display = "none";
    }

    function createPlantCard(plant) {
        const imageURL = plant.image_url || "Images/default-plant.jpg";
        const card = document.createElement("div");
        card.classList.add("plant-card");
        card.innerHTML = `
            <img
                src="${imageURL}"
                alt="${plant.common_name || plant.scientific_name}"
                onerror="this.onerror=null; this.src='Images/default-plant.jpg'">

            <h3>${plant.common_name || "Unknown plant"}</h3>
            <p>${plant.scientific_name}</p> `;

        card.addEventListener("click", async () => {
            const email = localStorage.getItem("loggedInUser");
            const plantName = plant.common_name || plant.scientific_name;

            const historyPlant = {
                plantId: plant.id,
                name: plant.common_name,
                scientificName: plant.scientific_name,
                imageUrl: plant.image_url
            };

            if (email) {
                try {
                    await fetch("/history", {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },

                        body: JSON.stringify({
                            email,
                            plant: historyPlant
                        })
                    });

                } catch (error) {
                    console.error(
                        "Could not save search history:",
                        error
                    );
                }
            }

            window.location.href =
                `details.html?plant=${encodeURIComponent(plant.slug)}`;

        });

        return card;
    }

}

const searchButton2 = document.getElementById("search-btn");

 searchButton2.addEventListener("click", () => {
        const searchTerm = searchInput.value.trim();

        if (searchTerm.length === 0) {
            alert("Please enter a plant");
            return;
        }

        console.log("search button clicked");
        console.log("search term:", searchTerm);

        window.location.href = `search.html?plant=${encodeURIComponent(searchTerm)}`;

    });

    const searchInput2 = document.getElementById("plant-search");
    

    searchInput2.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
        event.preventDefault();
        searchButton2.click();
    }
});

applogo.addEventListener("click", () => {
    window.location.href = "index.html";
});

webname.addEventListener("click", () => {
    window.location.href = "index.html";
});