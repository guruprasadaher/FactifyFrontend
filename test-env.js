// Quick test to check if .env is loading correctly
import { config } from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env
const result = config({ path: resolve(__dirname, '.env') });

console.log('\n==== ENV LOADING TEST ====\n');
console.log('Loading from:', resolve(__dirname, '.env'));
console.log('Error:', result.error || 'none');
console.log('\n==== DEEPFAKE SETTINGS ====\n');
console.log('DEEPFAKE_DETECTION_ENABLED:', process.env.DEEPFAKE_DETECTION_ENABLED);
console.log('DEEPFAKE_PROVIDER:', process.env.DEEPFAKE_PROVIDER);
console.log('DEEPFAKE_THRESHOLD:', process.env.DEEPFAKE_THRESHOLD);
console.log('\n==== MESONET SETTINGS ====\n');
console.log('MESONET_PYTHON:', process.env.MESONET_PYTHON);
console.log('MESONET_REPO_DIR:', process.env.MESONET_REPO_DIR);
console.log('MESONET_WEIGHTS:', process.env.MESONET_WEIGHTS);
console.log('MESONET_FRAMES:', process.env.MESONET_FRAMES);
console.log('MESONET_THRESHOLD:', process.env.MESONET_THRESHOLD);
console.log('\n=======================\n');
