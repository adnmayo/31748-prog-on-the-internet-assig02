const express = require("express");

function createAdminRouter(db) {
  const router = express.Router();

  router.get("/bookings", (req, res) => {
    const sql = `
      SELECT
        u.username,
        t.trip_id,
        t.airline_reference,
        c_origin.city_name  AS origin_city,
        c_dest.city_name    AS destination_city,
        t.departure_date    AS date_of_departure,
        t.departure_time,
        t.seats_booked
      FROM trips t
      JOIN users  u        ON t.user_id        = u.user_id
      JOIN cities c_origin ON t.origin_id      = c_origin.city_id
      JOIN cities c_dest   ON t.destination_id = c_dest.city_id
      ORDER BY u.username ASC, t.departure_date ASC, t.departure_time ASC
    `;

    db.query(sql, (err, results) => {
      if (err) {
        console.error("Query error:", err.message);
        return res.status(500).json({ error: "Database query failed." });
      }
      return res.json(results);
    });
  });

  return router;
}

module.exports = createAdminRouter;
