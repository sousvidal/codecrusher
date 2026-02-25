import { Command } from 'commander';
import chalk from 'chalk';

export default new Command('hello')
  .description('Say hello')
  .option('-n, --name <name>', 'name to greet', 'World')
  .action((options: { name: string }) => {
    console.log(chalk.green(`Hello, ${options.name}!`));
  });
