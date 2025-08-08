// llm-helper.js - Optional LLM integration for better variable naming
const fs = require('fs');
const path = require('path');

class LLMVariableNameGenerator {
  constructor(apiKey = null, model = 'claude-sonnet-4-20250514') {
    this.apiKey = apiKey;
    this.model = model;
    this.cache = new Map(); // Cache results to avoid duplicate API calls
  }

  // Generate better variable names using LLM
  async generateVariableName(value, category, context, filePath) {
    const cacheKey = `${category}:${value}:${context}`;
    
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey);
    }

    // If no API key provided, use enhanced local algorithm
    if (!this.apiKey) {
      return this.generateLocalVariableName(value, category, context, filePath);
    }

    try {
      const prompt = this.createPrompt(value, category, context, filePath);
      const response = await this.callLLM(prompt);
      const variableName = this.parseResponse(response);
      
      this.cache.set(cacheKey, variableName);
      return variableName;
    } catch (error) {
      console.warn(`LLM naming failed for ${value}: ${error.message}`);
      return this.generateLocalVariableName(value, category, context, filePath);
    }
  }

  createPrompt(value, category, context, filePath) {
    const fileName = path.basename(filePath, path.extname(filePath));
    
    return `You are helping create variable names for a configurable React/React Native app template system.

Context:
- File: ${fileName}
- Category: ${category}
- Value: "${value}"
- Context: ${context || 'none'}

Generate a clear, descriptive variable name that:
1. Uses SCREAMING_SNAKE_CASE
2. Starts with category prefix (${category.toUpperCase()}_)
3. Is descriptive but concise
4. Follows common naming conventions
5. Avoids generic names like "VALUE" or "TEXT"

Examples:
- For color "#FF0000" in button context: "COLOR_BUTTON_PRIMARY_RED"
- For string "Sign Up" in button: "STRING_BUTTON_SIGNUP_TEXT"
- For dimension "16px" in padding: "DIMENSION_PADDING_MEDIUM"

Respond with ONLY the variable name, no explanation.`;
  }

  async callLLM(prompt) {
    if (!this.apiKey) {
      throw new Error('No API key provided');
    }

    // Example for Anthropic Claude API
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: this.model,
        max_tokens: 100,
        messages: [{
          role: 'user',
          content: prompt
        }]
      })
    });

    if (!response.ok) {
      throw new Error(`API request failed: ${response.status}`);
    }

    const data = await response.json();
    return data.content[0].text;
  }

  parseResponse(response) {
    // Extract the variable name from the response
    const lines = response.trim().split('\n');
    const variableName = lines[0].trim();
    
    // Validate the variable name
    if (!/^[A-Z][A-Z0-9_]*$/.test(variableName)) {
      throw new Error(`Invalid variable name format: ${variableName}`);
    }
    
    return variableName;
  }

  generateLocalVariableName(value, category, context, filePath) {
    const fileName = path.basename(filePath, path.extname(filePath));
    let name = '';

    switch (category) {
      case 'strings':
        if (value.length <= 3) {
          name = `STRING_SHORT_${value.replace(/[^A-Z0-9]/g, '').toUpperCase()}`;
        } else if (/^(ok|yes|no|cancel|save|delete|edit|add|new|back|next|done|close|open)$/i.test(value)) {
          name = `STRING_ACTION_${value.toUpperCase()}`;
        } else if (/button|click|tap/i.test(context)) {
          name = `STRING_BUTTON_${this.sanitizeName(value)}`;
        } else if (/title|header|heading/i.test(context)) {
          name = `STRING_TITLE_${this.sanitizeName(value)}`;
        } else if (/placeholder/i.test(context)) {
          name = `STRING_PLACEHOLDER_${this.sanitizeName(value)}`;
        } else if (/error|fail/i.test(value)) {
          name = `STRING_ERROR_${this.sanitizeName(value)}`;
        } else if (/success|complete/i.test(value)) {
          name = `STRING_SUCCESS_${this.sanitizeName(value)}`;
        } else {
          name = `STRING_${this.sanitizeName(value)}`;
        }
        break;

      case 'colors':
        if (/^#([A-Fa-f0-9]{6})$/.test(value)) {
          const colorName = this.hexToColorName(value);
          name = `COLOR_${colorName}`;
        } else if (/primary/i.test(value)) {
          name = 'COLOR_PRIMARY';
        } else if (/secondary/i.test(value)) {
          name = 'COLOR_SECONDARY';
        } else if (/background|bg-/i.test(value)) {
          name = `COLOR_BACKGROUND_${this.sanitizeName(value)}`;
        } else if (/text/i.test(value)) {
          name = `COLOR_TEXT_${this.sanitizeName(value)}`;
        } else {
          name = `COLOR_${this.sanitizeName(value)}`;
        }
        break;

      case 'dimensions':
        if (/width/i.test(context)) {
          name = `DIMENSION_WIDTH_${this.sanitizeName(value)}`;
        } else if (/height/i.test(context)) {
          name = `DIMENSION_HEIGHT_${this.sanitizeName(value)}`;
        } else if (/margin/i.test(context)) {
          name = `DIMENSION_MARGIN_${this.sanitizeName(value)}`;
        } else if (/padding/i.test(context)) {
          name = `DIMENSION_PADDING_${this.sanitizeName(value)}`;
        } else if (/font.*size/i.test(context)) {
          name = `DIMENSION_FONT_SIZE_${this.sanitizeName(value)}`;
        } else if (/border.*width/i.test(context)) {
          name = `DIMENSION_BORDER_WIDTH_${this.sanitizeName(value)}`;
        } else if (/radius/i.test(context)) {
          name = `DIMENSION_BORDER_RADIUS_${this.sanitizeName(value)}`;
        } else {
          name = `DIMENSION_${this.sanitizeName(value)}`;
        }
        break;

      case 'layout':
        if (/^flex/i.test(value)) {
          name = `LAYOUT_FLEX_${this.sanitizeName(value)}`;
        } else if (/^grid/i.test(value)) {
          name = `LAYOUT_GRID_${this.sanitizeName(value)}`;
        } else if (/position|absolute|relative|fixed/i.test(value)) {
          name = `LAYOUT_POSITION_${this.sanitizeName(value)}`;
        } else if (/margin|padding/i.test(value)) {
          name = `LAYOUT_SPACING_${this.sanitizeName(value)}`;
        } else {
          name = `LAYOUT_${this.sanitizeName(value)}`;
        }
        break;

      case 'features':
        name = `FEATURE_${fileName.toUpperCase()}_${this.sanitizeName(context || 'FLAG')}`;
        break;

      default:
        name = `${category.toUpperCase()}_${this.sanitizeName(value)}`;
    }

    return name;
  }

  sanitizeName(value) {
    return value
      .toString()
      .replace(/[^a-zA-Z0-9\s]/g, ' ')
      .trim()
      .split(/\s+/)
      .join('_')
      .toUpperCase()
      .substring(0, 30); // Limit length
  }

  hexToColorName(hex) {
    const colorMap = {
      '#FF0000': 'RED',
      '#00FF00': 'GREEN',
      '#0000FF': 'BLUE',
      '#FFFFFF': 'WHITE',
      '#000000': 'BLACK',
      '#808080': 'GRAY',
      '#FFFF00': 'YELLOW',
      '#FF00FF': 'MAGENTA',
      '#00FFFF': 'CYAN',
      '#FFA500': 'ORANGE',
      '#800080': 'PURPLE',
      '#FFC0CB': 'PINK'
    };

    return colorMap[hex.toUpperCase()] || `HEX_${hex.substring(1)}`;
  }

  // Batch process multiple values
  async generateVariableNames(items) {
    const results = [];
    
    for (const item of items) {
      const { value, category, context, filePath } = item;
      const variableName = await this.generateVariableName(value, category, context, filePath);
      results.push({ ...item, variableName });
    }
    
    return results;
  }

  // Save cache to file for reuse
  saveCache(filePath = './variable-name-cache.json') {
    const cacheObject = Object.fromEntries(this.cache);
    fs.writeFileSync(filePath, JSON.stringify(cacheObject, null, 2));
  }

  // Load cache from file
  loadCache(filePath = './variable-name-cache.json') {
    if (fs.existsSync(filePath)) {
      const cacheObject = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      this.cache = new Map(Object.entries(cacheObject));
    }
  }
}

module.exports = LLMVariableNameGenerator;

// Example usage:
if (require.main === module) {
  async function example() {
    const generator = new LLMVariableNameGenerator();
    
    // Load existing cache
    generator.loadCache();
    
    const testItems = [
      { value: 'Sign Up', category: 'strings', context: 'button', filePath: './src/LoginScreen.js' },
      { value: '#FF5733', category: 'colors', context: 'backgroundColor', filePath: './src/Button.js' },
      { value: '16px', category: 'dimensions', context: 'padding', filePath: './src/Card.js' },
      { value: 'flex-row justify-center', category: 'layout', context: 'className', filePath: './src/Container.js' }
    ];
    
    const results = await generator.generateVariableNames(testItems);
    
    console.log('Generated variable names:');
    results.forEach(item => {
      console.log(`${item.value} -> ${item.variableName}`);
    });
    
    // Save cache for reuse
    generator.saveCache();
  }
  
  example().catch(console.error);
}