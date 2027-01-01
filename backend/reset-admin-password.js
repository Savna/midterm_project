const { randomBytes, scryptSync } = require('crypto');
const { stdin, stdout } = require('process');
const { connectDatabase, closeDatabase } = require('./db');

function readHidden(prompt) {
  if (!stdin.isTTY || typeof stdin.setRawMode !== 'function') {
    return Promise.reject(new Error('Run this command in an interactive terminal.'));
  }

  return new Promise((resolve, reject) => {
    let value = '';

    function finish(error) {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.removeListener('data', onData);
      stdout.write('\n');
      if (error) reject(error);
      else resolve(value);
    }

    function onData(buffer) {
      for (const character of buffer.toString('utf8')) {
        if (character === '\u0003') return finish(new Error('Password reset cancelled.'));
        if (character === '\r' || character === '\n') return finish();
        if (character === '\u007f' || character === '\b') {
          value = Array.from(value).slice(0, -1).join('');
        } else if (character >= ' ') {
          value += character;
        }
      }
    }

    stdout.write(prompt);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.on('data', onData);
  });
}

async function main() {
  const username = process.argv[2];
  if (!username) throw new Error('Usage: node reset-admin-password.js <admin-username>');
  if (!process.env.MONGODB_URI) {
    throw new Error('Set MONGODB_URI to the Atlas database used by the Vercel deployment.');
  }

  try {
    const password = await readHidden('New password (12-128 characters): ');
    const confirmation = await readHidden('Confirm new password: ');
    if (password.length < 12 || password.length > 128) {
      throw new Error('Password must be 12-128 characters.');
    }
    if (password !== confirmation) throw new Error('Passwords do not match.');

    const database = await connectDatabase();
    const users = database.collection('users');
    const user = await users.findOne({
      username,
      role: 'Admin',
      status: 'Active'
    }, { projection: { _id: 1 } });
    if (!user) throw new Error(`No active administrator found for username "${username}".`);

    const salt = randomBytes(16).toString('hex');
    const hash = scryptSync(password, salt, 64).toString('hex');
    const result = await users.updateOne(
      { _id: user._id },
      {
        $set: { password_hash: `scrypt$${salt}$${hash}` },
        $unset: { password: '' }
      }
    );
    if (result.modifiedCount !== 1) throw new Error('The administrator password was not updated.');

    await database.collection('sessions').deleteMany({ user_id: user._id });
    console.log(`Password reset for administrator "${username}". Sign in with the new password.`);
  } finally {
    await closeDatabase();
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
