import * as fs from 'fs';

const filePath = 'd:/Personal Projects/pioneerblueprint/components/Workspace.tsx';
let content = fs.readFileSync(filePath, 'utf8');

if (!content.includes('framer-motion')) {
  // Add import
  content = content.replace(
      /import \{ useState, useTransition \} from "react";/,
      'import { useState, useTransition } from "react";\nimport { motion } from "framer-motion";'
  );

  // General design pass over all TabsContents: Add glass-panel to Card, and motion.div wrapper
  // Specifically let's target the immediate `<Card>` elements inside TabsContent
  // Since there are multiple TabsContent, let's inject motion.div wrapping the <Card> directly inside each TabsContent.
  
  content = content.replace(/<Card>(.*?)<\/Card>/gi, '<Card className="glass-panel border-purple-900/30 shadow-xl">$1</Card>');
  content = content.replace(/<Card className="([^"]*)">(.*?)<\/Card>/gi, (match, classes, inner) => {
      // Don't duplicate if already glass-panel
      if (classes.includes('glass-panel')) return match;
      return `<Card className="${classes} glass-panel border-purple-900/30 shadow-xl">${inner}</Card>`;
  });
  
  // Stagger Tabs Content: We find <TabsContent value="..."> and wrap its contents in motion.div
  content = content.replace(/<TabsContent value="([^"]+)">([\s\S]*?)<\/TabsContent>/g, (match, val, inner) => {
    return `<TabsContent value="${val}">
      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
        ${inner}
      </motion.div>
    </TabsContent>`;
  });

  fs.writeFileSync(filePath, content, 'utf8');
  console.log('Framer motion & glass panels injected into Workspace.tsx.');
} else {
  console.log('Already injected.');
}
