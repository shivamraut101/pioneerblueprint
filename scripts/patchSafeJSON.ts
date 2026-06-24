import * as fs from 'fs';
import * as path from 'path';

function patchFile(filePath: string) {
    let content = fs.readFileSync(filePath, 'utf8');
    if (!content.includes('safeParseJSON') && content.includes('JSON.parse')) {
        content = 'import { safeParseJSON } from "@/lib/utils/jsonParser";\n' + content;
        content = content.replace(/JSON\.parse\(result\.response\.text\(\)\)/g, 'safeParseJSON(result.response.text())');
        
        fs.writeFileSync(filePath, content);
        console.log('Patched ', filePath);
    }
}

function traverse(dir: string) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
        const fullPath = path.join(dir, file);
        if (fs.statSync(fullPath).isDirectory()) {
            traverse(fullPath);
        } else if (fullPath.endsWith('.ts') && !fullPath.includes('jsonParser')) {
            patchFile(fullPath);
        }
    }
}

traverse('d:/Personal Projects/pioneerblueprint/lib/actions');
