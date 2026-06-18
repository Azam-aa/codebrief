const { makeTable } = require('../utils/formatter');

// Hardcoded knowledge map of 68 common packages across JavaScript, Python, Java, and Go ecosystems.
const PACKAGE_MAP = {
  // Web Frameworks
  'express': { category: 'Web Framework', desc: 'Web framework for Node.js HTTP servers' },
  'react': { category: 'UI', desc: 'UI component library by Meta' },
  'react-dom': { category: 'UI', desc: 'React package for working with the DOM' },
  'next': { category: 'Web Framework', desc: 'The React Framework for production web apps' },
  'vue': { category: 'UI', desc: 'Progressive JavaScript framework for building user interfaces' },
  'nuxt': { category: 'Web Framework', desc: 'The Intuitive Vue Framework' },
  'fastify': { category: 'Web Framework', desc: 'Fast and low overhead web framework for Node.js' },
  'koa': { category: 'Web Framework', desc: 'Next generation web framework for Node.js' },
  'django': { category: 'Web Framework', desc: 'Python full-stack web framework' },
  'flask': { category: 'Web Framework', desc: 'Python micro web framework' },
  'fastapi': { category: 'Web Framework', desc: 'Python API web framework based on pydantic' },
  'gin': { category: 'Web Framework', desc: 'Fast HTTP web framework for Go' },
  'echo': { category: 'Web Framework', desc: 'High performance, extensible, minimalist Go web framework' },
  'fiber': { category: 'Web Framework', desc: 'Express-inspired Go web framework' },
  'spring-boot-starter-web': { category: 'Web Framework', desc: 'Spring Boot MVC web framework starter pack' },

  // Databases & ORMs
  'spring-boot-starter-data-jpa': { category: 'Database', desc: 'Spring Boot JPA data persistence starter' },
  'hibernate': { category: 'Database', desc: 'Java ORM framework for database mapping' },
  'mongoose': { category: 'Database', desc: 'MongoDB ODM for Node.js' },
  'mongodb': { category: 'Database', desc: 'Official MongoDB driver for Node.js' },
  'pg': { category: 'Database', desc: 'PostgreSQL client for Node.js' },
  'mysql2': { category: 'Database', desc: 'MySQL client for Node.js with Promise support' },
  'sqlite3': { category: 'Database', desc: 'SQLite client for Node.js' },
  'sequelize': { category: 'Database', desc: 'Promise-based Node.js ORM for Postgres, MySQL, SQLite' },
  'prisma': { category: 'Database', desc: 'Next-generation Node.js and TypeScript ORM tool' },
  '@prisma/client': { category: 'Database', desc: 'Auto-generated database client for Prisma' },
  'gorm': { category: 'Database', desc: 'The fantastic ORM library for Golang' },
  'sqlx': { category: 'Database', desc: 'General SQL extensions to Golang\'s standard library database/sql' },

  // Caching
  'redis': { category: 'Caching', desc: 'In-memory key-value cache and data store client' },
  'ioredis': { category: 'Caching', desc: 'Robust, performance-focused Redis client for Node.js' },

  // Messaging & Streaming
  'kafka': { category: 'Messaging', desc: 'Distributed event streaming platform client' },
  'amqplib': { category: 'Messaging', desc: 'AMQP (RabbitMQ) client library for Node.js' },
  'celery': { category: 'Messaging', desc: 'Distributed Task Queue for Python' },

  // Security & Authentication
  'spring-boot-starter-security': { category: 'Auth', desc: 'Spring Security authorization and authentication starter' },
  'jsonwebtoken': { category: 'Auth', desc: 'JSON Web Token signing and verification library' },
  'bcrypt': { category: 'Auth', desc: 'Library to help hash passwords for safety' },
  'passport': { category: 'Auth', desc: 'Simple, unobtrusive authentication middleware for Node.js' },

  // Testing
  'jest': { category: 'Testing', desc: 'Delightful JavaScript Testing Framework' },
  'mocha': { category: 'Testing', desc: 'Simple, flexible, fun JavaScript test framework' },
  'chai': { category: 'Testing', desc: 'BDD/TDD assertion library for node' },
  'cypress': { category: 'Testing', desc: 'Fast, easy and reliable testing for anything that runs in a browser' },
  'pytest': { category: 'Testing', desc: 'Python testing framework' },
  'unittest': { category: 'Testing', desc: 'Python standard library unit testing framework' },
  'junit': { category: 'Testing', desc: 'Programmatic testing framework for Java' },
  'testcontainers': { category: 'Testing', desc: 'Java library supporting JUnit tests with lightweight Docker containers' },

  // Blockchain & Web3
  '@solana/web3.js': { category: 'Blockchain', desc: 'Solana blockchain JavaScript SDK' },
  'ethers': { category: 'Blockchain', desc: 'Ethereum blockchain interaction library' },
  'web3': { category: 'Blockchain', desc: 'Ethereum JavaScript API' },
  'hardhat': { category: 'Blockchain', desc: 'Ethereum development environment for professionals' },
  'truffle': { category: 'Blockchain', desc: 'Development environment, testing framework for Ethereum' },

  // Utilities
  'dotenv': { category: 'Utility', desc: 'Loads environment variables from .env file' },
  'axios': { category: 'Utility', desc: 'Promise-based HTTP client for the browser and Node.js' },
  'lodash': { category: 'Utility', desc: 'Modern JavaScript utility library delivering modularity' },
  'uuid': { category: 'Utility', desc: 'RFC4122 UUID generator library' },
  'chalk': { category: 'Utility', desc: 'Terminal string styling done right' },
  'joda-time': { category: 'Utility', desc: 'Java date and time library' },
  'jackson-databind': { category: 'Utility', desc: 'General data-binding functionality for Jackson Java JSON processor' },
  'gson': { category: 'Utility', desc: 'Google Java library to serialize/deserialize JSON' },
  'numpy': { category: 'Utility', desc: 'Fundamental package for scientific computing with Python' },
  'pandas': { category: 'Utility', desc: 'Flexible and powerful data analysis dataframes library for Python' },
  'requests': { category: 'Utility', desc: 'Elegant and simple Python HTTP library' },
  'pydantic': { category: 'Utility', desc: 'Data validation and settings management using Python type hinting' },

  // Logging
  'winston': { category: 'Logging', desc: 'A multi-transport async logging library for Node.js' },
  'morgan': { category: 'Logging', desc: 'HTTP request logger middleware for Node.js' },

  // Middleware & Security
  'cors': { category: 'Middleware', desc: 'Node.js CORS middleware library' },
  'helmet': { category: 'DevOps', desc: 'Secure Node.js Express apps by setting various HTTP headers' },

  // DevOps & Tooling
  'nodemon': { category: 'DevOps', desc: 'Simple monitor script for use during development of Node.js apps' },
  'typescript': { category: 'DevOps', desc: 'TypeScript compiler and language support' },
  'eslint': { category: 'DevOps', desc: 'Pluggable JavaScript linter tool' }
};

/**
 * Normalizes dependency names (e.g. spring boot group names) to look up in mapping.
 */
function getCategoryAndDescription(name) {
  const cleanName = name.toLowerCase();
  
  // Try exact match
  if (PACKAGE_MAP[cleanName]) {
    return PACKAGE_MAP[cleanName];
  }

  // Try substring checks for groups or packages
  if (cleanName.includes('spring-boot-starter-web')) {
    return PACKAGE_MAP['spring-boot-starter-web'];
  }
  if (cleanName.includes('spring-boot-starter-data-jpa')) {
    return PACKAGE_MAP['spring-boot-starter-data-jpa'];
  }
  if (cleanName.includes('spring-boot-starter-security')) {
    return PACKAGE_MAP['spring-boot-starter-security'];
  }
  if (cleanName.includes('solana')) {
    return { category: 'Blockchain', desc: 'Solana blockchain development utility' };
  }
  if (cleanName.includes('web3') || cleanName.includes('ethers') || cleanName.includes('ethereum')) {
    return { category: 'Blockchain', desc: 'Web3 or Ethereum blockchain utility package' };
  }
  if (cleanName.includes('test') || cleanName.includes('mock') || cleanName.includes('junit') || cleanName.includes('assert')) {
    return { category: 'Testing', desc: 'Testing framework or mock verification helper' };
  }
  if (cleanName.includes('sql') || cleanName.includes('mongo') || cleanName.includes('db') || cleanName.includes('redis')) {
    return { category: 'Database', desc: 'Database client, ORM/ODM library or connector driver' };
  }
  if (cleanName.includes('log') || cleanName.includes('slf4j')) {
    return { category: 'Logging', desc: 'Codebase events logger utility library' };
  }

  return {
    category: 'Utility',
    desc: 'Third-party library - see npm/maven/pypi docs'
  };
}

/**
 * Generates DEPENDENCIES.md content.
 * @param {object} analysis - Analysis results.
 * @returns {string} DEPENDENCIES.md content.
 */
function generate(analysis) {
  const { dependencies } = analysis;
  const markdown = [];

  markdown.push('# Dependencies\n');

  // 1. Runtime Dependencies
  markdown.push('## Runtime Dependencies');
  const runtimeRows = [];
  const categoryCounts = {};

  const runtimeDeps = Object.entries(dependencies.runtime || {});
  for (const [pkg, version] of runtimeDeps) {
    const { category, desc } = getCategoryAndDescription(pkg);
    runtimeRows.push([pkg, version, category, desc]);

    categoryCounts[category] = (categoryCounts[category] || 0) + 1;
  }

  markdown.push(makeTable(['Package', 'Version', 'Category', 'What It Does'], runtimeRows) + '\n');

  // 2. Dev Dependencies
  markdown.push('## Dev Dependencies');
  const devRows = [];
  const devDeps = Object.entries(dependencies.dev || {});
  for (const [pkg, version] of devDeps) {
    const { category, desc } = getCategoryAndDescription(pkg);
    devRows.push([pkg, version, category, desc]);

    categoryCounts[category] = (categoryCounts[category] || 0) + 1;
  }

  markdown.push(makeTable(['Package', 'Version', 'Category', 'What It Does'], devRows) + '\n');

  // 3. Dependency Statistics
  markdown.push('## Dependency Statistics');
  
  // Find heaviest category
  let heaviestCategory = 'None';
  let maxCount = 0;
  for (const [cat, count] of Object.entries(categoryCounts)) {
    if (count > maxCount) {
      maxCount = count;
      heaviestCategory = cat;
    }
  }

  markdown.push(`- **Total runtime dependencies**: ${runtimeDeps.length}`);
  markdown.push(`- **Total dev dependencies**: ${devDeps.length}`);
  markdown.push(`- **Heaviest dependency category**: ${heaviestCategory} (${maxCount} packages)\n`);

  return markdown.join('\n');
}

module.exports = {
  generate,
  getCategoryAndDescription
};
