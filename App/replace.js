const fs = require('fs');
const path = require('path');

const dirs = [
    'c:/Users/Seidor/Documents/skills/App/src/components/form/Source',
    'c:/Users/Seidor/Documents/skills/App/src/components/form/Destination'
];

dirs.forEach(dir => {
    fs.readdirSync(dir).forEach(file => {
        if (file.endsWith('.tsx')) {
            const filePath = path.join(dir, file);
            let content = fs.readFileSync(filePath, 'utf8');
            
            const regex = /<button[^>]*>\s*Test Connection\s*<\/button>/g;
            if (regex.test(content)) {
                content = content.replace(regex, '<Button variant="light" type="button">\n            Test Connection\n          </Button>');
                
                if (!content.includes('import { Button }') && !content.includes('import {Button}')) {
                    if (content.includes('from "caralstable"') || content.includes("from 'caralstable'")) {
                        content = content.replace(/import\s+{([^}]*)}\s+from\s+['"]caralstable['"];?/, (match, p1) => {
                            if (!p1.includes('Button')) {
                                return `import { ${p1.trim()}, Button } from "caralstable";`;
                            }
                            return match;
                        });
                    } else {
                        const importRegex = /^import\s+.*?(?:\n|;)/gm;
                        let match;
                        let lastIndex = 0;
                        while ((match = importRegex.exec(content)) !== null) {
                            lastIndex = match.index + match[0].length;
                        }
                        const before = content.slice(0, lastIndex);
                        const after = content.slice(lastIndex);
                        content = before + '\nimport { Button } from "caralstable";' + after;
                    }
                }
                
                fs.writeFileSync(filePath, content, 'utf8');
                console.log('Updated ' + file);
            }
        }
    });
});
