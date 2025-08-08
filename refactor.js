#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const acorn = require('acorn');
const jsx = require('acorn-jsx');
const walk = require('acorn-walk');
const yaml = require('js-yaml');
const cliProgress = require('cli-progress');

const SRC_DIR = path.join(__dirname, 'src');
const CONFIG_DIR = path.join(__dirname, 'config');

// Ensure config directory exists
if (!fs.existsSync(CONFIG_DIR)) {
  fs.mkdirSync(CONFIG_DIR, { recursive: true });
}

const configPaths = {
  strings: path.join(CONFIG_DIR, 'strings.yaml'),
  colors: path.join(CONFIG_DIR, 'colors.yaml'),
  dimensions: path.join(CONFIG_DIR, 'dimensions.yaml'),
  layout: path.join(CONFIG_DIR, 'layout.yaml'),
  features: path.join(CONFIG_DIR, 'features.yaml'),
  styles: path.join(CONFIG_DIR, 'styles.yaml')
};

const jsFiles = [];
const processedValues = new Set(); // Prevent duplicates

function findJsFiles(dir) {
  if (!fs.existsSync(dir)) {
    console.error(`Source directory ${dir} does not exist!`);
    return;
  }
  
  const files = fs.readdirSync(dir);
  for (const f of files) {
    const fullPath = path.join(dir, f);
    try {
      if (fs.statSync(fullPath).isDirectory()) {
        findJsFiles(fullPath);
      } else if (/\.(jsx?|tsx?)$/.test(f)) {
        jsFiles.push(fullPath);
      }
    } catch (error) {
      console.warn(`Warning: Could not process ${fullPath}: ${error.message}`);
    }
  }
}

// Load or initialize YAML configs
function loadYaml(filePath) {
  try {
    return fs.existsSync(filePath)
      ? yaml.load(fs.readFileSync(filePath, 'utf8')) || {}
      : {};
  } catch (error) {
    console.warn(`Warning: Could not load ${filePath}: ${error.message}`);
    return {};
  }
}

function saveYaml(filePath, data) {
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filePath, yaml.dump(data, { 
      lineWidth: 100,
      quotingType: '"',
      forceQuotes: false
    }));
  } catch (error) {
    console.error(`Error saving ${filePath}: ${error.message}`);
  }
}

function generateWrapperFile(name, keys) {
  const content = `// Auto-generated configuration wrapper
const ${name}Config = require('./config/${name}.yaml');
module.exports = ${name}Config;
`;
  fs.writeFileSync(path.join(__dirname, `${name}.js`), content);
}

function generateConfigAggregator() {
  const content = `// Auto-generated configuration aggregator
const strings = require('./config/strings.yaml');
const colors = require('./config/colors.yaml');
const dimensions = require('./config/dimensions.yaml');
const layout = require('./config/layout.yaml');
const features = require('./config/features.yaml');
const styles = require('./config/styles.yaml');

const config = {
  STRINGS: strings,
  COLORS: colors,
  DIMENSIONS: dimensions,
  LAYOUT: layout,
  FEATURES: features,
  STYLES: styles
};

module.exports = config;
`;
  fs.writeFileSync(path.join(__dirname, 'config.js'), content);
}

// Enhanced variable name generation with better categorization
function createVarName(prefix, val, context = '') {
  const baseVal = val.toString();
  let cleanVal = baseVal
    .replace(/[^a-zA-Z0-9\s\-_]/g, ' ')
    .trim()
    .split(/\s+/)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join('')
    .replace(/[^A-Za-z0-9]/g, '');
  
  if (!cleanVal) {
    cleanVal = `Value${Math.random().toString(36).substr(2, 5)}`;
  }
  
  return `${prefix}_${cleanVal}`;
}

// Detect value types and categorize them
function categorizeValue(value, context = '') {
  if (typeof value === 'boolean') {
    return 'features';
  }
  
  if (typeof value === 'string') {
    // Color patterns
    if (/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(value) || 
        /^rgb\(/i.test(value) || 
        /^rgba\(/i.test(value) ||
        /^hsl\(/i.test(value) ||
        ['red', 'blue', 'green', 'white', 'black', 'gray', 'yellow', 'purple', 'orange', 'pink'].some(color => value.toLowerCase().includes(color))) {
      return 'colors';
    }
    
    // Dimension patterns
    if (/^\d+(\.\d+)?(px|em|rem|%|vh|vw|dp|pt)$/.test(value) ||
        /^(small|medium|large|xlarge|auto|fill|wrap)$/i.test(value)) {
      return 'dimensions';
    }
    
    // CSS class patterns for layout
    if (/^(flex|grid|absolute|relative|fixed|static|block|inline|hidden|visible|center|left|right|top|bottom|margin|padding|border|rounded|shadow)/.test(value) ||
        context.includes('className') ||
        context.includes('style')) {
      return value.includes('bg-') || value.includes('text-') || value.includes('border-') ? 'colors' : 'layout';
    }
    
    // Default to strings for text content
    if (value.length > 0 && !/^\s*$/.test(value)) {
      return 'strings';
    }
  }
  
  if (typeof value === 'number') {
    return 'dimensions';
  }
  
  return 'styles';
}

// Enhanced LLM integration for variable naming
async function generateSmartVariableName(value, category, context, filePath) {
  try {
    // For now, use a smart local algorithm
    // You can replace this with actual LLM calls later
    const fileName = path.basename(filePath, path.extname(filePath));
    const contextHint = context || '';
    
    let prefix = category.toUpperCase();
    let name = '';
    
    if (category === 'strings') {
      // For strings, try to infer purpose from content
      if (value.length <= 3) {
        name = `SHORT_${value.toUpperCase()}`;
      } else if (/button|click|tap/i.test(value)) {
        name = `BUTTON_${value.replace(/[^a-zA-Z0-9]/g, '_').toUpperCase()}`;
      } else if (/error|fail|invalid/i.test(value)) {
        name = `ERROR_${value.substring(0, 20).replace(/[^a-zA-Z0-9]/g, '_').toUpperCase()}`;
      } else if (/success|complete|done/i.test(value)) {
        name = `SUCCESS_${value.substring(0, 20).replace(/[^a-zA-Z0-9]/g, '_').toUpperCase()}`;
      } else {
        name = `TEXT_${value.substring(0, 20).replace(/[^a-zA-Z0-9]/g, '_').toUpperCase()}`;
      }
    } else if (category === 'colors') {
      if (value.includes('primary')) name = 'PRIMARY_COLOR';
      else if (value.includes('secondary')) name = 'SECONDARY_COLOR';
      else if (value.includes('background') || value.includes('bg-')) name = 'BACKGROUND_COLOR';
      else if (value.includes('text')) name = 'TEXT_COLOR';
      else name = createVarName('COLOR', value);
    } else if (category === 'dimensions') {
      if (contextHint.includes('width')) name = 'WIDTH_VALUE';
      else if (contextHint.includes('height')) name = 'HEIGHT_VALUE';
      else if (contextHint.includes('margin')) name = 'MARGIN_VALUE';
      else if (contextHint.includes('padding')) name = 'PADDING_VALUE';
      else name = createVarName('SIZE', value);
    } else {
      name = createVarName(prefix, value);
    }
    
    // Add file context if name might conflict
    if (name.length < 8) {
      name = `${fileName.toUpperCase()}_${name}`;
    }
    
    return name;
  } catch (error) {
    console.warn(`Warning: Could not generate smart name for ${value}: ${error.message}`);
    return createVarName(category.toUpperCase(), value);
  }
}

async function processFile(filePath, configs) {
  const code = fs.readFileSync(filePath, 'utf-8');
  let ast;
  
  try {
    ast = acorn.Parser.extend(jsx()).parse(code, {
      ecmaVersion: 2020,
      sourceType: 'module',
      allowHashBang: true,
      allowReturnOutsideFunction: true
    });
  } catch (error) {
    console.warn(`Warning: Could not parse ${filePath}: ${error.message}`);
    return;
  }

  let output = code;
  const replacements = [];
  const imports = new Set();

  walk.simple(ast, {
    Literal(node) {
      const value = node.value;
      if (value === null || value === undefined) return;
      
      const category = categorizeValue(value, 'literal');
      const key = createVarName(category.toUpperCase(), value);
      
      if (!processedValues.has(`${category}:${key}`)) {
        configs[category][key] = value;
        processedValues.add(`${category}:${key}`);
      }
      
      replacements.push({
        start: node.start,
        end: node.end,
        replacement: `config.${category.toUpperCase()}.${key}`,
        category
      });
    },
    
    TemplateLiteral(node) {
      // Handle template literals with expressions
      if (node.quasis.length > 1) {
        let hasConfigurableContent = false;
        node.quasis.forEach(quasi => {
          const value = quasi.value.cooked;
          if (value && value.trim().length > 0) {
            const category = categorizeValue(value, 'template');
            const key = createVarName(category.toUpperCase(), value);
            
            if (!processedValues.has(`${category}:${key}`)) {
              configs[category][key] = value;
              processedValues.add(`${category}:${key}`);
              hasConfigurableContent = true;
            }
          }
        });
        
        if (hasConfigurableContent) {
          // For now, mark for manual review
          console.log(`Template literal found in ${filePath} at position ${node.start} - may need manual configuration`);
        }
      }
    },
    
    Property(node) {
      // Handle object properties (common in React Native styles)
      if (node.key && node.value && node.value.type === 'Literal') {
        const propertyName = node.key.name || node.key.value;
        const value = node.value.value;
        
        if (value !== null && value !== undefined) {
          let category = categorizeValue(value, propertyName);
          
          // Special handling for style properties
          if (['width', 'height', 'margin', 'padding', 'fontSize', 'borderWidth', 'borderRadius'].includes(propertyName)) {
            category = 'dimensions';
          } else if (['color', 'backgroundColor', 'borderColor', 'shadowColor'].includes(propertyName)) {
            category = 'colors';
          }
          
          const key = createVarName(category.toUpperCase(), `${propertyName}_${value}`);
          
          if (!processedValues.has(`${category}:${key}`)) {
            configs[category][key] = value;
            processedValues.add(`${category}:${key}`);
          }
          
          replacements.push({
            start: node.value.start,
            end: node.value.end,
            replacement: `config.${category.toUpperCase()}.${key}`,
            category
          });
        }
      }
    },
    
    JSXAttribute(node) {
      if (node.value && node.value.type === 'Literal') {
        const attrName = node.name.name;
        const value = node.value.value;
        
        if (attrName === 'className' && typeof value === 'string') {
          // Handle Tailwind/CSS classes
          const classNames = value.split(/\s+/).filter(cls => cls.trim());
          const newClasses = [];
          
          classNames.forEach(cls => {
            const category = cls.includes('bg-') || cls.includes('text-') || cls.includes('border-') ? 'colors' : 'layout';
            const key = createVarName(category.toUpperCase(), cls);
            
            if (!processedValues.has(`${category}:${key}`)) {
              configs[category][key] = cls;
              processedValues.add(`${category}:${key}`);
            }
            
            newClasses.push(`\${config.${category.toUpperCase()}.${key}}`);
          });
          
          if (newClasses.length > 0) {
            replacements.push({
              start: node.value.start,
              end: node.value.end,
              replacement: `{\`${newClasses.join(' ')}\`}`,
              category: 'layout'
            });
          }
        } else {
          // Handle other attributes
          const category = categorizeValue(value, attrName);
          const key = createVarName(category.toUpperCase(), `${attrName}_${value}`);
          
          if (!processedValues.has(`${category}:${key}`)) {
            configs[category][key] = value;
            processedValues.add(`${category}:${key}`);
          }
          
          replacements.push({
            start: node.value.start,
            end: node.value.end,
            replacement: `{config.${category.toUpperCase()}.${key}}`,
            category
          });
        }
      }
    }
  });

  // Apply replacements in reverse order to maintain positions
  if (replacements.length > 0) {
    replacements.sort((a, b) => b.start - a.start);
    
    for (const replacement of replacements) {
      output = output.slice(0, replacement.start) + replacement.replacement + output.slice(replacement.end);
      imports.add(replacement.category);
    }

    // Add import statement if needed
    if (!output.includes(`const config = require(`) && !output.includes(`import config from`)) {
      const configImport = `const config = require('../config');\n`;
      output = configImport + output;
    }

    try {
      fs.writeFileSync(filePath, output);
      console.log(`✅ Processed: ${path.relative(__dirname, filePath)} (${replacements.length} replacements)`);
    } catch (error) {
      console.error(`Error writing file ${filePath}: ${error.message}`);
    }
  }
}

async function main() {
  console.log('🚀 Starting React/React Native app configuration extraction...');
  
  const configs = {
    strings: loadYaml(configPaths.strings),
    colors: loadYaml(configPaths.colors),
    dimensions: loadYaml(configPaths.dimensions),
    layout: loadYaml(configPaths.layout),
    features: loadYaml(configPaths.features),
    styles: loadYaml(configPaths.styles)
  };

  findJsFiles(SRC_DIR);
  
  if (jsFiles.length === 0) {
    console.log('No JavaScript/TypeScript files found in src directory!');
    return;
  }

  console.log(`Found ${jsFiles.length} files to process...`);
  
  const bar = new cliProgress.SingleBar({}, cliProgress.Presets.shades_classic);
  bar.start(jsFiles.length, 0);

  for (let i = 0; i < jsFiles.length; i++) {
    await processFile(jsFiles[i], configs);
    bar.update(i + 1);
  }

  bar.stop();

  // Save all configuration files
  console.log('\n💾 Saving configuration files...');
  
  Object.keys(configs).forEach(configType => {
    if (Object.keys(configs[configType]).length > 0) {
      saveYaml(configPaths[configType], configs[configType]);
      console.log(`   ✅ ${configType}.yaml (${Object.keys(configs[configType]).length} entries)`);
    }
  });

  // Generate wrapper files and aggregator
  generateConfigAggregator();
  console.log('   ✅ config.js aggregator');

  console.log('\n🎉 Configuration extraction complete!');
  console.log(`\n📊 Summary:`);
  console.log(`   Strings: ${Object.keys(configs.strings).length}`);
  console.log(`   Colors: ${Object.keys(configs.colors).length}`);
  console.log(`   Dimensions: ${Object.keys(configs.dimensions).length}`);
  console.log(`   Layout: ${Object.keys(configs.layout).length}`);
  console.log(`   Features: ${Object.keys(configs.features).length}`);
  console.log(`   Styles: ${Object.keys(configs.styles).length}`);
  
  console.log('\n🔧 Next steps:');
  console.log('   1. Review generated YAML files in ./config/');
  console.log('   2. Customize values as needed');
  console.log('   3. Test your app to ensure imports work correctly');
  console.log('   4. Create your "Uber for Dogs" app! 🐕');
}

if (require.main === module) {
  main().catch(console.error);
}