const mongoose = require("mongoose");

const popularPlantSchema = new mongoose.Schema({
    plantId: {
        type: String,
        required: true
    },

    name: {
        type: String,
        required: true
    },

    scientificName: {
        type: String,
        required: true
    },

    imageUrl: {
        type: String,
        required: true
    }
});

module.exports = mongoose.model("PopularPlant", popularPlantSchema);