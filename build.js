const fs = require('fs');
const path = require('path');

const apiKey = process.env.PAGEFLOW_GEMINI_API_KEY || process.env.GEMINI_API_KEY || '';

// Target HTML files to process
const htmlFiles = [
    path.join(__dirname, 'index.html'),
    path.join(__dirname, 'assets', 'public', 'index.html')
];

htmlFiles.forEach(filePath => {
    if (fs.existsSync(filePath)) {
        let content = fs.readFileSync(filePath, 'utf8');
        // Replace the placeholder __GEMINI_API_KEY__
        if (content.includes('__GEMINI_API_KEY__')) {
            content = content.replace(/__GEMINI_API_KEY__/g, apiKey);
            fs.writeFileSync(filePath, content, 'utf8');
            console.log(`[Build] Successfully injected Gemini API key into ${path.basename(filePath)}`);
        } else {
            console.log(`[Build] No placeholder __GEMINI_API_KEY__ found in ${path.basename(filePath)}`);
        }
    } else {
        console.log(`[Build] File not found: ${filePath}`);
    }
});
