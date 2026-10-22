// Calcule l'empreinte scrypt du mot de passe super administrateur, à coller
// dans la variable SUPERADMIN_PASSWORD_HASH. Le mot de passe est saisi dans
// le terminal et n'est jamais enregistré.
import readline from "node:readline";
import { hashPassword } from "../netlify/lib/security.mjs";

const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
rl.stdoutMuted = false;
rl._writeToOutput = (text) => rl.output.write(rl.stdoutMuted ? "" : text);

rl.question("Mot de passe super administrateur (12 caractères minimum) : ", async (password) => {
  rl.close();
  process.stdout.write("\n");
  if (password.length < 12) {
    console.error("Mot de passe trop court.");
    process.exit(1);
  }
  console.log(`SUPERADMIN_PASSWORD_HASH=${await hashPassword(password)}`);
});
rl.stdoutMuted = true;
