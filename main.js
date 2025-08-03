document.addEventListener('DOMContentLoaded', () => {
    // Get references to main elements
    const homeScreen = document.getElementById('home-screen');
    const mp3Button = document.getElementById('mp3-button');
    const mp4Button = document.getElementById('mp4-button');
    const convertButton = document.querySelector('.convert-button');
    const videoUrlInput = document.getElementById('videoUrl');
    const mainConverterTitle = document.getElementById('mainConverterTitle');
    const siteLogo = document.getElementById('siteLogo');

    // Elements for dynamic description update
    const descriptionHeading = document.getElementById('descriptionHeading');
    const dynamicDescriptionFormat = document.getElementById('dynamicDescriptionFormat');
    const dynamicDescriptionShortName = document.getElementById('dynamicDescriptionShortName');
    const dynamicDescriptionFormatTwo = document.getElementById('dynamicDescriptionFormatTwo');
    const howToUseHeading = document.getElementById('howToUseHeading');
    const defaultFormatDescription = document.getElementById('defaultFormatDescription');
    const termsAcceptanceName = document.getElementById('termsAcceptanceName');

    // Overlay elements
    const faqOverlay = document.getElementById('faq-overlay');
    const newsOverlay = document.getElementById('news-overlay');
    const closeButtons = document.querySelectorAll('.overlay .close-button');
    const newsListContainer = document.getElementById('news-list');

    // Navigation links
    const homeLink = document.getElementById('homeLink');
    const faqLink = document.getElementById('faqLink');
    const newsLink = document.getElementById('newsLink');

    // Conversion status elements (NEW)
    const statusMessage = document.createElement('div');
    statusMessage.style.cssText = `
        margin-top: 20px;
        padding: 10px;
        border-radius: 5px;
        font-family: 'Noto Sans', sans-serif;
        font-size: 15px;
        color: #f0f8ff;
        background-color: #2b4060;
        display: none; /* Hidden by default */
        text-align: center;
    `;
    homeScreen.querySelector('.converter-section').appendChild(statusMessage);

    const downloadButton = document.createElement('button');
    downloadButton.textContent = 'Download Converted File';
    downloadButton.style.cssText = `
        background: linear-gradient(to right, #00c6ff, #007bff);
        color: #ffffff;
        padding: 15px 30px;
        border: none;
        border-radius: 25px;
        font-family: 'Sen', sans-serif;
        font-size: 18px;
        font-weight: bold;
        cursor: pointer;
        transition: transform 0.2s ease, box-shadow 0.2s ease;
        box-shadow: 0 5px 15px rgba(0, 198, 255, 0.3);
        margin-top: 20px;
        display: none; /* Hidden by default */
    `;
    downloadButton.addEventListener('click', () => {
        const url = downloadButton.dataset.downloadUrl;
        const filename = downloadButton.dataset.filename;
        if (url) {
            const a = document.createElement('a');
            a.href = url;
            a.download = filename || 'converted_file'; // Suggest filename
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            statusMessage.textContent = 'Download started!';
            setTimeout(() => { statusMessage.style.display = 'none'; }, 3000);
        }
    });
    homeScreen.querySelector('.converter-section').appendChild(downloadButton);


    // Current Date for "time ago" calculation (Douglasville, Georgia, United States)
    // Using the actual current time at Douglasville, Georgia: Sunday, August 3, 2025 at 2:29:20 PM EDT
    const CURRENT_DATE = new Date('2025-08-03T14:29:20'); // Adjust as per your exact current time for testing


    // News Data (JSON format)
    const newsData = [
        { version: '0.90', date: '08/03/25', description: 'Initiated actual YouTube to MP3/MP4 conversion process using Cloud Functions.' },
        { version: '0.80', date: '08/03/25', description: 'Enhanced "time ago" display for same-day updates (shows hours). Reverted News UI to list format (no dropdowns). Adjusted Search Text and Button fonts.' },
        { version: '0.70', date: '08/03/25', description: 'Implemented news description as dropdown. Added "time ago" feature for news entries. Final adjustments to styling for consistency.' },
        { version: '0.60', date: '08/03/25', description: 'Added UI popup animation (appear from up to center effect with tiny square particles hovering). Customized scrollbars to blue and modern design. Removed extra arrow from FAQ dropdowns.' },
        { version: '0.50', date: '08/03/25', description: 'Implemented FAQ and News overlays. Dynamic logo and description updates. Updated input/link focus colors to blue.' },
        { version: '0.40', date: '08/03/25', description: 'Dynamic website tab title, main heading, and description text updates based on selected format.' },
        { version: '0.30', date: '08/03/25', description: 'Changed active format button color to blue gradient. Initial implementation of dynamic logo text on selection.' },
        { version: '0.20', date: '08/02/25', description: 'Fixed taskbar logo dynamic update. Consolidated previous changes.' },
        { version: '0.10', date: '08/01/25', description: 'Initial website layout and styling for converter, taskbar, and description sections.' }
    ];

    // Function to calculate "time ago"
    const getTimeAgo = (dateString) => {
        const [month, day, year] = dateString.split('/').map(Number);
        const fullYear = (year < 70) ? (2000 + year) : (1900 + year);
        const newsDate = new Date(fullYear, month - 1, day);

        const now = CURRENT_DATE;
        const newsDateTime = new Date(fullYear, month - 1, day, 12, 0, 0); // Assume news posted around midday for hour calculation if on same day.

        const diffTime = now.getTime() - newsDateTime.getTime(); // Difference in milliseconds
        const diffSeconds = Math.floor(diffTime / 1000);
        const diffMinutes = Math.floor(diffSeconds / 60);
        const diffHours = Math.floor(diffMinutes / 60);
        const diffDays = Math.floor(diffHours / 24);

        // Compare dates without time for 'same day' check
        const isSameDay = newsDate.toDateString() === now.toDateString();


        if (isSameDay) {
            if (diffHours === 0) {
                if (diffMinutes <= 1) { // 'just now' or '1m ago'
                    return 'just now';
                }
                return `${diffMinutes}m ago`;
            }
            return `${diffHours}h ago`;
        }
        
        if (diffDays === 1) return '1d ago';
        if (diffDays < 7) return `${diffDays}d ago`;
        
        const diffWeeks = Math.floor(diffDays / 7);
        if (diffWeeks === 1) return '1w ago';
        if (diffWeeks < 4) return `${diffWeeks}w ago`;

        const diffMonths = Math.floor(diffDays / 30.44); // Average days in a month
        if (diffMonths === 1) return '1m ago';
        if (diffMonths < 12) return `${diffMonths}m ago`;

        const diffYears = Math.floor(diffDays / 365.25); // Average days in a year
        if (diffYears === 1) return '1y ago';
        return `${diffYears}y ago`;
    };

    // Function to set the active format button and update text/title/logo
    const setActiveFormatButton = (activeButton, inactiveButton, format) => {
        activeButton.classList.add('active');
        inactiveButton.classList.remove('active');

        // Update the main converter title text
        if (mainConverterTitle) {
            mainConverterTitle.textContent = `YouTube to ${format} Converter`;
        }

        // Update the website tab title
        document.title = `YT2${format} Converter`;

        // Update the site logo text (top-left taskbar)
        if (siteLogo) {
            siteLogo.textContent = `YT2${format}`;
        }

        // Update the description text based on selected format
        if (descriptionHeading) {
            descriptionHeading.textContent = `YouTube to ${format}`;
        }
        if (dynamicDescriptionFormat) {
            dynamicDescriptionFormat.textContent = format;
        }
        if (dynamicDescriptionShortName) {
            dynamicDescriptionShortName.textContent = `YT2${format}`;
        }
        if (dynamicDescriptionFormatTwo) {
            dynamicDescriptionFormatTwo.textContent = format === 'MP3' ? 'MP3 (audio)' : 'MP4 (video)';
        }
        if (howToUseHeading) {
            howToUseHeading.textContent = `How to use our YouTube to ${format} Converter:`;
        }
        if (defaultFormatDescription) {
             defaultFormatDescription.textContent = `${format} (${format === 'MP3' ? 'audio' : 'video'})`;
        }
        if (termsAcceptanceName) {
            termsAcceptanceName.textContent = `YT2${format}`;
        }

        // console.log(`${format} format selected.`); // Commented out for cleaner console
    };

    // Function to hide all overlays and show the home screen
    const showHomeScreen = () => {
        homeScreen.style.display = 'block';
        faqOverlay.classList.remove('active');
        newsOverlay.classList.remove('active');
    };

    // Function to show a specific overlay
    const showOverlay = (overlayElement) => {
        homeScreen.style.display = 'none';
        faqOverlay.classList.remove('active');
        newsOverlay.classList.remove('active');

        overlayElement.classList.add('active');
    };

    // Populate News data
    const populateNews = () => {
        if (!newsListContainer) return;

        newsListContainer.innerHTML = ''; // Clear previous content

        // Sort news from latest to oldest
        const sortedNews = [...newsData].sort((a, b) => {
            const parseDate = (dateStr) => {
                const [m, d, y] = dateStr.split('/').map(Number);
                const fullYear = (y < 70) ? (2000 + y) : (1900 + y);
                return new Date(fullYear, m - 1, d);
            };
            const dateA = parseDate(a.date);
            const dateB = parseDate(b.date);

            if (dateA > dateB) return -1;
            if (dateA < dateB) return 1;

            const versionA = parseFloat(a.version);
            const versionB = parseFloat(b.version);
            return versionB - versionA;
        });


        sortedNews.forEach(item => {
            const newsItemDiv = document.createElement('div');
            newsItemDiv.classList.add('news-item');

            const versionHeading = document.createElement('h3');
            
            const versionTextSpan = document.createElement('span');
            versionTextSpan.classList.add('news-version-text');
            versionTextSpan.textContent = `Version ${item.version} (${item.date})`;

            const timeAgoText = document.createElement('span');
            timeAgoText.classList.add('time-ago');
            timeAgoText.textContent = getTimeAgo(item.date);

            versionHeading.appendChild(versionTextSpan);
            versionHeading.appendChild(timeAgoText);


            const descriptionPara = document.createElement('p');
            descriptionPara.textContent = item.description;

            newsItemDiv.appendChild(versionHeading);
            newsItemDiv.appendChild(descriptionPara);
            newsListContainer.appendChild(newsItemDiv);
        });
    };

    // Initialize Firebase client-side SDK - NEW
    // You MUST configure your Firebase project here.
    // Replace with your actual Firebase config from your project settings.
    const firebaseConfig = {
        apiKey: "YOUR_API_KEY",
        authDomain: "YOUR_AUTH_DOMAIN",
        projectId: "YOUR_PROJECT_ID",
        storageBucket: "YOUR_STORAGE_BUCKET",
        messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
        appId: "YOUR_APP_ID"
    };

    // Only initialize if not already initialized
    if (!firebase.apps.length) {
        firebase.initializeApp(firebaseConfig);
    }

    // Get a reference to the Cloud Functions callable function
    const convertFunction = firebase.functions().httpsCallable('convertYouTubeVideo');


    // Event listener for Convert button click - MODIFIED for Firebase
    if (convertButton) {
        convertButton.addEventListener('click', async () => {
            const videoUrl = videoUrlInput.value.trim();
            const selectedFormat = mp3Button.classList.contains('active') ? 'MP3' : 'MP4';

            if (!videoUrl) {
                statusMessage.style.display = 'block';
                statusMessage.style.backgroundColor = '#d32f2f'; // Red for error
                statusMessage.textContent = 'Please enter a YouTube video URL.';
                downloadButton.style.display = 'none';
                return;
            }

            statusMessage.style.display = 'block';
            statusMessage.style.backgroundColor = '#1f3352'; // Blue for info/loading
            statusMessage.textContent = 'Conversion in progress... This may take a moment.';
            downloadButton.style.display = 'none'; // Hide download button during new conversion


            try {
                // Call the Firebase Cloud Function
                const result = await convertFunction({ videoUrl, format: selectedFormat });
                console.log('Conversion result:', result.data);

                if (result.data && result.data.success) {
                    statusMessage.style.backgroundColor = '#28a745'; // Green for success
                    statusMessage.textContent = 'Conversion complete! Click "Download" to save your file.';
                    downloadButton.style.display = 'block';
                    downloadButton.dataset.downloadUrl = result.data.downloadUrl;
                    downloadButton.dataset.filename = result.data.filename;
                } else {
                    statusMessage.style.backgroundColor = '#d32f2f'; // Red for error
                    statusMessage.textContent = result.data.message || 'Conversion failed. Please try again.';
                    downloadButton.style.display = 'none';
                }
            } catch (error) {
                console.error('Error calling Cloud Function:', error);
                statusMessage.style.backgroundColor = '#d32f2f'; // Red for error
                statusMessage.textContent = `Error during conversion: ${error.message}. Please check the URL or try again later.`;
                downloadButton.style.display = 'none';
            }
        });
    }

    // Attach event listeners for navigation links
    if (homeLink) {
        homeLink.addEventListener('click', (e) => {
            e.preventDefault();
            showHomeScreen();
        });
    }

    if (faqLink) {
        faqLink.addEventListener('click', (e) => {
            e.preventDefault();
            showOverlay(faqOverlay);
        });
    }

    if (newsLink) {
        newsLink.addEventListener('click', (e) => {
            e.preventDefault();
            populateNews(); // Populate news before showing
            showOverlay(newsOverlay);
        });
    }

    // Attach event listeners for close buttons
    closeButtons.forEach(button => {
        button.addEventListener('click', () => {
            showHomeScreen();
        });
    });

    // Event listener for MP3 button click
    if (mp3Button) {
        mp3Button.addEventListener('click', () => {
            setActiveFormatButton(mp3Button, mp4Button, 'MP3');
        });
    }

    // Event listener for MP4 button click
    if (mp4Button) {
        mp4Button.addEventListener('click', () => {
            setActiveFormatButton(mp4Button, mp3Button, 'MP4');
        });
    }

    // Set MP3 as active by default and update all relevant texts/titles/logo when the page loads
    // Also ensures home screen is visible by default
    if (mp3Button && mp4Button) {
        setActiveFormatButton(mp3Button, mp4Button, 'MP3');
    }
    showHomeScreen(); // Ensure home screen is visible on initial load
});