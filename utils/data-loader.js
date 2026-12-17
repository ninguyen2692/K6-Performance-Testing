function parseCsvRow(line, rowNumber) {
  const fields = [];
  let field = '';
  let insideQuotes = false;
  let quoteClosed = false;

  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];

    if (insideQuotes) {
      if (character === '"') {
        if (line[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          insideQuotes = false;
          quoteClosed = true;
        }
      } else {
        field += character;
      }
      continue;
    }

    if (quoteClosed) {
      if (character === ',') {
        fields.push(field.trim());
        field = '';
        quoteClosed = false;
      } else if (!/\s/.test(character)) {
        throw new Error(`Unexpected character after quoted field on CSV row ${rowNumber}`);
      }
      continue;
    }

    if (character === ',') {
      fields.push(field.trim());
      field = '';
    } else if (character === '"' && field.length === 0) {
      insideQuotes = true;
    } else {
      field += character;
    }
  }

  if (insideQuotes) {
    throw new Error(`Unclosed quoted field on CSV row ${rowNumber}`);
  }

  fields.push(field.trim());
  return fields;
}

function readFile(path) {
  return open(decodeURIComponent(import.meta.resolve(path)));
}

export function loadCsv(path) {
  const lines = readFile(path)
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((line) => line.trim() !== '');

  if (lines.length < 2) {
    throw new Error(`CSV file must contain a header and at least one row: ${path}`);
  }

  const headers = parseCsvRow(lines[0], 1);
  if (
    headers.some((header) => header === '') ||
    new Set(headers).size !== headers.length
  ) {
    throw new Error(`CSV header contains an empty or duplicate column: ${path}`);
  }

  return lines.slice(1).map((line, index) => {
    const rowNumber = index + 2;
    const values = parseCsvRow(line, rowNumber);
    if (values.length !== headers.length) {
      throw new Error(
        `CSV row ${rowNumber} has an unexpected number of columns: ${path}`
      );
    }

    const record = {};
    headers.forEach((header, columnIndex) => {
      record[header] = values[columnIndex];
    });
    return record;
  });
}

export function loadJson(path) {
  return JSON.parse(readFile(path));
}

export function validateShoppingAccounts(accounts, requiredCount) {
  if (accounts.length < requiredCount) {
    throw new Error(`Shopping test requires at least ${requiredCount} distinct accounts`);
  }

  const emails = new Set();
  for (let index = 0; index < requiredCount; index += 1) {
    const account = accounts[index];
    if (
      !account.email ||
      !account.email.trim() ||
      !account.password ||
      !account.password.trim()
    ) {
      throw new Error(`Shopping account at row ${index + 2} must have an email and password`);
    }

    const email = account.email.trim().toLowerCase();
    if (emails.has(email)) {
      throw new Error(`Shopping account at row ${index + 2} has a duplicate email`);
    }
    emails.add(email);
  }
}
