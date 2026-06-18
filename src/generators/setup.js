const { makeTable } = require('../utils/formatter');

/**
 * Generates SETUP.md content.
 * @param {object} analysis - Analysis results.
 * @returns {string} SETUP.md content.
 */
function generate(analysis) {
  const { stack, envVars, files } = analysis;
  const markdown = [];

  markdown.push('# Setup Guide\n');

  // 1. Prerequisites
  markdown.push('## Prerequisites');
  const prereqs = [];
  if (stack.includes('Node.js')) {
    prereqs.push('- **Node.js**: Version 16.0.0 or higher.');
    prereqs.push('- **Package Manager**: npm (bundled with Node) or Yarn/pnpm.');
  }
  if (stack.includes('Java')) {
    prereqs.push('- **Java Development Kit (JDK)**: Version 11 or higher.');
    prereqs.push(stack.includes('Maven') ? '- **Maven**: Build tool (or use bundled `./mvnw`).' : '- **Gradle**: Build tool (or use bundled `./gradlew`).');
  }
  if (stack.includes('Python')) {
    prereqs.push('- **Python**: Version 3.8 or higher.');
    prereqs.push('- **pip**: Python package installer (typically bundled).');
  }
  if (stack.includes('Go')) {
    prereqs.push('- **Go Compiler**: Go 1.16 or higher.');
  }
  if (stack.includes('Docker')) {
    prereqs.push('- **Docker Engine**: Required for containerized execution.');
    prereqs.push('- **Docker Compose**: Recommended for orchestration.');
  }

  if (prereqs.length === 0) {
    prereqs.push('- **Node.js**: Required to execute general CLI utilities.');
  }
  markdown.push(prereqs.join('\n') + '\n');

  // 2. Installation Steps
  markdown.push('## Installation Steps');
  let installSnippet = '';
  if (stack.includes('Node.js')) {
    installSnippet = 'Clone the project and run the following command to download NPM dependencies:\n\n```bash\nnpm install\n```';
  } else if (stack.includes('Python')) {
    installSnippet = 'Create a virtual environment and install dependencies:\n\n```bash\npython -m venv venv\nsource venv/bin/activate  # On Windows use: venv\\Scripts\\activate\npip install -r requirements.txt\n```';
  } else if (stack.includes('Go')) {
    installSnippet = 'Download external modules listed in go.mod:\n\n```bash\ngo mod download\n```';
  } else if (stack.includes('Java')) {
    if (stack.includes('Maven')) {
      installSnippet = 'Resolve maven project dependencies:\n\n```bash\n./mvnw clean install -DskipTests\n```';
    } else {
      installSnippet = 'Resolve gradle dependencies:\n\n```bash\n./gradlew build -x test\n```';
    }
  } else {
    installSnippet = 'Download standard package files inside the project folder.';
  }
  markdown.push(installSnippet + '\n');

  // 3. Environment Variables
  markdown.push('## Environment Variables');
  
  // Deduplicate env variables by name
  const envMap = new Map();
  for (const env of envVars) {
    if (!envMap.has(env.name)) {
      envMap.set(env.name, new Set());
    }
    envMap.get(env.name).add(env.file);
  }

  const envRows = [];
  for (const [name, fileSet] of envMap.entries()) {
    const fileListStr = Array.from(fileSet).map(f => `\`${f}\``).join(', ');
    const isOptional = ['PORT', 'NODE_ENV', 'DEBUG'].includes(name) ? 'Optional' : 'Required';
    envRows.push([
      `\`${name}\``,
      fileListStr,
      isOptional,
      `Configures application setting for ${name.toLowerCase().replace(/_/g, ' ')}.`
    ]);
  }

  if (envRows.length === 0) {
    envRows.push(['*None*', 'No environment variables found', '-', '-']);
  }

  markdown.push(makeTable(['Variable', 'File Found In', 'Required/Optional', 'Description'], envRows) + '\n');

  // 4. Running the Project
  markdown.push('## Running the Project');
  
  let devCommand = '';
  let prodCommand = '';
  let testCommand = '';

  if (stack.includes('Node.js')) {
    devCommand = 'npm run dev';
    prodCommand = 'npm run build && npm start';
    testCommand = 'npm test';
  } else if (stack.includes('Spring Boot')) {
    if (stack.includes('Maven')) {
      devCommand = './mvnw spring-boot:run';
      prodCommand = './mvnw clean package && java -jar target/*.jar';
      testCommand = './mvnw test';
    } else {
      devCommand = './gradlew bootRun';
      prodCommand = './gradlew bootJar && java -jar build/libs/*.jar';
      testCommand = './gradlew test';
    }
  } else if (stack.includes('Python')) {
    if (stack.includes('FastAPI')) {
      devCommand = 'uvicorn main:app --reload';
    } else {
      devCommand = 'python main.py';
    }
    prodCommand = 'python main.py';
    testCommand = 'pytest';
  } else if (stack.includes('Go')) {
    devCommand = 'go run .';
    prodCommand = 'go build -o app . && ./app';
    testCommand = 'go test ./...';
  } else {
    devCommand = '# Run in dev mode';
    prodCommand = '# Compile and run production build';
    testCommand = '# Execute test suites';
  }

  markdown.push('### Development Mode');
  markdown.push('Start the local development server:\n');
  markdown.push('```bash\n' + devCommand + '\n```\n');

  markdown.push('### Production Mode');
  markdown.push('Compile and start the production distribution:\n');
  markdown.push('```bash\n' + prodCommand + '\n```\n');

  markdown.push('### Running Tests');
  markdown.push('Run the automated test runner:\n');
  markdown.push('```bash\n' + testCommand + '\n```\n');

  // 5. Docker Setup (if Dockerfile detected)
  const hasDockerfile = files.some(f => f.filename.toLowerCase() === 'dockerfile');
  if (hasDockerfile) {
    markdown.push('## Docker Setup');
    markdown.push('Build the docker container image:');
    markdown.push('```bash\ndocker build -t app-service .\n```\n');
    markdown.push('Run the container locally:');
    markdown.push('```bash\ndocker run -p 3000:3000 --env-file .env app-service\n```\n');
  }

  // 6. Common Issues
  markdown.push('## Common Issues');
  const issues = [];
  if (stack.includes('Node.js')) {
    issues.push('- **Issue**: `Error: Cannot find module`.\n  - **Solution**: Delete `node_modules` and run `npm install` again.');
    issues.push('- **Issue**: `EADDRINUSE` port collision.\n  - **Solution**: Run on a custom port by setting `PORT` environment variable.');
  }
  if (stack.includes('Java')) {
    issues.push('- **Issue**: `UnsupportedClassVersionError`.\n  - **Solution**: Verify `JAVA_HOME` environment points to the compatible JDK (11/17+).');
    issues.push('- **Issue**: Connection timeout downloading dependencies.\n  - **Solution**: Force update dependencies using `./mvnw clean install -U`.');
  }
  if (stack.includes('Python')) {
    issues.push('- **Issue**: `ModuleNotFoundError` during runtime.\n  - **Solution**: Ensure your python virtual environment is activated (`source venv/bin/activate`).');
    issues.push('- **Issue**: Missing C++ Compiler when installing wheels.\n  - **Solution**: Install OS development tools (e.g. `build-essential` or Xcode tools).');
  }
  if (stack.includes('Go')) {
    issues.push('- **Issue**: `go.sum` checksum mismatch.\n  - **Solution**: Clean the module cache via `go clean -modcache` and run `go mod tidy`.');
  }

  if (issues.length === 0) {
    issues.push('- **Issue**: Permission Denied when running files.\n  - **Solution**: Ensure executable permissions are granted via `chmod +x <file>`.');
  }

  markdown.push(issues.join('\n\n'));

  return markdown.join('\n');
}

module.exports = {
  generate
};
