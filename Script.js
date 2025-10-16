document.addEventListener("DOMContentLoaded", function () {
    // Check role
    if (localStorage.getItem('userRole') !== 'administrator') {
        window.location.href = 'login.html';
        return;
    }

    // Logout functionality
    document.getElementById('logout').addEventListener('click', function() {
        localStorage.removeItem('userRole');
        window.location.href = 'login.html';
    });
    
    // Function to parse storage value (handles cases like "17.00 GB + 18.47 GB")
    function parseStorageValue(storageStr) {
        if (typeof storageStr !== 'string') return parseFloat(storageStr) || 0;
        const parts = storageStr.split('+').map(part => parseFloat(part.trim().replace('GB', '')));
        return parts.reduce((sum, val) => sum + (isNaN(val) ? 0 : val), 0);
    }

    // Function to render the storage bar
    function renderStorageBar() {
        fetch("database/Storage.json")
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
    let moviesByYear = {};
    let allSeries = [];
    let currentlyHighlighted = null; // Track the currently highlighted title
    let autoDismissTimeout = null; // Track the auto-dismiss timeout

    // Function to close the popup with slide-out animation
    function closePopup(popup) {
        popup.classList.remove("slide-in");
        popup.classList.add("slide-out");
        setTimeout(() => {
            popup.style.display = "none";
            popup.innerHTML = "";
            popup.classList.remove("slide-out");
            // Remove highlight when closing
            if (currentlyHighlighted) {
                currentlyHighlighted.classList.remove("highlighted");
                currentlyHighlighted = null;
            }
        }, 300); // Match the CSS transition duration
    }

    // Function to render the series tables
    function renderSeriesTables(searchQuery = "") {
        const seriesTable = document.querySelector(".series");
        const miniSeriesTable = document.querySelector(".mini-series");
        const searchCountSeries = document.getElementById("searchCountSeries");

        // Clear existing rows except headers
        while (seriesTable.rows.length > 1) {
            seriesTable.deleteRow(1);
        }
        while (miniSeriesTable.rows.length > 1) {
            miniSeriesTable.deleteRow(1);
        }

        // Calculate matching series count
        let matchCount = 0;
        if (searchQuery) {
            matchCount = allSeries.filter(series => 
                series.Series.toLowerCase().includes(searchQuery.toLowerCase())
            ).length;
            searchCountSeries.style.display = "inline-block";
            searchCountSeries.innerHTML = `${matchCount} series found`;
        } else {
            searchCountSeries.style.display = "none";
            searchCountSeries.innerHTML = "";
        }

        // Populate series and mini-series tables
        allSeries.forEach(series => {
            const match = !searchQuery || series.Series.toLowerCase().includes(searchQuery.toLowerCase());
            if (match) {
                const row = (series.Category === "Series" ? seriesTable : miniSeriesTable).insertRow();
                const titleCell = row.insertCell(0);
                const seasonsCell = row.insertCell(1);
                const episodesCell = row.insertCell(2);
                const releaseCell = row.insertCell(3);
                const availabilityCell = row.insertCell(4);

                const color = searchQuery ? "red" : "black";
                const fontSize = searchQuery ? "14px" : "inherit";
                titleCell.innerHTML = `<span class="series-title" style="color: ${color}; font-size: ${fontSize}; cursor: pointer;" data-title="${series.Series}" data-release="${series.Release}" data-poster="${series.Poster || 'coming soon.jpg'}">${series.Series}</span>`;
                seasonsCell.innerHTML = series["No of Seasons"];
                episodesCell.innerHTML = series["Total Episodes"];
                releaseCell.innerHTML = series.Release;
                availabilityCell.innerHTML = series.Availability;
            }
        });

        // Add click event listeners to series titles
        document.querySelectorAll(".series-title").forEach(titleSpan => {
            titleSpan.addEventListener("click", (e) => {
                // Remove highlight from previously clicked title
                if (currentlyHighlighted) {
                    currentlyHighlighted.classList.remove("highlighted");
                }

                // Highlight the clicked title
                e.target.classList.add("highlighted");
                currentlyHighlighted = e.target;

                // Clear any existing timeout
                if (autoDismissTimeout) {
                    clearTimeout(autoDismissTimeout);
                }

                const popup = document.getElementById("moviePopup");
                const { title, release, poster } = e.target.dataset;
                popup.innerHTML = `
                    <button class="close-btn">×</button>
                    <h3>${title}</h3>
                    <img src="posters/${poster}" alt="${title} poster" style="max-width: 200px; height: auto;" onerror="this.src='coming soon.jpg'">
                    <p>Release: ${release}</p>
                    <a href="#" class="download-btn">Download</a>
                `;
                popup.style.display = "block";
                popup.classList.remove("slide-in", "slide-out"); // Reset animations
                void popup.offsetWidth; // Trigger reflow for animation restart
                popup.classList.add("slide-in"); // Start slide-in animation

                // Set auto-dismiss timeout
                autoDismissTimeout = setTimeout(() => {
                    closePopup(popup);
                    autoDismissTimeout = null;
                }, 5000); // 5 seconds

                // Add close button functionality
                const closeBtn = popup.querySelector(".close-btn");
                if (closeBtn) {
                    closeBtn.addEventListener("click", () => {
                        clearTimeout(autoDismissTimeout); // Clear timeout on manual close
                        autoDismissTimeout = null;
                        closePopup(popup);
                    });
                }
            });
        });
    }

    // Function to render the movie table
    function renderMovieTable(searchQuery = "") {
        const table = document.querySelector(".movies");
        const searchCountMovies = document.getElementById("searchCountMovies");
        const popup = document.getElementById("moviePopup");

        // Clear existing rows except the header rows
        while (table.rows.length > 3) {
            table.deleteRow(3);
        }

        // Clear any existing timeout
        if (autoDismissTimeout) {
            clearTimeout(autoDismissTimeout);
            autoDismissTimeout = null;
        }

        // Calculate matching movies count
        let matchCount = 0;
        if (searchQuery) {
            matchCount = allMovies.filter(movie => 
                movie.Title.toLowerCase().includes(searchQuery.toLowerCase())
            ).length;
            searchCountMovies.style.display = "inline-block";
            searchCountMovies.innerHTML = `${matchCount} movie${matchCount !== 1 ? 's' : ''} found |`;
        } else {
            searchCountMovies.style.display = "none";
            searchCountMovies.innerHTML = "";
        }

        // Filter movies by search query
        const filteredMovies = searchQuery 
            ? allMovies.filter(movie => movie.Title.toLowerCase().includes(searchQuery.toLowerCase()))
            : allMovies;

        // Group filtered movies by year and category
        const filteredMoviesByYear = {};
        filteredMovies.forEach(movie => {
            const year = movie.Year;
            const category = movie.Category;
            if (!filteredMoviesByYear[year]) {
                filteredMoviesByYear[year] = { 
                    Animation: [], English: [], French: [], Hindi: [], 
                    Kannada: [], Malayalam: [], Sinhala: [], Tamil: [], Telugu: []
                };
            }
            filteredMoviesByYear[year][category].push(movie.Title);
        });

        // Sort years in descending order
        const sortedYears = Object.keys(filteredMoviesByYear).sort((a, b) => b - a);

        // Generate table rows
        sortedYears.forEach(year => {
            const row = table.insertRow();
            const yearCell = row.insertCell(0);
            const animationCell = row.insertCell(1);
            const englishCell = row.insertCell(2);
            const frenchCell = row.insertCell(3);
            const hindiCell = row.insertCell(4);
            const kannadaCell = row.insertCell(5);
            const malayalamCell = row.insertCell(6);
            const sinhalaCell = row.insertCell(7);
            const tamilCell = row.insertCell(8);
            const teluguCell = row.insertCell(9);

            // Set year
            yearCell.innerHTML = year;
            yearCell.style.fontWeight = "bold";
            yearCell.style.textAlign = "center";
            yearCell.style.backgroundColor = "lightgray";
            yearCell.style.verticalAlign = "middle";
            yearCell.style.fontSize = "13px";

            // Map languages to their respective cells
            const cells = {
                Animation: animationCell,
                English: englishCell,
                French: frenchCell,
                Hindi: hindiCell,
                Kannada: kannadaCell,
                Malayalam: malayalamCell,
                Sinhala: sinhalaCell,
                Tamil: tamilCell,
                Telugu: teluguCell
            };

            // Populate cells for each language
            Object.keys(cells).forEach(lang => {
                const movies = filteredMoviesByYear[year][lang];
                if (movies.length > 0) {
                    const formattedMovies = movies.map(title => {
                        const color = searchQuery ? "red" : "black";
                        const fontSize = searchQuery ? "14px" : "inherit";
                        const movieData = allMovies.find(m => m.Title === title && m.Year == year);
                        const poster = movieData.Poster || "coming soon.jpg";
                        const downloadLink = movieData.DownloadLink || "#";
                        return `<span class="movie-title" style="color: ${color}; font-size: ${fontSize}; cursor: pointer;" data-title="${title}" data-year="${year}" data-poster="${poster}" data-download="${downloadLink}">${title} [${year}]</span>`;
                    }).join("<br>");
                    cells[lang].innerHTML = formattedMovies;
                } else {
                    cells[lang].innerHTML = "";
                }
            });
        });

        // Add click event listeners to movie titles
        document.querySelectorAll(".movie-title").forEach(titleSpan => {
            titleSpan.addEventListener("click", (e) => {
                // Remove highlight from previously clicked title
                if (currentlyHighlighted) {
                    currentlyHighlighted.classList.remove("highlighted");
                }

                // Highlight the clicked title
                e.target.classList.add("highlighted");
                currentlyHighlighted = e.target;

                // Clear any existing timeout
                if (autoDismissTimeout) {
                    clearTimeout(autoDismissTimeout);
                }

                const { title, year, poster, download } = e.target.dataset;
                popup.innerHTML = `
                    <button class="close-btn">×</button>
                    <h3>${title}</h3>
                    <img src="posters/${poster}" alt="${title} poster" style="max-width: 200px; height: auto;" onerror="this.src='coming soon.jpg'">
                    <p>Year: ${year}</p>
                    <a href="${download}" class="download-btn">Download</a>
                `;
                popup.style.display = "block";
                popup.classList.remove("slide-in", "slide-out"); // Reset animations
                void popup.offsetWidth; // Trigger reflow for animation restart
                popup.classList.add("slide-in"); // Start slide-in animation

                // Set auto-dismiss timeout
                autoDismissTimeout = setTimeout(() => {
                    closePopup(popup);
                    autoDismissTimeout = null;
                }, 5000); // 5 seconds

                // Add close button functionality
                const closeBtn = popup.querySelector(".close-btn");
                if (closeBtn) {
                    closeBtn.addEventListener("click", () => {
                        clearTimeout(autoDismissTimeout); // Clear timeout on manual close
                        autoDismissTimeout = null;
                        closePopup(popup);
                    });
                }
            });
        });

        // Update counts in the header
        const counts = {
            Animation: allMovies.filter(movie => movie.Category === "Animation").length,
            English: allMovies.filter(movie => movie.Category === "English").length,
            French: allMovies.filter(movie => movie.Category === "French").length,
            Hindi: allMovies.filter(movie => movie.Category === "Hindi").length,
            Kannada: allMovies.filter(movie => movie.Category === "Kannada").length,
            Malayalam: allMovies.filter(movie => movie.Category === "Malayalam").length,
            Sinhala: allMovies.filter(movie => movie.Category === "Sinhala").length,
            Tamil: allMovies.filter(movie => movie.Category === "Tamil").length,
            Telugu: allMovies.filter(movie => movie.Category === "Telugu").length
        };

        // Update the header cells with counts
        const headerCells = {
            Animation: table.rows[1].cells[1],
            English: table.rows[1].cells[2],
            French: table.rows[1].cells[3],
            Hindi: table.rows[1].cells[4],
            Kannada: table.rows[1].cells[5],
            Malayalam: table.rows[1].cells[6],
            Sinhala: table.rows[1].cells[7],
            Tamil: table.rows[1].cells[8],
            Telugu: table.rows[1].cells[9]
        };

        Object.keys(headerCells).forEach(lang => {
            headerCells[lang].innerHTML = `${counts[lang]}`;
        });

        // Calculate and display the total movie count
        const totalMovies = Object.values(counts).reduce((sum, count) => sum + count, 0);
        const totalMoviesSpan = document.getElementById("totalmoviescount");
        totalMoviesSpan.textContent = `Movies (Total: ${totalMovies})`;
    }

    // Fetch the TV series JSON data
    fetch("database/tv_series.json")
        .then(response => response.json())
        .then(data => {
            allSeries = data; // Store the series data
            renderSeriesTables();
        })
        .catch(error => console.error("Error fetching series JSON:", error));

    // Fetch the movies JSON data
    fetch("database/movies_db.json")
        .then(response => response.json())
        .then(data => {
            allMovies = data; // Store the movie data
            // Group movies by year and category for initial render
            moviesByYear = {};
            data.forEach(movie => {
                const year = movie.Year;
                const category = movie.Category;
                if (!moviesByYear[year]) {
                    moviesByYear[year] = { 
                        Animation: [], English: [], French: [], Hindi: [], 
                        Kannada: [], Malayalam: [], Sinhala: [], Tamil: [], Telugu: []
                    };
                }
                moviesByYear[year][category].push(movie.Title);
            });

            // Initial render of movie table
            renderMovieTable();

            // Add search bar functionality
            const searchBar = document.getElementById("searchBar");
            searchBar.addEventListener("input", () => {
                const query = searchBar.value;
                renderMovieTable(query);
                renderSeriesTables(query);
            });
        })
        .catch(error => console.error("Error fetching movies JSON:", error));
});