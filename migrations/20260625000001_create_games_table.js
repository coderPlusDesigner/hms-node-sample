exports.up = function (knex) {
  return knex.schema.createTable('games', (table) => {
    table.increments('id').primary();
    table.string('code', 8).notNullable().unique(); // shareable join code
    table.string('player_x', 50).notNullable();
    table.string('player_o', 50).nullable(); // joins later
    table.string('board', 9).notNullable().defaultTo('---------'); // 9 chars: X, O, or -
    table.string('turn', 1).notNullable().defaultTo('X'); // whose turn: X or O
    table.string('status', 20).notNullable().defaultTo('waiting'); // waiting | active | finished
    table.string('winner', 50).nullable(); // nickname of winner, or 'draw'
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('updated_at').defaultTo(knex.fn.now());
  });
};

exports.down = function (knex) {
  return knex.schema.dropTable('games');
};
