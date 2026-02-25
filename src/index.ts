import 'dotenv/config';
import { Command } from 'commander';
import chalk from 'chalk';
import { loadCommands } from './lib/loadCommands.js';

const program = new Command().name('codecrusher').description('A CLI tool').version('0.1.0');

program.addHelpText('afterAll', chalk.dim('\n  Run a command with --help for more details.'));

await loadCommands(program);

program.parse(process.argv);
