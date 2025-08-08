#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');
const chalk = require('chalk');

const CONFIG_DIR = path.join(__dirname, 'config');
const SRC_DIR = path.join(__dirname, 'src');

const configFiles = [
  'strings.yaml',
  'colors.yaml', 
  'dimensions.yaml',
  'layout.yaml',
  'features.yaml',
  'styles.yaml'
];

function validateYamlFile(filePath, expectedType) {
  const issues = [];
  
  if (!fs.existsSync(filePath)) {
    return [`File ${filePath} does not exist`];
  }
  
  try {
    const content = yaml.load(fs.readFileSync(filePath, 'utf8'));
    
    if (!content || typeof content !== 'object') {
      issues.push('File is empty or not a valid YAML object');
      return issues;
    }
    
    Object.entries(content).forEach(([key, value]) => {
      // Validate key format (should be SCREAMING_SNAKE_CASE)
      if (!/^[A-Z][A-Z0-9_]*$/.test(key)) {
        issues.push(`Invalid key format: "${key}" (should be SCREAMING_SNAKE_CASE)`);
      }
      
      // Type-specific validations
      switch (expectedType) {
        case 'strings':
          if (typeof value !== 'string') {
            issues.push(`Key "${key}": expected string, got ${typeof value}`);
          } else if (value.trim().length === 0) {
            issues.push(`Key "${key}": string is empty or whitespace only`);
          }
          break;
          
        case 'colors':
          if (typeof value !== 'string') {
            issues.push(`Key "${key}": expected string, got ${typeof value}`);
          } else if (!isValidColor(value)) {
            issues.push(`Key "${key}": "${value}" is not a valid color`);
          }
          break;
          
        case 'dimensions':
          if (typeof value !== 'string' && typeof value !== 'number') {
            issues.push(`Key "${key}": expected string or number, got ${typeof value}`);
          } else if (typeof value === 'string' && !isValidDimension(value)) {
            issues.push(`Key "${key}": "${value}" is not a valid dimension`);
          }
          break;
          
        case 'layout':
          if (typeof value !== 'string') {
            issues.push(`Key "${key}": expected string, got ${typeof value}`);
          } else if (value.trim().length === 0) {
            issues.push(`Key "${key}": layout class is empty`);
          }
          break;
          
        case 'features':
          if (typeof value !== 'boolean') {
            issues.push(`Key "${key}": expected boolean, got ${typeof value}`);
          }
          break;
          
        case 'styles':
          // Styles can be various types
          if (value === null || value === undefined) {
            issues.push(`Key "${key}": value is null or undefined`);
          }
          break;
      }
    });
    
  } catch (error) {
    issues.push(`YAML parsing error: ${error.message}`);
  }
  
  return issues;
}

function isValidColor(color) {
  // Hex colors
  if (/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(color)) return true;
  
  // RGB/RGBA
  if (/^rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*(,\s*[\d.]+\s*)?\)$/i.test(color)) return true;
  
  // HSL/HSLA
  if (/^hsla?\(\s*\d+\s*,\s*\d+%\s*,\s*\d+%\s*(,\s*[\d.]+\s*)?\)$/i.test(color)) return true;
  
  // Named colors (basic set)
  const namedColors = ['red', 'blue', 'green', 'white', 'black', 'gray', 'grey', 'yellow', 'purple', 'orange', 'pink', 'brown', 'cyan', 'magenta'];
  if (namedColors.includes(color.toLowerCase())) return true;
  
  // Tailwind-style colors
  if (/^(red|blue|green|yellow|purple|pink|indigo|gray|grey)-(50|100|200|300|400|500|600|700|800|900)$/.test(color)) return true;
  
  return false;
}

function isValidDimension(dimension) {
  // Pixel, em, rem, percentage, viewport units
  if (/^\d+(\.\d+)?(px|em|rem|%|vh|vw|vmin|vmax|pt|pc|in|cm|mm|ex|ch)$/.test(dimension)) return true;
  
  // React Native dimensions
  if (/^\d+(\.\d+)?(dp|pt)?$/.test(dimension)) return true;
  
  // Keywords
  if (['auto', 'inherit', 'initial', 'unset', 'none', 'normal'].includes(dimension.toLowerCase())) return true;
  
  return false;
}

function checkConfigUsage() {
  const issues = [];
  
  if (!fs.existsSync(path.join(__dirname, 'config.js'))) {
    issues.push('config.js aggregator file is missing - run extraction first');
    return issues;
  }
  
  // Check if source files actually import and use config
  function checkSourceFiles(dir) {
    if (!fs.existsSync(dir)) return;
    
    const files = fs.readdirSync(dir);
    for (const file of files) {
      const fullPath = path.join(dir, file);
      
      if (fs.statSync(fullPath).isDirectory()) {
        checkSourceFiles(fullPath);
      } else if (/\.(jsx?|tsx?)$/.test(file)) {
        const content = fs.readFileSync(fullPath, 'utf8');
        
        // Check if file imports config but doesn't use it
        const hasConfigImport = /import.*config.*from|require.*config|const.*config.*=/.test(content);
        const hasConfigUsage = /config\.[A-Z_]+\.[A-Z_]+/.test(content);
        
        if (hasConfigImport && !hasConfigUsage) {
          issues.push(`${path.relative(__dirname, fullPath)}: imports config but doesn't use it`);
        } else if (!hasConfigImport && hasConfigUsage) {
          issues.push(`${path.relative(__dirname, fullPath)}: uses config but doesn't import it`);
        }
      }
    }
  }
  
  checkSourceFiles(SRC_DIR);
  return issues;
}

function findUnusedConfigEntries() {
  const issues = [];
  const allConfigEntries = new Set();
  const usedEntries = new Set();
  
  // Collect all config entries
  configFiles.forEach(configFile => {
    const filePath = path.join(CONFIG_DIR, configFile);
    if (fs.existsSync(filePath)) {
      try {
        const content = yaml.load(fs.readFileSync(filePath, 'utf8'));
        if (content && typeof content === 'object') {
          Object.keys(content).forEach(key => {
            const category = path.basename(configFile, '.yaml').toUpperCase();
            allConfigEntries.add(`${category}.${key}`);
          });
        }
      } catch (error) {
        // Already handled in validateYamlFile
      }
    }
  });
  
  // Find used entries in source files
  function checkUsage(dir) {
    if (!fs.existsSync(dir)) return;
    
    const files = fs.readdirSync(dir);
    for (const file of files) {
      const fullPath = path.join(dir, file);
      
      if (fs.statSync(fullPath).isDirectory()) {
        checkUsage(fullPath);
      } else if (/\.(jsx?|tsx?)$/.test(file)) {
        const content = fs.readFileSync(fullPath, 'utf8');
        
        // Find config usage patterns
        const matches = content.match(/config\.([A-Z_]+)\.([A-Z_]+)/g) || [];
        matches.forEach(match => {
          const [, category, key] = match.match(/config\.([A-Z_]+)\.([A-Z_]+)/);
          usedEntries.add(`${category}.${key}`);
        });
      }
    }
  }
  
  checkUsage(SRC_DIR);
  
  // Find unused entries
  allConfigEntries.forEach(entry => {
    if (!usedEntries.has(entry)) {
      issues.push(`Unused config entry: ${entry}`);
    }
  });
  
  return issues;
}

function validateConfiguration() {
  console.log(chalk.blue.bold('🔍 Validating Configuration Files\n'));
  
  let hasErrors = false;
  let totalIssues = 0;
  
  // Validate each config file
  configFiles.forEach(configFile => {
    const filePath = path.join(CONFIG_DIR, configFile);
    const configType = path.basename(configFile, '.yaml');
    const issues = validateYamlFile(filePath, configType);
    
    if (issues.length === 0) {
      console.log(chalk.green(`✅ ${configFile} - Valid`));
    } else {
      console.log(chalk.red(`❌ ${configFile} - ${issues.length} issue${issues.length !== 1 ? 's' : ''}`));
      issues.forEach(issue => {
        console.log(chalk.red(`   • ${issue}`));
      });
      hasErrors = true;
      totalIssues += issues.length;
    }
  });
  
  console.log();
  
  // Check config usage
  console.log(chalk.blue.bold('🔗 Checking Configuration Usage'));
  const usageIssues = checkConfigUsage();
  
  if (usageIssues.length === 0) {
    console.log(chalk.green('✅ Configuration usage looks good'));
  } else {
    console.log(chalk.yellow(`⚠️  ${usageIssues.length} usage issue${usageIssues.length !== 1 ? 's' : ''}`));
    usageIssues.forEach(issue => {
      console.log(chalk.yellow(`   • ${issue}`));
    });
    totalIssues += usageIssues.length;
  }
  
  console.log();
  
  // Check for unused entries
  console.log(chalk.blue.bold('🗑️  Checking for Unused Entries'));
  const unusedIssues = findUnusedConfigEntries();
  
  if (unusedIssues.length === 0) {
    console.log(chalk.green('✅ No unused configuration entries found'));
  } else {
    console.log(chalk.yellow(`⚠️  ${unusedIssues.length} unused entries found`));
    unusedIssues.forEach(issue => {
      console.log(chalk.dim(`   • ${issue}`));
    });
    // Don't count unused entries as critical issues
  }
  
  console.log();
  
  // Summary
  if (hasErrors) {
    console.log(chalk.red.bold(`❌ Validation failed with ${totalIssues} critical issue${totalIssues !== 1 ? 's' : ''}`));
    process.exit(1);
  } else {
    console.log(chalk.green.bold('✅ Configuration validation passed!'));
    if (unusedIssues.length > 0) {
      console.log(chalk.dim('💡 Consider cleaning up unused entries to keep configs tidy'));
    }
  }
}

if (require.main === module) {
  validateConfiguration();
}