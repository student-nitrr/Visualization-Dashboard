const fs = require('fs');
const mongoose = require('mongoose');
require('dotenv').config();

const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/dashboard';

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

async function importData() {
    try {
        console.log('Connecting to database...');
        await mongoose.connect(mongoURI);
        console.log('Connected. Reading jsondata.json...');
        
        const data = JSON.parse(fs.readFileSync('jsondata.json', 'utf8'));
        console.log(`Loaded ${data.length} records from file.`);
        
        console.log('Clearing existing entries...');
        await DataModel.deleteMany({});
        
        console.log('Inserting records...');
        await DataModel.insertMany(data);
        console.log('Data import completed successfully!');
    } catch (err) {
        console.error('Error during data import:', err);
    } finally {
        await mongoose.disconnect();
        console.log('Disconnected from database.');
    }
}

importData();
