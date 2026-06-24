import * as fs from 'fs';
import * as path from 'path';

function revertFile(filePath: string) {
    let content = fs.readFileSync(filePath, 'utf8');
    if (content.includes('safeParseJSON')) {
        content = content.replace(/import \{ safeParseJSON \} from "@\/lib\/utils\/jsonParser";\n/g, '');
        content = content.replace(/safeParseJSON\(result\.response\.text\(\)\)/g, 'JSON.parse(result.response.text())');
        
        // Re-inject types for JSON parse
        content = content.replace(/const ideas = JSON\.parse/g, 'const ideas: Idea[] = JSON.parse');
        content = content.replace(/const thumbnails = JSON\.parse/g, 'const thumbnails: ThumbnailIdea[] = JSON.parse');
        content = content.replace(/const seoPack = JSON\.parse/g, 'const seoPack: SEOPack = JSON.parse');
        content = content.replace(/const newSEOPack = JSON\.parse/g, 'const newSEOPack: SEOPack = JSON.parse');
        content = content.replace(/const repurposed = JSON\.parse/g, 'const repurposed: RepurposedContent = JSON.parse');
        content = content.replace(/const newContent = JSON\.parse/g, 'const newContent: RepurposedContent = JSON.parse');
        content = content.replace(/const posts = JSON\.parse/g, 'const posts: SocialPosts = JSON.parse');
        content = content.replace(/const newPosts = JSON\.parse/g, 'const newPosts: SocialPosts = JSON.parse');
        content = content.replace(/const newIdeas = JSON\.parse/g, 'const newIdeas: ThumbnailIdea[] = JSON.parse');
        content = content.replace(/const slate = JSON\.parse/g, 'const slate: Slate = JSON.parse');

        fs.writeFileSync(filePath, content);
        console.log('Reverted ', filePath);
    }
}

function traverse(dir: string) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
        const fullPath = path.join(dir, file);
        if (fs.statSync(fullPath).isDirectory()) {
            traverse(fullPath);
        } else if (fullPath.endsWith('.ts') && !fullPath.includes('jsonParser')) {
            revertFile(fullPath);
        }
    }
}

traverse('d:/Personal Projects/pioneerblueprint/lib/actions');
