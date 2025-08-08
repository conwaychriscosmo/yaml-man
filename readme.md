# React App Configurator 🚀

Transform any React/React Native application into a highly customizable template system using YAML configuration files. Extract hardcoded values, generate configuration files, and create app variations with ease!

## ✨ Features

- **🔍 Smart Extraction**: Automatically finds and extracts strings, colors, dimensions, layout classes, and feature flags
- **📝 YAML Configuration**: Clean, human-readable configuration files
- **🎨 Template System**: Pre-built templates for common app types (Uber for Dogs, Food Delivery, Dating App, etc.)
- **🔧 LLM Integration**: Optional AI-powered variable naming for better organization
- **✅ Validation**: Built-in validation to ensure configuration integrity
- **📊 Preview Mode**: See what changes will be made before applying them

## 🚀 Quick Start

### Installation

```bash
npm install
# or
yarn install
```

### Basic Usage

1. **Preview Changes** (recommended first step):
```bash
npm run preview
```

2. **Extract Configuration**:
```bash
npm run extract
```

3. **Validate Configuration**:
```bash
npm run validate
```

4. **Apply a Template**:
```bash
npm run generate-template
```

## 📁 Project Structure

```
your-app/
├── src/                    # Your React/React Native source code
├── config/                 # Generated YAML configuration files
│   ├── strings.yaml       # Text content
│   ├── colors.yaml        # Color values
│   ├── dimensions.yaml    # Sizes, margins, padding
│   ├── layout.yaml        # CSS classes, layout styles
│   ├── features.yaml      # Feature flags
│   └── styles.yaml        # Other style properties
├── templates/             # Custom app templates
├── config.js              # Auto-generated config aggregator
├── refactor.js            # Main extraction script
└── package.json           # Dependencies and scripts
```

## 🎯 What Gets Extracted

### Strings (`strings.yaml`)
```yaml
STRING_WELCOME_MESSAGE: "Welcome to our app"
STRING_BUTTON_SIGN_UP: "Sign Up"
STRING_ERROR_INVALID_EMAIL: "Please enter a valid email"
```

### Colors (`colors.yaml`)
```yaml
COLOR_PRIMARY: "#007AFF"
COLOR_BACKGROUND: "#F8F9FA"
COLOR_TEXT_PRIMARY: "#2C3E50"
```

### Dimensions (`dimensions.yaml`)
```yaml
DIMENSION_BUTTON_HEIGHT: "48px"
DIMENSION_CARD_RADIUS: "12px"
DIMENSION_SPACING_LARGE: "24px"
```

### Layout (`layout.yaml`)
```yaml
LAYOUT_FLEX_CENTER: "flex items-center justify-center"
LAYOUT_CARD_SHADOW: "shadow-lg rounded-lg"
```

### Features (`features.yaml`)
```yaml
FEATURE_DARK_MODE: true
FEATURE_NOTIFICATIONS: false
FEATURE_ANALYTICS: true
```

## 🛠️ Available Scripts

| Script | Command | Description |
|--------|---------|-------------|
| Extract | `npm run extract` | Extract configuration from source code |
| Preview | `npm run preview` | Preview changes before applying |
| Validate | `npm run validate` | Validate configuration files |
| Template | `npm run generate-template` | Apply or create app templates |
| Restore | `npm run restore` | Restore original files (if backups exist) |

## 🎨 Template System

### Pre-built Templates

1. **Uber for Dogs** 🐕
   - Dog walking and pet services
   - Warm, friendly colors
   - Pet-focused messaging

2. **Food Delivery** 🍕
   - Restaurant and delivery service
   - Appetizing color scheme
   - Food-focused UI elements

3. **Fitness Tracker** 💪
   - Health and workout tracking
   - Energetic purple/blue theme
   - Motivational messaging

4. **Dating App** 💕
   - Social dating and matching
   - Romantic pink/purple colors
   - Connection-focused copy

### Creating Custom Templates

```bash
npm run generate-template create
```

Follow the interactive prompts to create your own template with:
- Custom app name and branding
- Color scheme
- Welcome messages
- Button text
- Feature flags

### Applying Templates

```bash
npm run generate-template apply
```

Choose from predefined or custom templates and select merge strategy:
- **Replace**: Completely replace existing config
- **Merge (Template Priority)**: Merge configs, template values win
- **Merge (Keep Existing)**: Merge configs, existing values win

## 🔍 Before/After Example

### Before Extraction
```jsx
export default function LoginScreen() {
  return (
    <View style={{ backgroundColor: '#F8F9FA', padding: 24 }}>
      <Text style={{ color: '#2C3E50', fontSize: 24 }}>
        Welcome to DogWalker
      </Text>
      <TouchableOpacity 
        style={{ 
          backgroundColor: '#007AFF',
          height: 48,
          borderRadius: 12 
        }}
      >
        <Text style={{ color: '#FFFFFF' }}>Sign Up</Text>
      </TouchableOpacity>
    </View>
  );
}
```

### After Extraction
```jsx
import config from '../config';

export default function LoginScreen() {
  return (
    <View style={{ 
      backgroundColor: config.COLORS.COLOR_BACKGROUND_LIGHT, 
      padding: config.DIMENSIONS.DIMENSION_SPACING_LARGE 
    }}>
      <Text style={{ 
        color: config.COLORS.COLOR_TEXT_PRIMARY, 
        fontSize: config.DIMENSIONS.DIMENSION_FONT_SIZE_LARGE 
      }}>
        {config.STRINGS.STRING_WELCOME_MESSAGE}
      </Text>
      <TouchableOpacity 
        style={{ 
          backgroundColor: config.COLORS.COLOR_PRIMARY,
          height: config.DIMENSIONS.DIMENSION_BUTTON_HEIGHT,
          borderRadius: config.DIMENSIONS.DIMENSION_CARD_RADIUS 
        }}
      >
        <Text style={{ color: config.COLORS.COLOR_TEXT_BUTTON }}>
          {config.STRINGS.STRING_BUTTON_SIGN_UP}
        </Text>
      </TouchableOpacity>
    </View>
  );
}
```

### Generated Config Files

**config/strings.yaml**
```yaml
STRING_WELCOME_MESSAGE: "Welcome to DogWalker"
STRING_BUTTON_SIGN_UP: "Sign Up"
```

**config/colors.yaml**
```yaml
COLOR_BACKGROUND_LIGHT: "#F8F9FA"
COLOR_TEXT_PRIMARY: "#2C3E50"
COLOR_PRIMARY: "#007AFF"
COLOR_TEXT_BUTTON: "#FFFFFF"
```

**config/dimensions.yaml**
```yaml
DIMENSION_SPACING_LARGE: 24
DIMENSION_FONT_SIZE_LARGE: 24
DIMENSION_BUTTON_HEIGHT: 48
DIMENSION_CARD_RADIUS: 12
```

## 🔧 Advanced Configuration

### LLM Integration

For smarter variable naming, you can integrate with Claude or other LLMs:

```javascript
// In your custom script
const LLMVariableNameGenerator = require('./llm-helper');
const generator = new LLMVariableNameGenerator('your-api-key');

const betterName = await generator.generateVariableName(
  'Sign Up', 
  'strings', 
  'button', 
  './src/LoginScreen.js'
);
// Returns: "STRING_BUTTON_SIGNUP_CTA"
```

### Custom Extraction Rules

Modify `refactor.js` to add custom extraction patterns:

```javascript
// Add custom property detection
if (['iconSize', 'avatarRadius', 'shadowOffset'].includes(propertyName)) {
  category = 'dimensions';
}

// Add custom string categorization
if (/error|fail|invalid/i.test(value)) {
  category = 'error-messages';
}
```

### Validation Rules

Customize validation in `validate-config.js`:

```javascript
// Add custom color validation
function isValidColor(color) {
  // Your custom color validation logic
  return /^#[0-9A-Fa-f]{6}$/.test(color);
}
```

## 📊 Validation Features

The validation system checks for:

- ✅ **YAML Syntax**: Valid YAML structure
- ✅ **Naming Convention**: SCREAMING_SNAKE_CASE variables
- ✅ **Type Safety**: Correct value types for each category
- ✅ **Color Validation**: Valid hex, rgb, hsl, and named colors
- ✅ **Dimension Validation**: Valid CSS units (px, em, rem, %, etc.)
- ✅ **Usage Analysis**: Finds unused config entries
- ✅ **Import Checking**: Ensures proper config imports

## 🚨 Troubleshooting

### Common Issues

1. **"No files found in src directory"**
   - Ensure your source files are in the `src/` folder
   - Check file extensions (`.js`, `.jsx`, `.ts`, `.tsx` supported)

2. **"Parsing error"**
   - Check for syntax errors in your source files
   - Ensure JSX is properly formatted

3. **"Config not working in app"**
   - Verify `config.js` exists in your project root
   - Check that files import config: `import config from '../config'`
   - Run `npm run validate` to check configuration

4. **"Template not applying"**
   - Ensure template files are in the correct format
   - Check YAML syntax in template files
   - Verify config.js is properly imported in your components

### Getting Help

1. Run the preview first: `npm run preview`
2. Check validation: `npm run validate`
3. Look at the generated config files in `config/`
4. Check the console output for warnings and errors

## 🎯 Use Cases

### Perfect For:
- 🏢 **White-label apps**: Create multiple branded versions
- 🎨 **Theme systems**: Easy color/style customization
- 🌍 **Localization prep**: Extract strings for translation
- 🔧 **Configuration management**: Centralized app settings
- 📱 **App templates**: Create reusable app foundations

### Example Apps You Can Create:
- Uber for X (Dogs, Bikes, Boats, etc.)
- Food delivery variations
- Social media apps
- E-commerce platforms
- Fitness/health trackers
- Dating/social apps
- Task management tools

## 🚀 Building "Uber for Dogs"

```bash
# 1. Extract your base ride-sharing app
npm run extract

# 2. Apply the dog-focused template
npm run generate-template apply
# Choose: uber-for-dogs (predefined)

# 3. Customize the generated config
# Edit config/strings.yaml, config/colors.yaml, etc.

# 4. Run your app - it's now Uber for Dogs! 🐕
```

## 📝 Contributing

1. Fork the repository
2. Create your feature branch
3. Add tests for new functionality
4. Ensure all scripts pass validation
5. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details.

---

**Happy coding!** 🎉 Now you can finally build that "Uber for Dogs" app you've been dreaming about! 🐕🚗
