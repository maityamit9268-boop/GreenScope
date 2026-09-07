require("dotenv").config({ override: true });
const mongoose = require("mongoose");
const PopularPlant = require("./models/popularPlants");

mongoose.connect(process.env.MONGODB_URI)
    .then(() => {
        console.log("🔥 MONGOOSE CONNECTED!");
    })
    .catch((error) => {
        console.error("❌ MONGOOSE ERROR:");
        console.error("name:", error.name);
        console.error("message:", error.message);
    }); 

    const plants = [
    {
        plantId: "204705",
        name: "Aloe vera",
        scientificName: "Aloe vera",
        imageUrl: "https://bs.plantnet.org/image/o/170cc12d490078fc218c45d6ea2f76546b44d416"
    },
    {
        plantId: "62427",
        name: "Monstera deliciosa",
        scientificName: "Monstera deliciosa",
        imageUrl: "https://bs.plantnet.org/image/o/a3a043c163463e4cf1941e473a134700ed327d84"
    },
    {
        plantId: "82677",
        name: "Peace lily",
        scientificName: "Spathiphyllum wallisii",
        imageUrl: "https://bs.plantnet.org/image/o/75a1c264295a0f3ec1f613f397c249ecc4840d38"
    },
    {
        plantId: "205737",
        name: "Ribbon plant",
        scientificName: "Chlorophytum comosum",
        imageUrl: "https://bs.plantnet.org/image/o/b8a8307ca3ae5e12cf13458c88b343d951dbb0f4"
    },
    {
        plantId: "90353",
        name: "ZZ plant",
        scientificName: "Zamioculcas zamiifolia",
        imageUrl: "https://bs.plantnet.org/image/o/2f788bd359d4ec54db7480f40e7a7e03861f8a05"
    },
    {
        plantId: "260016",
        name: "Fragrant orchid",
        scientificName: "Gymnadenia conopsea",
        imageUrl: "https://bs.plantnet.org/image/o/735993928fedf2a12e5f825f355500c27f8d98d8"
    },
    {
        plantId: "55246",
        name: "Lavender",
        scientificName: "Lavandula angustifolia",
        imageUrl: "https://bs.plantnet.org/image/o/010ffc8860641c73888c8664743f1527d284f258"
    },
    {
        plantId: "252749",
        name: "Devil's-ivy",
        scientificName: "Epipremnum aureum",
        imageUrl: "https://bs.plantnet.org/image/o/5b26070f9c1e29609e0ff022a7411b9b02bb6c16"
    },
    {
        plantId: "21381",
        name: "Sunflower",
        scientificName: "Helianthus annuus",
        imageUrl: "https://bs.plantnet.org/image/o/e92bdbc5adc4e91cc0c5aa8e9f102833a28bc6e3"
    },
    {
        plantId: "20106",
        name: "African marigold",
        scientificName: "Tagetes erecta",
        imageUrl: "https://bs.plantnet.org/image/o/131ea9453e712152185915dc0a205272ebe15285"
    }
];

async function seedPlants() {
    try {
        for (const plant of plants) {
            await PopularPlant.updateOne(
                { plantId: plant.plantId },
                { $set: plant },
                { upsert: true }
            );
        }

        console.log("🌱 POPULAR PLANTS SEEDED!");
    } catch (error) {
        console.error("❌ SEEDING ERROR:", error);
    } finally {
        await mongoose.connection.close();
    }
}

seedPlants();