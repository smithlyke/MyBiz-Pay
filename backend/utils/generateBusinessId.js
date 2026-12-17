
//  Impoting Node'sbuilt-in 'crypto' tool
const crypto = require("crypto");

// Create a random 6-digit business code
const generateBusinessId = () => {
    const randomNum = crypto.randomInt(100000, 999999);
    return `PB-${randomNum}`;
};

module.exports = generateBusinessId;