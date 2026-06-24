import * as fs from 'fs';

const filePath = 'd:/Personal Projects/pioneerblueprint/components/Workspace.tsx';
let content = fs.readFileSync(filePath, 'utf8');

if (!content.includes('useTransition')) {
  content = content.replace(/import \{ useState \} from "react";/, 'import { useState, useTransition } from "react";');
  content = content.replace(/const \[isGeneratingScript, setIsGeneratingScript\] = useState\(false\);/, 'const [isGeneratingScript, setIsGeneratingScript] = useState(false);\n  const [isPending, startTransition] = useTransition();');
  
  // Replace handleScriptGeneration async
  content = content.replace(
      /const (handle\w+) = async \((.*?)\) => \{([\s\S]*?\n  \};)/g, 
      (match, name, args, body) => {
          // Remove the closing `};` from the body payload to format correctly
          const innerBody = body.substring(0, body.length - 4);
          return `const ${name} = (${args}) => {
    startTransition(async () => {${innerBody}
    });
  };`;
      }
  );

  fs.writeFileSync(filePath, content, 'utf8');
  console.log('Workspace.tsx patched successfully.');
} else {
  console.log('Already patched.');
}
