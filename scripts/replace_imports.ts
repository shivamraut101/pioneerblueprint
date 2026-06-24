import * as fs from 'fs';
import * as path from 'path';

const searchRegex = /@\/app\/\(app\)\/dashboard\/actions/g;
const replaceString = '@/lib/actions';

function walkDir(dir: string, fileCallback: (filePath: string) => void) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const filePath = path.join(dir, file);
    if (fs.statSync(filePath).isDirectory()) {
      if (file !== 'node_modules' && file !== '.git' && file !== '.next') {
        walkDir(filePath, fileCallback);
      }
    } else {
      if (filePath.endsWith('.ts') || filePath.endsWith('.tsx')) {
        fileCallback(filePath);
      }
    }
  }
}

let modifiedCount = 0;

walkDir('./app', (filePath) => {
  let content = fs.readFileSync(filePath, 'utf8');
  if (searchRegex.test(content)) {
    content = content.replace(searchRegex, replaceString);
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Updated: ${filePath}`);
    modifiedCount++;
  }
});

walkDir('./components', (filePath) => {
  let content = fs.readFileSync(filePath, 'utf8');
  if (searchRegex.test(content)) {
    content = content.replace(searchRegex, replaceString);
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Updated: ${filePath}`);
    modifiedCount++;
  }
});

console.log(`Done. Modified ${modifiedCount} files.`);
