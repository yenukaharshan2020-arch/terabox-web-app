// Updated mobile/script.js
document.addEventListener("DOMContentLoaded", function () {
    // Check role
    if (localStorage.getItem('userRole') !== 'user') {
        window.location.href = '../login.html';
        return;
    }

    // Logout functionality
    document.getElementById('logout').addEventListener('click', function() {
        localStorage.removeItem('userRole');
        window.location.href = '../login.html';
    });

    // Function to parse storage value (handles cases like "17.00 GB + 18.47 GB")
    function parseStorageValue(storageStr) {
        if (typeof storageStr !== 'string') return parseFloat(storageStr) || 0;
        const parts = storageStr.split('+').map(part => parseFloat(part.trim().replace('GB', '')));
        return parts.reduce((sum, val) => sum + (isNaN(val) ? 0 : val), 0);
    }

    // Function to render the storage bar
    function renderStorageBar() {
        fetch("../database/Storage.json")
        .then(response => response.json())
        .then(data => {
            const totalCapacity = 1024; // 1 TB in GB
            let moviesStorage = 0;
            let seriesStorage = 0;
            let othersStorage = 0;

            // Calculate storage for each category
            data.forEach(item => {
                const storageValue = parseStorageValue(item.Storage);
                if (item.Category.includes("Movies")) {
                    moviesStorage += storageValue;
                } else if (item.Category.includes("Tv Series")) {
                    seriesStorage += storageValue;
                } else if (item.Category.includes("Others")) {
                    othersStorage += storageValue;
                }
            });

            const totalUsed = moviesStorage + seriesStorage + othersStorage;
            const freeStorage = totalCapacity - totalUsed;

            // Calculate percentages for the bar
            const moviesPercent = (moviesStorage / totalCapacity) * 100;
            const seriesPercent = (seriesStorage / totalCapacity) * 100;
            const othersPercent = (othersStorage / totalCapacity) * 100;
            const freePercent = (freeStorage / totalCapacity) * 100;

            // Update bar segments
            document.getElementById("moviesBar").style.width = `${moviesPercent}%`;
            document.getElementById("seriesBar").style.width = `${seriesPercent}%`;
            document.getElementById("othersBar").style.width = `${othersPercent}%`;
            document.getElementById("freeBar").style.width = `${freePercent}%`;

            // Update labels
            document.getElementById("moviesLabel").innerHTML = `Movies: ${moviesStorage.toFixed(2)} GB`;
            document.getElementById("seriesLabel").innerHTML = `Tv Series: ${seriesStorage.toFixed(2)} GB`;
            document.getElementById("othersLabel").innerHTML = `Others: ${othersStorage.toFixed(2)} GB`;
            document.getElementById("freeLabel").innerHTML = `Free: ${freeStorage.toFixed(2)} GB`;
            document.getElementById("totalStorageLabel").innerHTML = `Total Used: ${totalUsed.toFixed(2)} GB / ${totalCapacity} GB`;
        })
        .catch(error => console.error("Error fetching storage JSON:", error));
    }

    // Call the renderStorageBar function
    renderStorageBar();

    // Store the original movie and series data for filtering
    let allMovies = [];
    let allSeries = [];

    // Fetch the TV series JSON data
    fetch("../database/tv_series.json")
        .then(response => response.json())
        .then(data => {
            allSeries = data; // Store the series data
        })
        .catch(error => console.error("Error fetching series JSON:", error));

    // Fetch the movies JSON data
    fetch("../database/movies_db.json")
        .then(response => response.json())
        .then(data => {
            allMovies = data; // Store the movie data
        })
        .catch(error => console.error("Error fetching movies JSON:", error));

    // Add search bar functionality
    const searchBar = document.getElementById("searchBar");
    const storageBar = document.getElementById("storageBar");
    const results = document.getElementById("results");
    const searchCount = document.getElementById("searchCount");

    searchBar.addEventListener("input", () => {
        const query = searchBar.value.trim().toLowerCase();
        if (!query) {
            storageBar.style.display = 'block';
            results.style.display = 'none';
            searchCount.innerHTML = '';
        } else {
            storageBar.style.display = 'none';
            results.style.display = 'flex';
            // Filter movies and series
            const filteredMovies = allMovies.filter(movie => movie.Title.toLowerCase().includes(query));
            const filteredSeries = allSeries.filter(series => series.Series.toLowerCase().includes(query));
            const movieCount = filteredMovies.length;
            const seriesCount = filteredSeries.length;
            searchCount.innerHTML = `${movieCount} movie${movieCount !== 1 ? 's' : ''} and ${seriesCount} series found`;

            // Clear previous results
            results.innerHTML = '';

            // Add movie cards
            filteredMovies.forEach(movie => {
                const card = document.createElement('div');
                card.classList.add('card');
                card.innerHTML = `
                    <img src="../posters/${movie.Poster || 'coming soon.jpg'}" alt="${movie.Title}" onerror="this.src='../coming soon.jpg'">
                    <h3>${movie.Title}</h3>
                    <p>Year: ${movie.Year}</p>
                    <p>Category: ${movie.Category}</p>
                `;
                results.appendChild(card);
            });

            // Add series cards
            filteredSeries.forEach(series => {
                const card = document.createElement('div');
                card.classList.add('card');
                card.innerHTML = `
                    <img src="../posters/${series.Poster || 'coming soon.jpg'}" alt="${series.Series}" onerror="this.src='../coming soon.jpg'">
                    <h3>${series.Series}</h3>
                    <p>Release: ${series.Release}</p>
                    <p>Category: ${series.Category === 'Series' ? 'Tv Series' : 'Mini Series'}</p>
                `;
                results.appendChild(card);
            });
        }
    });
});