// STEP 1: Get references to HTML elements
// We use getElementById to find elements in our HTML page
const searchInput = document.getElementById('searchInput');
const locationInput = document.getElementById('locationInput');
const searchBtn = document.getElementById('searchBtn');
const loading = document.getElementById('loading');
const errorMessage = document.getElementById('errorMessage');
const results = document.getElementById('results');

// Filter elements
const filterSection = document.getElementById('filterSection');
const jobTypeFilter = document.getElementById('jobTypeFilter');
const experienceFilter = document.getElementById('experienceFilter');
const datePostedFilter = document.getElementById('datePostedFilter');

// Favorites elements
const toggleFavoritesBtn = document.getElementById('toggleFavoritesBtn');
const closeFavoritesBtn = document.getElementById('closeFavoritesBtn');
const favoritesSection = document.getElementById('favoritesSection');
const favoritesList = document.getElementById('favoritesList');
const favCount = document.getElementById('favCount');

// STEP 2: Add event listener to search button
// When button is clicked, run the searchJobs function
searchBtn.addEventListener('click', searchJobs);

// Allow pressing Enter key in search inputs to trigger search
searchInput.addEventListener('keypress', function(event) {
    if (event.key === 'Enter') {
        searchJobs();
    }
});

locationInput.addEventListener('keypress', function(event) {
    if (event.key === 'Enter') {
        searchJobs();
    }
});

// Add event listeners for favorites
toggleFavoritesBtn.addEventListener('click', toggleFavorites);
closeFavoritesBtn.addEventListener('click', closeFavorites);

// Update favorite count on page load
updateFavoriteCount();

// STEP 3: Main function to search for jobs
function searchJobs() {
    // Get the text user typed in the search box
    const jobQuery = searchInput.value.trim();
    const location = locationInput.value.trim();
    
    // Check if user entered something
    if (jobQuery === '') {
        showError('Please enter a job title to search');
        return;
    }
    
    // Show loading spinner, hide error and results
    showLoading();
    hideError();
    hideResults();
    
    // Call the API to get jobs
    fetchJobs(jobQuery, location);
}

// STEP 4: Function to call the JSearch API
function fetchJobs(jobQuery, location) {
    // Build the search query
    let searchQuery = jobQuery;
    if (location !== '') {
        searchQuery = searchQuery + ' in ' + location;
    }
    
    // Create the API URL with base parameters
    let apiUrl = API_CONFIG.jsearch.baseUrl + '?query=' + encodeURIComponent(searchQuery) + '&num_pages=1';
    
    // Add filter parameters to the API URL
    // Get selected job type
    const selectedJobType = jobTypeFilter.value;
    if (selectedJobType !== '') {
        apiUrl = apiUrl + '&employment_types=' + selectedJobType;
    }
    
    // Get experience level filter
    // Note: JSearch API doesn't have a direct experience filter parameter
    // So we'll add it to the search query instead
    const selectedExperience = experienceFilter.value;
    if (selectedExperience !== '') {
        // Add experience keywords to search query
        const experienceKeywords = {
            'entry_level': ' entry level junior',
            'mid_level': ' mid level intermediate',
            'senior_level': ' senior lead',
            'executive': ' executive director manager'
        };
        searchQuery = searchQuery + experienceKeywords[selectedExperience];
        // Update the query parameter in URL
        apiUrl = API_CONFIG.jsearch.baseUrl + '?query=' + encodeURIComponent(searchQuery) + '&num_pages=1';
        // Re-add job type if it was set
        if (selectedJobType !== '') {
            apiUrl = apiUrl + '&employment_types=' + selectedJobType;
        }
    }
    
    // Get date posted filter
    const selectedDatePosted = datePostedFilter.value;
    if (selectedDatePosted !== 'all') {
        apiUrl = apiUrl + '&date_posted=' + selectedDatePosted;
    }
    
    console.log('API URL:', apiUrl); // For debugging - check browser console
    
    // Set up the headers (needed for RapidAPI)
    const headers = {
        'X-RapidAPI-Key': API_CONFIG.jsearch.apiKey,
        'X-RapidAPI-Host': 'jsearch.p.rapidapi.com'
    };
    
    // Make the API request using fetch
    fetch(apiUrl, {
        method: 'GET',
        headers: headers
    })
    .then(function(response) {
        // Check if the response is successful
        if (!response.ok) {
            throw new Error('API request failed');
        }
        // Convert response to JSON
        return response.json();
    })
    .then(function(data) {
        // Hide loading spinner
        hideLoading();
        
        // Check if we got any jobs
        if (data.data && data.data.length > 0) {
            // Display the jobs
            displayJobs(data.data);
        } else {
            showNoResults();
        }
    })
    .catch(function(error) {
        // If something went wrong, show error message
        hideLoading();
        showError('Failed to fetch jobs. Please try again.');
        console.error('Error:', error);
    });
}

// STEP 5: Function to display jobs on the page
function displayJobs(jobs) {
    // Clear previous results
    results.innerHTML = '';
    
    // Loop through each job and create a card
    jobs.forEach(function(job) {
        // Create a new div element for the job card
        const jobCard = document.createElement('div');
        jobCard.className = 'job-card';
        
        // Get job details (with fallback values if data is missing)
        const title = job.job_title || 'No title';
        const company = job.employer_name || 'Company not specified';
        const location = job.job_city && job.job_state 
            ? job.job_city + ', ' + job.job_state 
            : job.job_country || 'Location not specified';
        const description = job.job_description 
            ? truncateText(job.job_description, 200) 
            : 'No description available';
        const applyLink = job.job_apply_link || job.job_google_link || '#';
        
        // Get additional details
        const jobType = job.job_employment_type || 'Not specified';
        const experienceLevel = job.job_required_experience?.required_experience_in_months 
            ? formatExperience(job.job_required_experience.required_experience_in_months)
            : (job.job_required_experience?.no_experience_required ? '🎓 No experience required' : '');
        
        // Check if job is already in favorites
        const isFavorite = isJobFavorite(job.job_id);
        const favoriteButtonText = isFavorite ? '⭐ Saved' : '☆ Save';
        const favoriteButtonClass = isFavorite ? 'favorite-btn favorited' : 'favorite-btn';
        
        // Create the HTML content for the job card
        jobCard.innerHTML = `
            <h2 class="job-title">${title}</h2>
            <div class="job-company">${company}</div>
            <div class="job-location">📍 ${location}</div>
            <div class="job-location">💼 ${jobType}</div>
            ${experienceLevel ? `<div class="job-location">${experienceLevel}</div>` : ''}
            <p class="job-description">${description}</p>
            <div class="job-actions">
                <a href="${applyLink}" target="_blank" class="job-link">Apply Now</a>
                <button class="${favoriteButtonClass}" data-job-id="${job.job_id}">${favoriteButtonText}</button>
            </div>
        `;
        
        // Add event listener to favorite button
        const favoriteBtn = jobCard.querySelector('.favorite-btn');
        favoriteBtn.addEventListener('click', function() {
            toggleFavoriteJob(job, favoriteBtn);
        });
        
        // Add the job card to the results container
        results.appendChild(jobCard);
    });
    
    // Show the results
    showResults();
}

// STEP 6: Helper function to shorten long text
function truncateText(text, maxLength) {
    // Remove HTML tags if any
    const cleanText = text.replace(/<[^>]*>/g, '');
    
    // If text is longer than maxLength, cut it and add "..."
    if (cleanText.length > maxLength) {
        return cleanText.substring(0, maxLength) + '...';
    }
    return cleanText;
}

// Helper function to format experience in years
function formatExperience(months) {
    if (months === 0) {
        return '🎓 No experience required';
    } else if (months < 12) {
        return '📊 ' + months + ' months experience';
    } else {
        const years = Math.floor(months / 12);
        const remainingMonths = months % 12;
        if (remainingMonths === 0) {
            return '📊 ' + years + ' year' + (years > 1 ? 's' : '') + ' experience';
        } else {
            return '📊 ' + years + ' year' + (years > 1 ? 's' : '') + ', ' + remainingMonths + ' months experience';
        }
    }
}

// STEP 7: Favorites Functions (Local Storage)

// Get all favorites from local storage
function getFavorites() {
    // Get the favorites string from local storage
    const favoritesString = localStorage.getItem('favoriteJobs');
    
    // If nothing is saved, return empty array
    if (!favoritesString) {
        return [];
    }
    
    // Convert JSON string back to array
    return JSON.parse(favoritesString);
}

// Save favorites to local storage
function saveFavorites(favorites) {
    // Convert array to JSON string and save
    localStorage.setItem('favoriteJobs', JSON.stringify(favorites));
}

// Check if a job is already in favorites
function isJobFavorite(jobId) {
    const favorites = getFavorites();
    // Check if any favorite has the same job_id
    return favorites.some(function(fav) {
        return fav.job_id === jobId;
    });
}

// Toggle favorite status of a job
function toggleFavoriteJob(job, buttonElement) {
    const favorites = getFavorites();
    const jobIndex = favorites.findIndex(function(fav) {
        return fav.job_id === job.job_id;
    });
    
    // If job is already in favorites, remove it
    if (jobIndex > -1) {
        favorites.splice(jobIndex, 1);
        buttonElement.textContent = '☆ Save';
        buttonElement.classList.remove('favorited');
    } 
    // If job is not in favorites, add it
    else {
        favorites.push(job);
        buttonElement.textContent = '⭐ Saved';
        buttonElement.classList.add('favorited');
    }
    
    // Save updated favorites
    saveFavorites(favorites);
    
    // Update the favorite count
    updateFavoriteCount();
}

// Update the favorite count display
function updateFavoriteCount() {
    const favorites = getFavorites();
    favCount.textContent = favorites.length;
}

// Toggle favorites section visibility
function toggleFavorites() {
    // Show the favorites section
    favoritesSection.classList.remove('hidden');
    
    // Display favorite jobs
    displayFavoriteJobs();
}

// Close favorites section
function closeFavorites() {
    favoritesSection.classList.add('hidden');
}

// Display favorite jobs
function displayFavoriteJobs() {
    const favorites = getFavorites();
    
    // Clear previous content
    favoritesList.innerHTML = '';
    
    // If no favorites, show message
    if (favorites.length === 0) {
        favoritesList.innerHTML = `
            <div class="no-results">
                <h2>No favorites yet</h2>
                <p>Click the "☆ Save" button on any job to add it to your favorites</p>
            </div>
        `;
        return;
    }
    
    // Display each favorite job
    favorites.forEach(function(job) {
        // Create a new div element for the job card
        const jobCard = document.createElement('div');
        jobCard.className = 'job-card';
        
        // Get job details (with fallback values if data is missing)
        const title = job.job_title || 'No title';
        const company = job.employer_name || 'Company not specified';
        const location = job.job_city && job.job_state 
            ? job.job_city + ', ' + job.job_state 
            : job.job_country || 'Location not specified';
        const description = job.job_description 
            ? truncateText(job.job_description, 200) 
            : 'No description available';
        const applyLink = job.job_apply_link || job.job_google_link || '#';
        
        // Get additional details
        const jobType = job.job_employment_type || 'Not specified';
        const experienceLevel = job.job_required_experience?.required_experience_in_months 
            ? formatExperience(job.job_required_experience.required_experience_in_months)
            : (job.job_required_experience?.no_experience_required ? '🎓 No experience required' : '');
        
        // Create the HTML content for the job card
        jobCard.innerHTML = `
            <h2 class="job-title">${title}</h2>
            <div class="job-company">${company}</div>
            <div class="job-location">📍 ${location}</div>
            <div class="job-location">💼 ${jobType}</div>
            ${experienceLevel ? `<div class="job-location">${experienceLevel}</div>` : ''}
            <p class="job-description">${description}</p>
            <div class="job-actions">
                <a href="${applyLink}" target="_blank" class="job-link">Apply Now</a>
                <button class="favorite-btn remove-fav" data-job-id="${job.job_id}">🗑️ Remove</button>
            </div>
        `;
        
        // Add event listener to remove button
        const removeBtn = jobCard.querySelector('.remove-fav');
        removeBtn.addEventListener('click', function() {
            removeFavoriteJob(job.job_id);
        });
        
        // Add the job card to the favorites list
        favoritesList.appendChild(jobCard);
    });
}

// Remove a job from favorites
function removeFavoriteJob(jobId) {
    const favorites = getFavorites();
    
    // Filter out the job to remove
    const updatedFavorites = favorites.filter(function(fav) {
        return fav.job_id !== jobId;
    });
    
    // Save updated favorites
    saveFavorites(updatedFavorites);
    
    // Update the favorite count
    updateFavoriteCount();
    
    // Refresh the favorites display
    displayFavoriteJobs();
}

// STEP 8: Helper functions to show/hide elements

function showLoading() {
    loading.classList.remove('hidden');
}

function hideLoading() {
    loading.classList.add('hidden');
}

function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.remove('hidden');
}

function hideError() {
    errorMessage.classList.add('hidden');
}

function showResults() {
    results.classList.remove('hidden');
}

function hideResults() {
    results.innerHTML = '';
}

function showNoResults() {
    results.innerHTML = `
        <div class="no-results">
            <h2>No jobs found</h2>
            <p>Try searching with different keywords, location, or adjust your filters</p>
        </div>
    `;
    results.classList.remove('hidden');
}