import readline from 'readline/promises';
import { stdin as input, stdout as output } from 'process';
import fs from 'fs';
import path from 'path';

const PROXY_URL = 'http://localhost:3000';
const DEFAULT_HEADERS = { 'Content-Type': 'application/json' };

// ANSI Colors for a premium Cyberpunk terminal aesthetic
const COLORS = {
  cyan: '\x1b[36m',
  violet: '\x1b[35m',
  green: '\x1b[32m',
  amber: '\x1b[33m',
  red: '\x1b[31m',
  grey: '\x1b[90m',
  bold: '\x1b[1m',
  reset: '\x1b[0m'
};

async function checkBridgeServer() {
  try {
    const res = await fetch(`${PROXY_URL}/api/harnesses`, { signal: AbortSignal.timeout(1000) });
    return res.ok;
  } catch (e) {
    return false;
  }
}

async function fetchHarnesses() {
  const res = await fetch(`${PROXY_URL}/api/harnesses`);
  if (!res.ok) throw new Error('Failed to retrieve active harnesses');
  return await res.json();
}

async function selectHarness(rl, harnesses) {
  console.log(`\n${COLORS.bold}${COLORS.cyan}=== AVAILABLE AGENT HARNESSES ===${COLORS.reset}`);
  harnesses.forEach((h, idx) => {
    console.log(`  [${COLORS.green}${idx + 1}${COLORS.reset}] ${COLORS.bold}${h.name}${COLORS.reset} ${COLORS.grey}(${h.id} • ${h.model})${COLORS.reset}`);
    console.log(`      ${COLORS.grey}${h.description}${COLORS.reset}`);
  });
  console.log('');

  while (true) {
    const choiceInput = await rl.question(`${COLORS.bold}Select a harness index (1-${harnesses.length}) [1]: ${COLORS.reset}`);
    const cleanInput = choiceInput.trim();
    if (cleanInput === '') {
      return harnesses[0];
    }
    const idx = parseInt(cleanInput, 10) - 1;
    if (idx >= 0 && idx < harnesses.length) {
      return harnesses[idx];
    }
    console.log(`${COLORS.red}Invalid index. Please select a number between 1 and ${harnesses.length}.${COLORS.reset}`);
  }
}

function printHelp() {
  console.log(`\n${COLORS.bold}${COLORS.cyan}=== CHAT CLIENT COMMANDS ===${COLORS.reset}`);
  console.log(`  ${COLORS.green}/help${COLORS.reset}     - Display this help message`);
  console.log(`  ${COLORS.green}/harness${COLORS.reset}  - Switch to a different prompt harness`);
  console.log(`  ${COLORS.green}/read <path>${COLORS.reset}- Read a local file content into chat context`);
  console.log(`  ${COLORS.green}/clear${COLORS.reset}    - Clear conversation history context`);
  console.log(`  ${COLORS.green}/exit${COLORS.reset}     - Close the chat session`);
  console.log(`  ${COLORS.green}/quit${COLORS.reset}     - Close the chat session\n`);
}

async function main() {
  const rl = readline.createInterface({ input, output });

  console.clear();
  console.log(`${COLORS.bold}${COLORS.cyan}========================================================`);
  console.log(`       HARNESS.IO INTERACTIVE TERMINAL CHAT CLIENT`);
  console.log(`========================================================${COLORS.reset}`);

  // 1. Verify Bridge Server is online
  const isOnline = await checkBridgeServer();
  if (!isOnline) {
    console.error(`\n${COLORS.bold}${COLORS.red}[ERROR] Cannot connect to Harness.io proxy gateway at ${PROXY_URL}${COLORS.reset}`);
    console.error(`${COLORS.amber}Please ensure your local proxy bridge is running first.${COLORS.reset}`);
    console.error(`Start it by executing this command in another terminal tab:`);
    console.error(`  ${COLORS.bold}${COLORS.green}npm run bridge${COLORS.reset}\n`);
    rl.close();
    process.exit(1);
  }

  try {
    // 2. Fetch list of harnesses & select active one
    let harnesses = await fetchHarnesses();
    let currentHarness = await selectHarness(rl, harnesses);

    console.clear();
    console.log(`${COLORS.bold}${COLORS.cyan}========================================================`);
    console.log(`  Active Harness: ${COLORS.reset}${COLORS.bold}${currentHarness.name}${COLORS.reset}`);
    console.log(`  Harness Version: ${COLORS.green}v${currentHarness.version}${COLORS.reset}`);
    console.log(`  Target Model: ${COLORS.violet}${currentHarness.model}${COLORS.reset}`);
    console.log(`${COLORS.bold}${COLORS.cyan}========================================================${COLORS.reset}`);
    console.log(`${COLORS.grey}Type ${COLORS.green}/help${COLORS.grey} to see commands. Let's write some code!${COLORS.reset}\n`);

    let chatHistory = [];

    // 3. Chat loop
    while (true) {
      const userInput = await rl.question(`${COLORS.bold}${COLORS.cyan}You > ${COLORS.reset}`);
      const query = userInput.trim();

      if (!query) continue;

      // Handle custom client commands
      if (query.startsWith('/')) {
        const cmdArgs = query.split(' ');
        const cmd = cmdArgs[0].toLowerCase();
        
        if (cmd === '/exit' || cmd === '/quit') {
          console.log(`\n${COLORS.amber}Closing chat session. Keep engineering!${COLORS.reset}`);
          break;
        } else if (cmd === '/help') {
          printHelp();
          continue;
        } else if (cmd === '/clear') {
          chatHistory = [];
          console.log(`\n${COLORS.green}✓ Conversation context cleared.${COLORS.reset}\n`);
          continue;
        } else if (cmd === '/read') {
          const filePath = cmdArgs.slice(1).join(' ').trim();
          if (!filePath) {
            console.log(`\n${COLORS.red}Please specify a file path. Usage: /read <file_path>${COLORS.reset}\n`);
            continue;
          }
          try {
            const absolutePath = path.resolve(filePath);
            if (!fs.existsSync(absolutePath)) {
              console.log(`\n${COLORS.red}Error: File does not exist at ${filePath}${COLORS.reset}\n`);
              continue;
            }
            const stats = fs.statSync(absolutePath);
            if (stats.isDirectory()) {
              console.log(`\n${COLORS.red}Error: ${filePath} is a directory. Please specify a file.${COLORS.reset}\n`);
              continue;
            }
            const fileContent = fs.readFileSync(absolutePath, 'utf8');
            chatHistory.push({
              role: 'user',
              content: `[File Content of ${filePath}]\n\`\`\`\n${fileContent}\n\`\`\``
            });
            console.log(`\n${COLORS.green}✓ Successfully read ${filePath} (${fileContent.length} bytes) and added it to the context.${COLORS.reset}\n`);
          } catch (err) {
            console.log(`\n${COLORS.red}Failed to read file: ${err.message}${COLORS.reset}\n`);
          }
          continue;
        } else if (cmd === '/harness') {
          // Re-fetch to ensure we have any newly created/modified harnesses
          harnesses = await fetchHarnesses();
          currentHarness = await selectHarness(rl, harnesses);
          chatHistory = []; // Reset context for the new harness
          console.clear();
          console.log(`${COLORS.bold}${COLORS.cyan}========================================================`);
          console.log(`  Active Harness: ${COLORS.reset}${COLORS.bold}${currentHarness.name}${COLORS.reset}`);
          console.log(`  Harness Version: ${COLORS.green}v${currentHarness.version}${COLORS.reset}`);
          console.log(`  Target Model: ${COLORS.violet}${currentHarness.model}${COLORS.reset}`);
          console.log(`${COLORS.bold}${COLORS.cyan}========================================================${COLORS.reset}`);
          console.log(`${COLORS.grey}Switched harness. Conversation context cleared.${COLORS.reset}\n`);
          continue;
        } else {
          console.log(`\n${COLORS.red}Unknown command: ${query}. Type /help for assistance.${COLORS.reset}\n`);
          continue;
        }
      }

      // Add user message to history
      chatHistory.push({ role: 'user', content: query });

      // Output line for response streaming
      process.stdout.write(`\n${COLORS.bold}${COLORS.green}${currentHarness.name} > ${COLORS.reset}`);

      try {
        const response = await fetch(`${PROXY_URL}/v1/chat/completions`, {
          method: 'POST',
          headers: DEFAULT_HEADERS,
          body: JSON.stringify({
            model: currentHarness.id,
            messages: chatHistory,
            stream: true
          })
        });

        if (!response.ok) {
          const text = await response.text();
          throw new Error(text || `HTTP error ${response.status}`);
        }

        const reader = response.body;
        if (!reader) {
          throw new Error('Response body is empty or not readable');
        }

        const decoder = new TextDecoder('utf-8');
        let fullReplyText = '';
        let buffer = '';

        for await (const chunk of reader) {
          buffer += decoder.decode(chunk, { stream: true });
          const lines = buffer.split('\n');
          
          // Save the last partial line back to buffer
          buffer = lines.pop() || '';

          for (const line of lines) {
            const cleanLine = line.trim();
            if (!cleanLine) continue;
            
            if (cleanLine.startsWith('data: ')) {
              const dataContent = cleanLine.slice(5).trim();
              if (dataContent === '[DONE]') {
                break;
              }
              try {
                const parsed = JSON.parse(dataContent);
                const deltaContent = parsed.choices?.[0]?.delta?.content || '';
                if (deltaContent) {
                  process.stdout.write(deltaContent);
                  fullReplyText += deltaContent;
                }
              } catch (e) {
                // Ignore partial JSON parsing issues
              }
            }
          }
        }

        // Output final remaining buffer content if any
        if (buffer && buffer.startsWith('data: ')) {
          const dataContent = buffer.slice(5).trim();
          if (dataContent !== '[DONE]') {
            try {
              const parsed = JSON.parse(dataContent);
              const deltaContent = parsed.choices?.[0]?.delta?.content || '';
              if (deltaContent) {
                process.stdout.write(deltaContent);
                fullReplyText += deltaContent;
              }
            } catch (e) {}
          }
        }

        console.log('\n'); // Line break after response ends
        // Add model reply to history
        chatHistory.push({ role: 'assistant', content: fullReplyText });

        // Parse filesystem write instructions from response: ```write:filepath
        const writeRegex = /```write:([^\n]+)\n([\s\S]*?)```/g;
        const writeMatches = [...fullReplyText.matchAll(writeRegex)];

        if (writeMatches.length > 0) {
          for (const match of writeMatches) {
            const relativePath = match[1].trim();
            const newContent = match[2];

            console.log(`${COLORS.bold}${COLORS.amber}⚠️  Harness is requesting to edit file: ${COLORS.cyan}${relativePath}${COLORS.reset}`);
            const confirm = await rl.question(`${COLORS.bold}Apply these changes to your filesystem? (y/n) [n]: ${COLORS.reset}`);
            if (confirm.trim().toLowerCase() === 'y' || confirm.trim().toLowerCase() === 'yes') {
              try {
                const absolutePath = path.resolve(relativePath);
                const dir = path.dirname(absolutePath);
                if (!fs.existsSync(dir)) {
                  fs.mkdirSync(dir, { recursive: true });
                }
                fs.writeFileSync(absolutePath, newContent, 'utf8');
                console.log(`${COLORS.green}✓ Successfully wrote changes to ${relativePath}${COLORS.reset}\n`);
              } catch (writeErr) {
                console.log(`${COLORS.red}Failed to write file: ${writeErr.message}${COLORS.reset}\n`);
              }
            } else {
              console.log(`${COLORS.grey}Changes to ${relativePath} discarded.${COLORS.reset}\n`);
            }
          }
        }

      } catch (err) {
        console.log(`\n\n${COLORS.red}[API ERROR] Failed fetching response from proxy bridge:${COLORS.reset}`);
        console.log(`${COLORS.red}${err.message}${COLORS.reset}\n`);
        // Remove the user query from history since the turn failed
        chatHistory.pop();
      }
    }
  } catch (err) {
    console.error(`${COLORS.red}An error occurred: ${err.message}${COLORS.reset}`);
  } finally {
    rl.close();
  }
}

main();
