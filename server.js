const express = require('express');
const app = express();
const path = require('path');
const yts = require('yt-search');

// Settings
const PORT = 3000;

// Middleware
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Helper function to validate YouTube URL
function isYouTubeURL(url) {
    const regex = /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\/.+/;
    return regex.test(url);
}

// Helper function to extract video ID from YouTube URL
function extractVideoId(url) {
    const match = url.match(/(?:v=|\/)([a-zA-Z0-9_-]{11})/);
    return match ? match[1] : null;
}

// 1. Home Route
app.get('/', (req, res) => {
    res.render('index');
});

// 2. Search/Link Handler Route
app.post('/process', async (req, res) => {
    const input = req.body.searchQuery;

    if (!input) return res.redirect('/');

    // Check if input is a direct YouTube link
    if (isYouTubeURL(input)) {
        try {
            const videoID = extractVideoId(input);
            if (!videoID) {
                return res.send("Invalid YouTube URL.");
            }
            // Fetch basic info using yt-search
            const info = await yts({ videoId: videoID });
            const videoDetails = {
                title: info.title,
                author: info.author.name,
                videoId: videoID,
                thumbnail: info.thumbnail
            };
            return res.render('player', { video: videoDetails });
        } catch (err) {
            console.error(err);
            return res.send("Error processing link.");
        }
    }

    // If not a link, perform a search
    try {
        const r = await yts(input);
        const videos = r.videos.slice(0, 10); // Limit to top 10 results
        res.render('results', { videos: videos, query: input });
    } catch (err) {
        console.error(err);
        res.send("Search failed.");
    }
});

// 3. Player Page Route (for clicking search results)
app.get('/play', async (req, res) => {
    const videoId = req.query.id;
    if (!videoId) return res.redirect('/');

    try {
        const info = await yts({ videoId: videoId });
        const videoDetails = {
            title: info.title,
            author: info.author.name,
            videoId: videoId,
            thumbnail: info.thumbnail
        };
        res.render('player', { video: videoDetails });
    } catch (err) {
        console.error(err);
        res.send("Could not load video info.");
    }
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});