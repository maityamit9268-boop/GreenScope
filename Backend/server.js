require("dotenv").config({ override: true });
const mongoose = require("mongoose");

const perenualKey = process.env.PERENUAL_API_KEY;
const plantnetKey = process.env.PLANTNET_API_KEY;
const trefleToken = process.env.TREFLE_TOKEN;

const path = require("path");
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const bcrypt = require("bcrypt");
const upload = multer({ dest: path.join(__dirname, "uploads") });
const app = express();
const User = require("./models/user");
const PopularPlant = require("./models/popularPlants");
const fs = require("fs");

let apiCalls = 0;

app.use(express.static(path.join(__dirname, "../Frontend")));
app.use(cors());
app.use(express.json());

mongoose.connect(process.env.MONGODB_URI)
    .then(() => {
        console.log("🔥 MONGOOSE CONNECTED!");
    })
    .catch((error) => {
        console.error("❌ MONGOOSE ERROR:");
        console.error("name:", error.name);
        console.error("message:", error.message);
    });

const PORT = process.env.PORT || 5000;

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
});

const plantEnrichment = JSON.parse(
    fs.readFileSync(
        path.join(__dirname, "../Frontend/data/plant-enrichment.json"),
        "utf8"
    )
);

// ===============================
// PLANT SEARCH HELPERS
// ===============================

function normalizePlantName(name) {
    return String(name || "")
        .toLowerCase()
        .trim()
        .replace(/\s+/g, " ");
}

function findLocalPlant(searchTerm) {

    const normalizedSearch = normalizePlantName(searchTerm);

    for (const scientificName in plantEnrichment) {

        const plant = plantEnrichment[scientificName];

        const possibleNames = [
            scientificName,
            plant.common_name,
            ...(plant.search_aliases || [])
        ];

        const matched = possibleNames.some(name =>
            normalizePlantName(name) === normalizedSearch
        );

        if (matched) {
            return {
                scientificName,
                plant
            };
        }
    }

    return null;
}

app.get("/plants", async (req, res) => {

    const searchTerm = req.query.search;

    console.log("Backend received:", searchTerm);

    try {

        // Check our local dataset first
        const localMatch = findLocalPlant(searchTerm);

        // Decide what to search on Trefle
        const trefleSearchTerm = localMatch
            ? localMatch.scientificName
            : searchTerm;

        apiCalls++;

        console.log("Trefle API calls:", apiCalls);

        const response = await fetch(
            `https://trefle.io/api/v1/species/search?q=${encodeURIComponent(trefleSearchTerm)}&token=${trefleToken}`
        );

        if (!response.ok) {

            console.log(
                "Trefle search request failed:",
                response.status
            );

            return res.status(response.status).json({
                error: true,
                message: "Could not search plants"
            });
        }

        const data = await response.json();

        let plants = data.data || [];

        // If we matched a local plant,
        // retain only the exact scientific-name match
        if (localMatch) {

            plants = plants.filter(plant =>
                normalizePlantName(plant.scientific_name) ===
                normalizePlantName(localMatch.scientificName)
            );

        }

        // Attach curated common names to matching results
        plants = plants.map(plant => {
            const enrichment = plantEnrichment[plant.scientific_name];

            if (enrichment) {
                return {
                    ...plant,
                    common_name: enrichment.common_name || plant.common_name,
                    image_url: plant.image_url || enrichment.image_url
                };
            }

            return plant;
        });

        res.json({
            ...data,
            data: plants
        });

    } catch (error) {

        console.log("Plant search error:", error);

        res.status(500).json({
            error: true,
            message: "Error fetching plants"
        });
    }
});

app.get("/plants/:id", async (req, res) => {
    const plantSlug = req.params.id;
    console.log("Backend received plant slug:", plantSlug);

    try {

        apiCalls++;
        console.log("Trefle API calls:", apiCalls);

        const response = await fetch(
            `https://trefle.io/api/v1/species/${encodeURIComponent(plantSlug)}?token=${trefleToken}`
        );

        if (!response.ok) {

            console.log(
                "Trefle details request failed:",
                response.status
            );

            return res.status(response.status).json({
                error: true,
                message: "Detailed plant information not available"
            });
        }

        const data = await response.json();
        console.log("Trefle plant details:", data);
        res.json(data);

    } catch (error) {
        console.log("Trefle details error:", error);
        res.status(500).json({
            error: true,
            message: "Could not fetch plant detailed information"
        });
    }
});

app.get("/explore", async (req, res) => {
    try {
        apiCalls++;
        console.log("Trefle API calls:", apiCalls);

        const page = Math.floor(Math.random() * 10) + 1;

        const response = await fetch(
            `https://trefle.io/api/v1/species?page=${page}&token=${trefleToken}`
        );

        if (!response.ok) {
            console.log("Trefle explore request failed:", response.status);

            return res.status(response.status).json({
                error: true,
                message: "Could not load explore plants"
            });
        }

        const data = await response.json();
        console.log("Trefle explore results:", data);
        res.json(data);

    } catch (error) {
        console.error("Explore error:", error);

        res.status(500).json({
            error: true,
            message: "Could not load explore plants"
        });
    }
});

app.post("/identify", upload.single("image"), async (req, res) => {

    try {

        console.log("Image identification request received:");
        console.log(req.file);

        // Make sure an image was uploaded
        if (!req.file) {
            return res.status(400).json({
                error: "No image uploaded"
            });
        }

        // -----------------------------
        // 1. SEND IMAGE TO PLANTNET
        // -----------------------------

        const form = new FormData();

        const image = await fs.promises.readFile(req.file.path);

        const blob = new Blob([image], {
            type: req.file.mimetype
        });

        form.append(
            "images",
            blob,
            req.file.originalname
        );

        const plantNetUrl =
            `https://my-api.plantnet.org/v2/identify/all?api-key=${plantnetKey}`;

        const response = await fetch(
            plantNetUrl,
            {
                method: "POST",
                body: form,
                signal: AbortSignal.timeout(30000)
            }
        );

        const data = await response.json();

        if (!data.results || data.results.length === 0) {
            return res.status(404).json({
                error: "Image could not be identified as a plant, please try another image"
            })
        }
        const confidence = data.results[0].score;
        console.log("plantnet confidence:", data.results?.[0].score);

        if (confidence < 0.30) {
            console.log("Confidence level is too low");

            return res.status(400).json({
                error: "Plant could not be identified"
            });
        }

        // -----------------------------
        // 2. CHECK PLANTNET RESULT
        // -----------------------------

        if (
            !response.ok ||
            !data.results ||
            data.results.length === 0
        ) {

            console.log(
                "PlantNet could not identify the image."
            );

            return res.status(404).json({
                error: "Plant could not be identified"
            });
        }

        // -----------------------------
        // 3. GET PLANTNET IDENTIFICATION
        // -----------------------------

        const species =
            data.results[0].species;

        const scientificName =
            species.scientificNameWithoutAuthor;

        const commonName =
            species.commonNames?.[0] ||
            scientificName;

        console.log(
            "PlantNet identified:",
            scientificName
        );

        console.log(
            "PlantNet common name:",
            commonName
        );

        // -----------------------------
        // 4. SEARCH TREFLE
        // -----------------------------

        const trefleResponse = await fetch(
            `https://trefle.io/api/v1/species/search?q=${encodeURIComponent(scientificName)}&token=${trefleToken}`
        );

        if (!trefleResponse.ok) {

            console.log(
                "Trefle search failed:",
                trefleResponse.status
            );

            return res.status(502).json({
                error: "Could not find plant information"
            });
        }

        const trefleData =
            await trefleResponse.json();

        // -----------------------------
        // 5. CHECK TREFLE RESULT
        // -----------------------------

        if (
            !trefleData.data ||
            trefleData.data.length === 0
        ) {

            console.log(
                "Trefle has no result for:",
                scientificName
            );

            return res.status(404).json({
                error: "Plant information not found"
            });
        }

        // -----------------------------
        // 6. SELECT TREFLE PLANT
        // -----------------------------

        const treflePlant =
            trefleData.data[0];

        console.log(
            "Trefle plant found:",
            treflePlant
        );

        // -----------------------------
        // 7. RETURN IDENTIFICATION
        // -----------------------------

        res.json({

            identified: true,

            plantName:
                treflePlant?.common_name ||
                commonName,

            scientificName:
                treflePlant.scientific_name,

            slug:
                treflePlant?.slug || null,

            trefle: treflePlant

        });


    } catch (error) {

        console.error(
            "Identification error:",
            error
        );

        res.status(500).json({
            error: "Identification failed"
        });
    }
});

app.post("/register", async (req, res) => {
    try {
        console.log("Reg data recieved", req.body);
        const { name, email, password } = req.body;
        const existingUser = await User.findOne({ email: email });

        if (existingUser) {
            return
            res.status(400).json({
                message: "Email already registered"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = new User({
            name: name,
            email: email,
            password: hashedPassword
        });


        await newUser.save();

        console.log("USER SAVED:", newUser.email);
        console.log("DATABASE:", mongoose.connection.name);
        console.log("USER COLLECTION:", User.collection.name);
        console.log("TOTAL USERS:", await User.countDocuments());

        res.status(201).json({
            message: "Registration successful"
        });

    } catch (error) {
        console.error("Registration error:", error);
        res.status(500).json({
            message: " server error"
        });
    }

});

app.post("/login", async (req, res) => {
    try {
        console.log("Login data received:", req.body);

        const { email, password } = req.body;

        const user = await User.findOne({ email: email });

        if (!user) {
            return res.status(400).json({
                message: "Invalid email or password"
            });
        }

        const passwordMatch = await bcrypt.compare(password, user.password);

        if (!passwordMatch) {
            return res.status(400).json({
                message: "Invalid email or password"
            });
        }

        res.json({
            message: "Login successful",
            email: user.email
        });

    } catch (error) {
        console.error("Login error:", error);

        res.status(500).json({
            message: "Login failed"
        });
    }
});

// Add a plant to favorites
app.post("/favorites", async (req, res) => {
    try {
        const { email, plant } = req.body;

        const user = await User.findOne({ email });

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        const normalizedPlant = {
            ...plant,
            plantId: String(plant.plantId)
        };

        const alreadySaved = user.favorites.some(
            fav => String(fav.plantId) === normalizedPlant.plantId
        );

        if (!alreadySaved) {
            user.favorites.push(normalizedPlant);
            await user.save();
        }

        res.json({
            message: "Plant added to favorites",
            favorites: user.favorites
        });

    } catch (error) {
        console.error("Favorite error:", error);

        res.status(500).json({
            message: "Could not add favorite"
        });
    }
});


// Remove a plant from favorites
app.delete("/favorites", async (req, res) => {
    try {
        const { email, plantId } = req.body;
        const normalizedPlantId = String(plantId);

        const user = await User.findOne({ email });

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        user.favorites = user.favorites.filter(
            plant => String(plant.plantId) !== normalizedPlantId
        );

        await user.save();

        res.json({
            message: "Plant removed from favorites",
            favorites: user.favorites
        });

    } catch (error) {
        console.error("Favorite removal error:", error);

        res.status(500).json({
            message: "Could not remove favorite"
        });
    }
});


// Get user's favorites
app.get("/favorites/:email", async (req, res) => {
    try {
        const user = await User.findOne({
            email: req.params.email
        });

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.json({
            favorites: user.favorites
        });

    } catch (error) {
        console.error("Favorite fetch error:", error);

        res.status(500).json({
            message: "Could not fetch favorites"
        });
    }
});

// Save a plant to search history
app.post("/history", async (req, res) => {
    try {
        console.log("search history:", req.body);
        const { email, plant } = req.body;

        const user = await User.findOne({ email });

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        user.searchHistory.push(plant);

        await user.save();

        res.json({
            message: "Plant added to search history",
            searchHistory: user.searchHistory
        });

    } catch (error) {
        console.error("Search history error:", error);

        res.status(500).json({
            message: "Could not save search history"
        });
    }
});

app.get("/history", async (req, res) => {
    try {
        const { email } = req.query;
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.json({
            searchHistory: user.searchHistory
        });

    } catch (error) {
        console.error("History fetch error:", error);
        res.status(500).json({
            message: "Could not fetch search history"
        });
    }
});

app.get("/popular-plants", async (req, res) => {
    try {
        const plants = await PopularPlant.find();

        res.json(plants);

    } catch (error) {
        console.error("Could not load popular plants", error);

        res.status(500).json({
            message: "Could not load popular plants"
        });
    }
});