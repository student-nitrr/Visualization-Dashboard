const express = require('express');
const cors = require('cors');
const fs = require('fs');
const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Serve frontend statically
app.use(express.static(path.join(__dirname, 'public')));

// MongoDB Configuration
const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/dashboard';
let isMongoConnected = false;

// Data Schema
const DataSchema = new mongoose.Schema({
    end_year: mongoose.Schema.Types.Mixed,
    intensity: Number,
    sector: String,
    topic: String,
    insight: String,
    url: String,
    region: String,
    start_year: mongoose.Schema.Types.Mixed,
    impact: mongoose.Schema.Types.Mixed,
    added: String,
    published: String,
    country: String,
    relevance: Number,
    pestle: String,
    source: String,
    title: String,
    likelihood: Number
});

const DataModel = mongoose.model('Data', DataSchema);

// In-memory fallback database
let localData = [];
try {
    const rawData = fs.readFileSync(path.join(__dirname, 'jsondata.json'), 'utf8');
    localData = JSON.parse(rawData);
    console.log(`Loaded ${localData.length} records from local jsondata.json fallback.`);
} catch (err) {
    console.error('Failed to load local jsondata.json fallback:', err);
}

// Connect to MongoDB
mongoose.connect(mongoURI)
    .then(() => {
        console.log('Connected to MongoDB successfully.');
        isMongoConnected = true;
    })
    .catch(err => {
        console.warn('MongoDB connection failed. Using local JSON fallback in-memory database.', err.message);
    });

// API endpoint to get filters dynamically
app.get('/api/filters', async (req, res) => {
    try {
        let data = [];
        if (isMongoConnected) {
            data = await DataModel.find({}, {
                end_year: 1, topic: 1, sector: 1, region: 1, pestle: 1, source: 1, country: 1
            }).lean();
        } else {
            data = localData;
        }

        const filters = {
            end_years: [...new Set(data.map(item => item.end_year).filter(val => val !== null && val !== ''))].sort(),
            topics: [...new Set(data.map(item => item.topic).filter(val => val !== null && val !== ''))].sort(),
            sectors: [...new Set(data.map(item => item.sector).filter(val => val !== null && val !== ''))].sort(),
            regions: [...new Set(data.map(item => item.region).filter(val => val !== null && val !== ''))].sort(),
            pestles: [...new Set(data.map(item => item.pestle).filter(val => val !== null && val !== ''))].sort(),
            sources: [...new Set(data.map(item => item.source).filter(val => val !== null && val !== ''))].sort(),
            countries: [...new Set(data.map(item => item.country).filter(val => val !== null && val !== ''))].sort()
        };

        res.json(filters);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// API endpoint to query data
app.get('/api/data', async (req, res) => {
    try {
        const { end_year, topic, sector, region, pestle, source, country } = req.query;

        // Build query filter
        const query = {};
        if (end_year) query.end_year = isNaN(end_year) ? end_year : Number(end_year);
        if (topic) query.topic = topic;
        if (sector) query.sector = sector;
        if (region) query.region = region;
        if (pestle) query.pestle = pestle;
        if (source) query.source = source;
        if (country) query.country = country;

        let results = [];
        if (isMongoConnected) {
            results = await DataModel.find(query).lean();
        } else {
            // Apply filtering in memory
            results = localData.filter(item => {
                for (const key in query) {
                    if (item[key] != query[key]) {
                        return false;
                    }
                }
                return true;
            });
        }

        res.json(results);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
