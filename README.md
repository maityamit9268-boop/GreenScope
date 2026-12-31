#GreenScope

**Discover plants, explore their details, and identify them from
images.**

GreenScope is a plant discovery web application that helps users search
for plants, explore botanical information, and identify plants by
uploading an image. It combines a responsive frontend with a
Node.js/Express backend, MongoDB for user-related data, and external
plant APIs.

```{=html}
<p align="center">
```
`<a href="https://greenscope-8zmh.onrender.com">`{=html}Live
Demo`</a>`{=html} ·
`<a href="https://github.com/maityamit9268-boop/GreenScope">`{=html}GitHub
Repository`</a>`{=html}
```{=html}
</p>
```

------------------------------------------------------------------------

##  Features

-   **Plant search:** Search by common or scientific name.
-   **Plant details:** Explore available botanical information and plant
    characteristics.
-   **Image-based identification:** Upload a plant image and use the
    Pl@ntNet API to identify it.
-   **Explore plants:** Browse a curated collection of popular plants.
-   **User authentication:** Register and log in.
-   **Favourites:** Save plants for later.
-   **Search history:** Revisit previously searched plants.
-   **Local plant enrichment:** Supplement API responses with curated
    information when available.
-   **Nursery link:** Navigate to NurseryLive to explore plant listings.

##  Tech Stack

  Area                   Technologies
  ---------------------- -----------------------
  Frontend               HTML, CSS, JavaScript
  Backend                Node.js, Express.js
  Database               MongoDB, Mongoose
  Plant data             Trefle API
  Image identification   Pl@ntNet API
  Authentication         bcrypt
  File uploads           Multer
  Deployment             Render

##  APIs

-   **Trefle API** -- Retrieves plant data and details.
-   **Pl@ntNet API** -- Provides image-based plant identification.

API credentials are stored as environment variables and should never be
committed to the repository.

##  Project Structure

``` text
GreenScope/
├── Backend/
│   ├── models/
│   │   ├── user.js
│   │   └── popularPlants.js
│   ├── server.js
│   └── seedPopularPlants.js
│
├── Frontend/
│   ├── css/
│   ├── Images/
│   ├── JavaScript/
│   │   ├── app.js
│   │   ├── details.js
│   │   └── search.js
│   ├── data/
│   │   └── plant-enrichment.json
│   ├── index.html
│   ├── search.html
│   ├── details.html
│   ├── explore.html
│   └── favourites.html
│
└── .gitignore
```

*This is a simplified overview of the main application files. The
repository contains additional pages, stylesheets, scripts, and assets.*

##  Run Locally

### 1. Clone the repository

``` bash
git clone https://github.com/maityamit9268-boop/GreenScope.git
cd GreenScope
```

### 2. Install backend dependencies

``` bash
cd Backend
npm install
```

### 3. Configure environment variables

Create a `.env` file inside the `Backend` directory:

``` env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
PLANTNET_API_KEY=your_plantnet_api_key
TREFLE_TOKEN=your_trefle_api_token
```

Use your own credentials. Never publish actual API keys or database
connection strings.

### 4. Start the backend

``` bash
node server.js
```

The backend should start on the configured port (5000 if `PORT` is not
set).

### 5. Open the frontend

Open `Frontend/index.html` using a local development server, such as the
VS Code Live Server extension.

> **Note:** The frontend and backend must be configured to communicate
> with each other. If the frontend uses a different origin or port, make
> sure the backend's CORS configuration and API request URLs match your
> local setup.

##  Environment Variables

  Variable             Purpose
  -------------------- ---------------------------------------
  `PORT`               Port used by the Express server
  `MONGODB_URI`        MongoDB connection string
  `PLANTNET_API_KEY`   Pl@ntNet image identification API key
  `TREFLE_TOKEN`       Trefle API token

##  Live Demo

**https://greenscope-8zmh.onrender.com**

GreenScope is hosted on Render. On a free hosting plan, the service may
take a little time to respond after being idle.

##  Author

**Amit**

-   GitHub: [@maityamit9268-boop](https://github.com/maityamit9268-boop)

------------------------------------------------------------------------

```{=html}
<p align="center">
```
Made with 🌱 and a lot of debugging.
```{=html}
</p>
```

## Screenshots

### Homepage
![Homepage](screenshots/homepage.png)

### Plant Search
![Search Results](screenshots/search-result.png)

### Plant Details
![Plant Details](screenshots/plant-details.png)

### Explore
![Explore](screenshots/explore.png)

### Favourites
![Favourites](screenshots/favorites.png)

### Plant Identification
![Plant Identification](screenshots/plant-identification.png)

### Identification Results
![Identification Results](screenshots/identification-result.png)