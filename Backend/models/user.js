const mongoose = require("mongoose");
const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },

    email: {
        type: String,
        required: true
    },

    password: {
        type: String,
        required: true
    },

    favorites: [{
       plantId: String,
       name: String,
       scientificName: String,
       imageUrl: String
    }],

    searchHistory: [{
       plantId: String,
       name: String,
       scientificName: String,
       imageUrl: String
    }]
       
});

module.exports = mongoose.model("User", userSchema);