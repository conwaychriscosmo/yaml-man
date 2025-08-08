#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');
const chalk = require('chalk');
const inquirer = require('inquirer');

const CONFIG_DIR = path.join(__dirname, 'config');
const TEMPLATES_DIR = path.join(__dirname, 'templates');

// Ensure templates directory exists
if (!fs.existsSync(TEMPLATES_DIR)) {
  fs.mkdirSync(TEMPLATES_DIR, { recursive: true });
}

// Predefined app templates
const APP_TEMPLATES = {
  'uber-for-dogs': {
    name: 'Uber for Dogs',
    description: 'Dog walking and pet services app',
    colors: {
      COLOR_PRIMARY: '#FF6B6B',
      COLOR_SECONDARY: '#4ECDC4', 
      COLOR_BACKGROUND: '#F8F9FA',
      COLOR_TEXT_PRIMARY: '#2C3E50',
      COLOR_SUCCESS: '#2ECC71',
      COLOR_WARNING: '#F39C12',
      COLOR_ERROR: '#E74C3C'
    },
    strings: {
      STRING_APP_NAME: 'DogGo',
      STRING_BUTTON_BOOK_NOW: 'Book a Walk',
      STRING_BUTTON_SIGN_UP: 'Join DogGo',
      STRING_WELCOME_MESSAGE: 'Professional dog walking at your fingertips',
      STRING_SLOGAN: 'Happy dogs, happy owners'
    },
    dimensions: {
      DIMENSION_BUTTON_HEIGHT: '48px',
      DIMENSION_CARD_RADIUS: '12px',
      DIMENSION_SPACING_LARGE: '24px',
      DIMENSION_SPACING_MEDIUM: '16px',
      DIMENSION_SPACING_SMALL: '8px'
    }
  },
  
  'food-delivery': {
    name: 'Food Delivery App',
    description: 'Restaurant and food delivery service',
    colors: {
      COLOR_PRIMARY: '#FF5722',
      COLOR_SECONDARY: '#FFC107',
      COLOR_BACKGROUND: '#FFFFFF',
      COLOR_TEXT_PRIMARY: '#212121',
      COLOR_SUCCESS: '#4CAF50',
      COLOR_WARNING: '#FF9800',
      COLOR_ERROR: '#F44336'
    },
    strings: {
      STRING_APP_NAME: 'QuickEats',
      STRING_BUTTON_ORDER_NOW: 'Order Now',
      STRING_BUTTON_SIGN_UP: 'Start Ordering',
      STRING_WELCOME_MESSAGE: 'Delicious food delivered fast',
      STRING_SLOGAN: 'Your favorite meals, delivered'
    },
    dimensions: {
      DIMENSION_BUTTON_HEIGHT: '50px',
      DIMENSION_CARD_RADIUS: '8px',
      DIMENSION_SPACING_LARGE: '20px',
      DIMENSION_SPACING_MEDIUM: '12px',
      DIMENSION_SPACING_SMALL: '6px'
    }
  },
  
  'fitness-tracker': {
    name: 'Fitness Tracker',
    description: 'Health and workout tracking app',
    colors: {
      COLOR_PRIMARY: '#8E24AA',
      COLOR_SECONDARY: '#00BCD4',
      COLOR_BACKGROUND: '#F5F5F5',
      COLOR_TEXT_PRIMARY: '#263238',
      COLOR_SUCCESS: '#66BB6A',
      COLOR_WARNING: '#FFA726',
      COLOR_ERROR: '#EF5350'
    },
    strings: {
      STRING_APP_NAME: 'FitTrack',
      STRING_BUTTON_START_WORKOUT: 'Start Workout',
      STRING_BUTTON_SIGN_UP: 'Join FitTrack',
      STRING_WELCOME_MESSAGE: 'Track your fitness journey',
      STRING_SLOGAN: 'Get stronger every day'
    },
    dimensions: {
      DIMENSION_BUTTON_HEIGHT: '44px',
      DIMENSION_CARD_RADIUS: '16px',
      DIMENSION_SPACING_LARGE: '28px',
      DIMENSION_SPACING_MEDIUM: '16px',
      DIMENSION_SPACING_SMALL: '8px'
    }
  },
  
  'dating-app': {
    name: 'Dating App',
    description: 'Social dating and matching app',
    colors: {
      COLOR_PRIMARY: '#E91E63',
      COLOR_SECONDARY: '#9C27B0',
      COLOR_BACKGROUND: '#FAFAFA',
      COLOR_TEXT_PRIMARY: '#424242',
      COLOR_SUCCESS: '#4CAF50',
      COLOR_WARNING: '#FF9800',
      COLOR_ERROR: '#F44336'
    },
    strings: {
      STRING_APP_NAME: 'LoveLink',
      STRING_BUTTON_MATCH: 'Like',
      STRING_BUTTON_SIGN_UP: 'Find Love',
      STRING_WELCOME_MESSAGE: 'Find your perfect match',
      STRING_SLOGAN: 'Where hearts connect'
    },
    dimensions: {
      DIMENSION_BUTTON_HEIGHT: '52px',
      DIMENSION_CARD_RADIUS: '20px',
      DIMENSION_SPACING_LARGE: '32px',
      DIMENSION_SPACING_MEDIUM: '20px',
      DIMENSION_SPACING_SMALL: '12px'
    }
  }
};

function loadCurrentConfig() {
  const config = {};
  const configFiles = ['strings.yaml', 'colors.yaml', 'dimensions.yaml', 'layout.yaml', 'features.yaml', 'styles.yaml'];
  
  configFiles.forEach(file => {
    const filePath = path.join(CONFIG_DIR, file);
    const category = path.basename(file, '.yaml');
    
    if (fs.existsSync(filePath)) {
      try {
        config[category] = yaml.load(fs.readFileSync(filePath, 'utf8')) || {};
      } catch (error) {
        console.warn(chalk.yellow(`Warning: Could not load ${file}: ${error.message}`));
        config[category] = {};
      }
    } else {
      config[category] = {};
    }
  });
  
  return config;
}

function saveConfig(config, templateName = null) {
  const targetDir = templateName ? path.join(TEMPLATES_DIR, templateName) : CONFIG_DIR;
  
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }
  
  Object.keys(config).forEach(category => {
    const filePath = path.join(targetDir, `${category}.yaml`);
    
    try {
      fs.writeFileSync(filePath, yaml.dump(config[category], {
        lineWidth: 100,
        quotingType: '"',
        forceQuotes: false
      }));
    } catch (error) {
      console.error(chalk.red(`Error saving ${category}.yaml: ${error.message}`));
    }
  });
}

function mergeConfigs(baseConfig, templateConfig) {
  const merged = JSON.parse(JSON.stringify(baseConfig)); // Deep clone
  
  Object.keys(templateConfig).forEach(category => {
    if (!merged[category]) {
      merged[category] = {};
    }
    Object.assign(merged[category], templateConfig[category]);
  });
  
  return merged;
}

async function createCustomTemplate() {
  console.log(chalk.blue.bold('🎨 Create Custom App Template\n'));
  
  const answers = await inquirer.prompt([
    {
      type: 'input',
      name: 'templateName',
      message: 'Template name (kebab-case):',
      validate: (input) => {
        if (!input.trim()) return 'Template name is required';
        if (!/^[a-z0-9-]+$/.test(input)) return 'Use kebab-case (lowercase letters, numbers, hyphens only)';
        return true;
      }
    },
    {
      type: 'input',
      name: 'displayName',
      message: 'Display name:'
    },
    {
      type: 'input',
      name: 'description',
      message: 'Description:'
    },
    {
      type: 'input',
      name: 'appName',
      message: 'App name:',
      default: (answers) => answers.displayName
    },
    {
      type: 'input',
      name: 'primaryColor',
      message: 'Primary color (hex):',
      default: '#007AFF',
      validate: (input) => {
        if (!/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(input)) {
          return 'Please enter a valid hex color (e.g., #007AFF)';
        }
        return true;
      }
    },
    {
      type: 'input',
      name: 'secondaryColor',
      message: 'Secondary color (hex):',
      default: '#34C759',
      validate: (input) => {
        if (!/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(input)) {
          return 'Please enter a valid hex color (e.g., #34C759)';
        }
        return true;
      }
    },
    {
      type: 'input',
      name: 'welcomeMessage',
      message: 'Welcome message:',
      default: 'Welcome to your app'
    },
    {
      type: 'input',
      name: 'signupButtonText',
      message: 'Sign up button text:',
      default: 'Get Started'
    }
  ]);
  
  // Create template configuration
  const templateConfig = {
    colors: {
      COLOR_PRIMARY: answers.primaryColor,
      COLOR_SECONDARY: answers.secondaryColor,
      COLOR_BACKGROUND: '#FFFFFF',
      COLOR_TEXT_PRIMARY: '#000000',
      COLOR_SUCCESS: '#34C759',
      COLOR_WARNING: '#FF9500',
      COLOR_ERROR: '#FF3B30'
    },
    strings: {
      STRING_APP_NAME: answers.appName,
      STRING_WELCOME_MESSAGE: answers.welcomeMessage,
      STRING_BUTTON_SIGN_UP: answers.signupButtonText,
      STRING_BUTTON_CONTINUE: 'Continue',
      STRING_BUTTON_CANCEL: 'Cancel'
    },
    dimensions: {
      DIMENSION_BUTTON_HEIGHT: '48px',
      DIMENSION_CARD_RADIUS: '12px',
      DIMENSION_SPACING_LARGE: '24px',
      DIMENSION_SPACING_MEDIUM: '16px',
      DIMENSION_SPACING_SMALL: '8px'
    },
    layout: {},
    features: {
      FEATURE_DARK_MODE: false,
      FEATURE_NOTIFICATIONS: true,
      FEATURE_ANALYTICS: true
    },
    styles: {}
  };
  
  // Save template
  saveConfig(templateConfig, answers.templateName);
  
  // Create template info file
  const templateInfo = {
    name: answers.displayName,
    description: answers.description,
    created: new Date().toISOString(),
    version: '1.0.0'
  };
  
  fs.writeFileSync(
    path.join(TEMPLATES_DIR, answers.templateName, 'template.json'),
    JSON.stringify(templateInfo, null, 2)
  );
  
  console.log(chalk.green(`✅ Custom template "${answers.templateName}" created successfully!`));
  return answers.templateName;
}

async function applyTemplate() {
  console.log(chalk.blue.bold('🚀 Apply App Template\n'));
  
  // Get available templates
  const predefinedTemplates = Object.keys(APP_TEMPLATES);
  const customTemplates = [];
  
  if (fs.existsSync(TEMPLATES_DIR)) {
    fs.readdirSync(TEMPLATES_DIR).forEach(dir => {
      const templatePath = path.join(TEMPLATES_DIR, dir);
      if (fs.statSync(templatePath).isDirectory() && fs.existsSync(path.join(templatePath, 'template.json'))) {
        customTemplates.push(dir);
      }
    });
  }
  
  const allTemplates = [
    ...predefinedTemplates.map(t => `${t} (predefined)`),
    ...customTemplates.map(t => `${t} (custom)`)
  ];
  
  if (allTemplates.length === 0) {
    console.log(chalk.yellow('No templates available. Create one first!'));
    return;
  }
  
  const { selectedTemplate } = await inquirer.prompt([
    {
      type: 'list',
      name: 'selectedTemplate',
      message: 'Choose a template:',
      choices: allTemplates
    }
  ]);
  
  const templateName = selectedTemplate.split(' ')[0];
  const isPredefined = selectedTemplate.includes('(predefined)');
  
  let templateConfig;
  
  if (isPredefined) {
    templateConfig = APP_TEMPLATES[templateName];
  } else {
    // Load custom template
    templateConfig = {};
    const templateDir = path.join(TEMPLATES_DIR, templateName);
    
    ['strings.yaml', 'colors.yaml', 'dimensions.yaml', 'layout.yaml', 'features.yaml', 'styles.yaml'].forEach(file => {
      const filePath = path.join(templateDir, file);
      const category = path.basename(file, '.yaml');
      
      if (fs.existsSync(filePath)) {
        try {
          templateConfig[category] = yaml.load(fs.readFileSync(filePath, 'utf8')) || {};
        } catch (error) {
          console.warn(chalk.yellow(`Warning: Could not load ${file}: ${error.message}`));
          templateConfig[category] = {};
        }
      } else {
        templateConfig[category] = {};
      }
    });
  }
  
  // Ask for merge strategy
  const currentConfig = loadCurrentConfig();
  const hasExistingConfig = Object.values(currentConfig).some(cat => Object.keys(cat).length > 0);
  
  let mergeStrategy = 'replace';
  if (hasExistingConfig) {
    const { strategy } = await inquirer.prompt([
      {
        type: 'list',
        name: 'strategy',
        message: 'Existing configuration found. How should we apply the template?',
        choices: [
          { name: 'Replace existing config', value: 'replace' },
          { name: 'Merge with existing (template takes priority)', value: 'merge-template' },
          { name: 'Merge with existing (keep existing values)', value: 'merge-keep' }
        ]
      }
    ]);
    mergeStrategy = strategy;
  }
  
  let finalConfig;
  switch (mergeStrategy) {
    case 'replace':
      finalConfig = templateConfig;
      break;
    case 'merge-template':
      finalConfig = mergeConfigs(currentConfig, templateConfig);
      break;
    case 'merge-keep':
      finalConfig = mergeConfigs(templateConfig, currentConfig);
      break;
  }
  
  // Apply the configuration
  saveConfig(finalConfig);
  
  console.log(chalk.green('✅ Template applied successfully!'));
  console.log(chalk.blue('\n📊 Configuration Summary:'));
  
  Object.keys(finalConfig).forEach(category => {
    const count = Object.keys(finalConfig[category]).length;
    if (count > 0) {
      console.log(`   ${chalk.cyan(category.padEnd(12))} ${count} entries`);
    }
  });
  
  console.log(chalk.yellow('\n💡 Next steps:'));
  console.log('   1. Run your app to see the changes');
  console.log('   2. Customize the configuration files as needed');
  console.log('   3. Run `npm run validate` to check everything is working');
}

async function listTemplates() {
  console.log(chalk.blue.bold('📋 Available Templates\n'));
  
  // Predefined templates
  console.log(chalk.cyan.bold('Predefined Templates:'));
  Object.entries(APP_TEMPLATES).forEach(([key, template]) => {
    console.log(`   ${chalk.green('●')} ${chalk.bold(key)}`);
    console.log(`     ${chalk.gray(template.description)}`);
    console.log(`     Colors: ${Object.keys(template.colors).length}, Strings: ${Object.keys(template.strings).length}`);
    console.log();
  });
  
  // Custom templates
  const customTemplates = [];
  if (fs.existsSync(TEMPLATES_DIR)) {
    fs.readdirSync(TEMPLATES_DIR).forEach(dir => {
      const templatePath = path.join(TEMPLATES_DIR, dir);
      const templateInfoPath = path.join(templatePath, 'template.json');
      
      if (fs.statSync(templatePath).isDirectory() && fs.existsSync(templateInfoPath)) {
        try {
          const templateInfo = JSON.parse(fs.readFileSync(templateInfoPath, 'utf8'));
          customTemplates.push({ dir, info: templateInfo });
        } catch (error) {
          console.warn(chalk.yellow(`Warning: Could not read template info for ${dir}`));
        }
      }
    });
  }
  
  if (customTemplates.length > 0) {
    console.log(chalk.cyan.bold('Custom Templates:'));
    customTemplates.forEach(({ dir, info }) => {
      console.log(`   ${chalk.green('●')} ${chalk.bold(dir)}`);
      console.log(`     ${chalk.gray(info.description || 'No description')}`);
      console.log(`     Created: ${chalk.dim(new Date(info.created).toLocaleDateString())}`);
      console.log();
    });
  } else {
    console.log(chalk.gray('No custom templates found.'));
  }
}

async function main() {
  const args = process.argv.slice(2);
  
  if (args.length === 0) {
    const { action } = await inquirer.prompt([
      {
        type: 'list',
        name: 'action',
        message: 'What would you like to do?',
        choices: [
          { name: '🚀 Apply a template', value: 'apply' },
          { name: '🎨 Create custom template', value: 'create' },
          { name: '📋 List all templates', value: 'list' }
        ]
      }
    ]);
    
    switch (action) {
      case 'apply':
        await applyTemplate();
        break;
      case 'create':
        await createCustomTemplate();
        break;
      case 'list':
        await listTemplates();
        break;
    }
  } else {
    const command = args[0];
    switch (command) {
      case 'apply':
        await applyTemplate();
        break;
      case 'create':
        await createCustomTemplate();
        break;
      case 'list':
        await listTemplates();
        break;
      default:
        console.log(chalk.red(`Unknown command: ${command}`));
        console.log(chalk.gray('Available commands: apply, create, list'));
    }
  }
}

if (require.main === module) {
  main().catch(console.error);
}