export const migration = `
  CREATE TABLE body_weights (
    measured_on TEXT PRIMARY KEY,
    weight_kg REAL NOT NULL CHECK (weight_kg > 0)
  );
`;
