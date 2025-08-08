const style = require('./config/style.yaml');

module.exports = {
  theme: {
    extend: {
      colors: {
        primary: style.BACKGROUND_COLOR,
        text: style.TEXT_COLOR,
      },
    },
  },
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
};