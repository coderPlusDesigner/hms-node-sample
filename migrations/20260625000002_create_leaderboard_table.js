exports.up = function (knex) {
  return knex.schema.createTable('leaderboard', (table) => {
    table.increments('id').primary();
    table.string('nickname', 50).notNullable().unique();
    table.integer('wins').notNullable().defaultTo(0);
    table.integer('losses').notNullable().defaultTo(0);
    table.integer('draws').notNullable().defaultTo(0);
    table.timestamp('updated_at').defaultTo(knex.fn.now());
  });
};

exports.down = function (knex) {
  return knex.schema.dropTable('leaderboard');
};
