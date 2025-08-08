#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const acorn = require('acorn');
const jsx = require('acorn-jsx');
const walk = require('acorn-walk');
const chalk = require('chalk');

const SRC_DIR = path.join(__dirname, 'src');

function findJsFiles(dir) {
  const jsFiles = [];
  if (!fs.existsSync(dir)) {
    console.error(chalk.red(`Source directory ${dir} does not exist!`));
    return jsFiles;
  }
  
  const files = fs.readdirSync(dir);
  for (const f of files) {
    const fullPath = path.join(dir, f);
    try {
      if (fs.statSync(fullPath).isDirectory()) {
        jsFiles.push(...findJsFiles(fullPath));
      } else if (/\.(jsx?|tsx?)$/.test(f)) {
        jsFiles.push(fullPath);
      }
    } catch (error) {
      console.warn(chalk.yellow(`Warning: Could not process ${fullPath}: ${error.message}`));
    }
  }
  return jsFiles;
}

function categorizeValue(value, context = '') {
  if (typeof value === 'boolean') return 'features';
  
  if (typeof value === 'string') {
    if (/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(value) || 
        /^rgb\(/i.test(value) || 
        /^rgba\(/i.test(value) ||
        ['red', 'blue', 'green', 'white', 'black', 'gray'].some(color => value.toLowerCase().includes(color))) {
      return 'colors';
    }
    
    if (/^\d+(\.\d+)?(px|em|rem|%|vh|vw|dp|pt)$/.test(value)) {
      return 'dimensions';
    }
    
    if (context.includes('className') || 
        /^(flex|grid|absolute|relative|block|inline|center|margin|padding|border|rounded)/.test(value)) {
      return value.includes('bg-') || value.includes('text-') ? 'colors' : 'layout';
    }
    
    return 'strings';
  }
  
  if (typeof value === 'number') return 'dimensions';
  return 'styles';
}

function createVarName(prefix, val) {
  const cleanVal = val.toString()
    .replace(/[^a-zA-Z0-9\s\-_]/g, ' ')
    .trim()
    .split(/\s+/)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join('')
    .replace(/[^A-Za-z0-9]/g, '');
  
  return `${prefix}_${cleanVal || 'VALUE'}`;
}

function previewFile(filePath) {
  const code = fs.readFileSync(filePath, 'utf-8');
  let ast;
  
  try {
    ast = acorn.Parser.extend(jsx()).parse(code, {
      ecmaVersion: 2020,
      sourceType: 'module',
      allowHashBang: true
    });
  } catch (error) {
    console.warn(chalk.yellow(`Warning: Could not parse ${filePath}: ${error.message}`));
    return { changes: [], errors: [error.message] };
  }

  const changes = [];
  const configEntries = {
    strings: {},
    colors: {},
    dimensions: {},
    layout: {},
    features: {},
    styles: {}
  };

  walk.simple(ast, {
    Literal(node) {
      if (node.value === null || node.value === undefined) return;
      
      const value = node.value;
      const category = categorizeValue(value, 'literal');
      const key = createVarName(category.toUpperCase(), value);
      
      configEntries[category][key] = value;
      
      changes.push({
        type: 'literal',
        line: code.substring(0, node.start).split('\n').length,
        original: JSON.stringify(value),
        replacement: `config.${category.toUpperCase()}.${key}`,
        category,
        value
      });
    },
    
    Property(node) {
      if (node.key && node.value && node.value.type === 'Literal') {
        const propertyName = node.key.name || node.key.value;
        const value = node.value.value;
        
        if (value !== null && value !== undefined) {
          let category = categorizeValue(value, propertyName);
          
          if (['width', 'height', 'margin', 'padding', 'fontSize'].includes(propertyName)) {
            category = 'dimensions';
          } else if (['color', 'backgroundColor', 'borderColor'].includes(propertyName)) {
            category = 'colors';
          }
          
          const key = createVarName(category.toUpperCase(), `${propertyName}_${value}`);
          configEntries[category][key] = value;
          
          changes.push({
            type: 'property',
            line: code.substring(0, node.value.start).split('\n').length,
            original: JSON.stringify(value),
            replacement: `config.${category.toUpperCase()}.${key}`,
            category,
            value,
            property: propertyName
          });
        }
      }
    },
    
    JSXAttribute(node) {
      if (node.value && node.value.type === 'Literal') {
        const attrName = node.name.name;
        const value = node.value.value;
        
        if (attrName === 'className' && typeof value === 'string') {
          const classNames = value.split(/\s+/).filter(cls => cls.trim());
          
          if (classNames.length > 0) {
            const newClasses = [];
            
            classNames.forEach(cls => {
              const category = cls.includes('bg-') || cls.includes('text-') ? 'colors' : 'layout';
              const key = createVarName(category.toUpperCase(), cls);
              configEntries[category][key] = cls;
              newClasses.push(`\${config.${category.toUpperCase()}.${key}}`);
            });
            
            changes.push({
              type: 'className',
              line: code.substring(0, node.value.start).split('\n').length,
              original: `"${value}"`,
              replacement: `{\`${newClasses.join(' ')}\`}`,
              category: 'layout',
              value,
              classes: classNames
            });
          }
        } else {
          const category = categorizeValue(value, attrName);
          const key = createVarName(category.toUpperCase(), `${attrName}_${value}`);
          configEntries[category][key] = value;
          
          changes.push({
            type: 'attribute',
            line: code.substring(0, node.value.start).split('\n').length,
            original: JSON.stringify(value),
            replacement: `{config.${category.toUpperCase()}.${key}}`,
            category,
            value,
            attribute: attrName
          });
        }
      }
    }
  });

  return { changes, configEntries, errors: [] };
}

function displayPreview() {
  console.log(chalk.blue.bold('🔍 PREVIEW: React App Configuration Extraction\n'));
  
  const jsFiles = findJsFiles(SRC_DIR);
  
  if (jsFiles.length === 0) {
    console.log(chalk.red('No JavaScript/TypeScript files found in src directory!'));
    return;
  }

  let totalChanges = 0;
  const allConfigEntries = {
    strings: {},
    colors: {},
    dimensions: {},
    layout: {},
    features: {},
    styles: {}
  };

  jsFiles.forEach(filePath => {
    const relativePath = path.relative(__dirname, filePath);
    const { changes, configEntries, errors } = previewFile(filePath);
    
    if (errors.length > 0) {
      console.log(chalk.red(`❌ ${relativePath}`));
      errors.forEach(error => {
        console.log(chalk.red(`   Error: ${error}`));
      });
      console.log();
      return;
    }
    
    if (changes.length === 0) {
      console.log(chalk.dim(`⏸️  ${relativePath} - No changes needed`));
      return;
    }
    
    console.log(chalk.green(`📝 ${relativePath}`));
    console.log(chalk.gray(`   ${changes.length} change${changes.length !== 1 ? 's' : ''} will be made:`));
    
    changes.slice(0, 5).forEach(change => {
      const lineStr = chalk.dim(`Line ${change.line}:`);
      const categoryBadge = chalk.bgBlue.white(` ${change.category} `);
      
      console.log(`   ${lineStr} ${categoryBadge} ${chalk.red(change.original)} → ${chalk.green(change.replacement)}`);
    });
    
    if (changes.length > 5) {
      console.log(chalk.dim(`   ... and ${changes.length - 5} more`));
    }
    
    // Merge config entries
    Object.keys(configEntries).forEach(category => {
      Object.assign(allConfigEntries[category], configEntries[category]);
    });
    
    totalChanges += changes.length;
    console.log();
  });

  // Show summary
  console.log(chalk.blue.bold('📊 SUMMARY'));
  console.log(chalk.gray(`Files to process: ${jsFiles.length}`));
  console.log(chalk.gray(`Total changes: ${totalChanges}`));
  console.log();
  
  console.log(chalk.blue.bold('📋 Configuration entries to be created:'));
  Object.keys(allConfigEntries).forEach(category => {
    const count = Object.keys(allConfigEntries[category]).length;
    if (count > 0) {
      console.log(`   ${chalk.cyan(category.padEnd(12))} ${count} entries`);
    }
  });
  
  console.log();
  console.log(chalk.blue.bold('🎯 Sample configuration entries:'));
  
  Object.keys(allConfigEntries).forEach(category => {
    const entries = Object.entries(allConfigEntries[category]);
    if (entries.length > 0) {
      console.log(chalk.cyan(`\n   ${category}.yaml:`));
      entries.slice(0, 3).forEach(([key, value]) => {
        console.log(chalk.gray(`     ${key}: ${JSON.stringify(value)}`));
      });
      if (entries.length > 3) {
        console.log(chalk.dim(`     ... and ${entries.length - 3} more`));
      }
    }
  });
  
  console.log();
  console.log(chalk.yellow('⚠️  This is a preview. Run') + chalk.bold(' npm run extract ') + chalk.yellow('to apply changes.'));
  console.log(chalk.gray('💡 Tip: Make sure to backup your code before running the extraction!'));
}

if (require.main === module) {
  displayPreview();
}